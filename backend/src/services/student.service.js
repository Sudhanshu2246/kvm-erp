import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { generateAdmissionNo } from '../utils/numberGenerator.js';
import { buildExcelBuffer, parseSpreadsheetBuffer } from '../utils/excelHelper.js';
import { toRupeesNumber } from '../utils/money.js';
import { recordAudit } from './audit.service.js';

/**
 * List students with pagination, search, and filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listStudents(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = { deletedAt: null };

  if (query.classId) where.classId = query.classId;
  if (query.sectionId) where.sectionId = query.sectionId;
  if (query.status) where.status = query.status;
  if (query.gender) where.gender = query.gender;

  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { name: { contains: s, mode: 'insensitive' } },
      { admissionNo: { contains: s, mode: 'insensitive' } },
      { guardianPhone: { contains: s, mode: 'insensitive' } },
      { fatherName: { contains: s, mode: 'insensitive' } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.student.count({ where }),
    prisma.student.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ class: { displayOrder: 'asc' } }, { name: 'asc' }],
      include: {
        class: { select: { id: true, name: true, displayOrder: true } },
        section: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Get student counts summary across classes, sections, gender, and status.
 * @returns {Promise<object>}
 */
export async function getStudentSummary() {
  const now = dayjs();
  const monthStart = now.startOf('month').toDate();
  const yearStart = now.startOf('year').toDate();

  const [
    totalActive,
    withdrawn,
    passedOut,
    newAdmissionsThisMonth,
    newAdmissionsThisYear,
    byGender,
    classes,
  ] = await Promise.all([
    prisma.student.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
    prisma.student.count({ where: { deletedAt: null, status: 'WITHDRAWN' } }),
    prisma.student.count({ where: { deletedAt: null, status: 'PASSED_OUT' } }),
    prisma.student.count({
      where: { deletedAt: null, admissionDate: { gte: monthStart } },
    }),
    prisma.student.count({
      where: { deletedAt: null, admissionDate: { gte: yearStart } },
    }),
    prisma.student.groupBy({
      by: ['gender'],
      where: { deletedAt: null, status: 'ACTIVE' },
      _count: { _all: true },
    }),
    prisma.class.findMany({
      where: { deletedAt: null },
      orderBy: { displayOrder: 'asc' },
      include: {
        sections: {
          where: { deletedAt: null },
          orderBy: { name: 'asc' },
          include: {
            _count: {
              select: { students: { where: { deletedAt: null, status: 'ACTIVE' } } },
            },
          },
        },
        _count: {
          select: { students: { where: { deletedAt: null, status: 'ACTIVE' } } },
        },
      },
    }),
  ]);

  return {
    totalActive,
    withdrawn,
    passedOut,
    newAdmissionsThisMonth,
    newAdmissionsThisYear,
    byGender: byGender.map((g) => ({ gender: g.gender, count: g._count._all })),
    byClass: classes.map((c) => ({
      classId: c.id,
      className: c.name,
      count: c._count.students,
      sections: c.sections.map((s) => ({
        sectionId: s.id,
        sectionName: s.name,
        count: s._count.students,
      })),
    })),
  };
}

/**
 * Get detailed student profile with documents and fee summary.
 * @param {string} id
 * @returns {Promise<object>}
 */
export async function getStudentById(id) {
  const student = await prisma.student.findFirst({
    where: { id, deletedAt: null },
    include: {
      class: { select: { id: true, name: true } },
      section: { select: { id: true, name: true } },
      documents: { orderBy: { createdAt: 'desc' } },
      feeInvoices: {
        where: { deletedAt: null },
        orderBy: { dueDate: 'desc' },
        include: { items: { include: { feeHead: true } } },
      },
      feePayments: {
        orderBy: { paidOn: 'desc' },
        take: 25,
        include: {
          invoice: { select: { id: true, periodLabel: true } },
        },
      },
    },
  });
  if (!student) throw new ApiError(404, 'Student not found');

  let totalBilled = 0;
  let totalPaid = 0;
  for (const inv of student.feeInvoices) {
    const net =
      toRupeesNumber(inv.totalAmount) -
      toRupeesNumber(inv.discount) +
      toRupeesNumber(inv.fine);
    totalBilled += net;
    totalPaid += toRupeesNumber(inv.paidAmount);
  }

  return {
    ...student,
    feeSummary: {
      totalBilled,
      totalPaid,
      pendingDue: Math.max(0, Number((totalBilled - totalPaid).toFixed(2))),
    },
  };
}

async function verifyClassAndSection(classId, sectionId) {
  const section = await prisma.section.findFirst({
    where: { id: sectionId, classId, deletedAt: null },
  });
  if (!section) {
    throw new ApiError(400, 'Selected section does not belong to selected class');
  }
}

/**
 * Create a new student.
 * @param {object} data
 * @param {string|null} photoUrl
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function createStudent(data, photoUrl, actor, ip) {
  await verifyClassAndSection(data.classId, data.sectionId);

  return prisma.$transaction(async (tx) => {
    const admissionNo = data.admissionNo?.trim() || (await generateAdmissionNo(tx));
    const student = await tx.student.create({
      data: {
        ...data,
        admissionNo,
        photoUrl: photoUrl || undefined,
      },
      include: {
        class: { select: { id: true, name: true } },
        section: { select: { id: true, name: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'CREATE',
      entity: 'Student',
      entityId: student.id,
      after: {
        admissionNo: student.admissionNo,
        name: student.name,
        classId: student.classId,
      },
      ip,
    });

    return student;
  });
}

/**
 * Update a student profile.
 * @param {string} id
 * @param {object} data
 * @param {string|null} photoUrl
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function updateStudent(id, data, photoUrl, actor, ip) {
  const existing = await prisma.student.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Student not found');

  const classId = data.classId ?? existing.classId;
  const sectionId = data.sectionId ?? existing.sectionId;
  await verifyClassAndSection(classId, sectionId);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.student.update({
      where: { id },
      data: {
        ...data,
        ...(photoUrl ? { photoUrl } : {}),
      },
      include: {
        class: { select: { id: true, name: true } },
        section: { select: { id: true, name: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'UPDATE',
      entity: 'Student',
      entityId: id,
      before: { name: existing.name, classId: existing.classId, status: existing.status },
      after: { name: updated.name, classId: updated.classId, status: updated.status },
      ip,
    });

    return updated;
  });
}

/**
 * Soft-delete a student.
 * @param {string} id
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<void>}
 */
export async function deleteStudent(id, actor, ip) {
  const existing = await prisma.student.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Student not found');

  await prisma.$transaction(async (tx) => {
    await tx.student.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await recordAudit(tx, {
      userId: actor.id,
      action: 'DELETE',
      entity: 'Student',
      entityId: id,
      before: { admissionNo: existing.admissionNo, name: existing.name },
      ip,
    });
  });
}

/**
 * Attach a document to a student.
 * @param {string} studentId
 * @param {{ type: string, fileName: string, fileUrl: string }} docData
 * @returns {Promise<object>}
 */
export async function addStudentDocument(studentId, docData) {
  const student = await prisma.student.findFirst({
    where: { id: studentId, deletedAt: null },
  });
  if (!student) throw new ApiError(404, 'Student not found');
  return prisma.studentDocument.create({
    data: {
      studentId,
      type: docData.type || 'OTHER',
      fileName: docData.fileName,
      fileUrl: docData.fileUrl,
    },
  });
}

/**
 * Delete a student document.
 * @param {string} studentId
 * @param {string} docId
 * @returns {Promise<void>}
 */
export async function deleteStudentDocument(studentId, docId) {
  const doc = await prisma.studentDocument.findFirst({
    where: { id: docId, studentId },
  });
  if (!doc) throw new ApiError(404, 'Document not found');
  await prisma.studentDocument.delete({ where: { id: docId } });
}

/**
 * Bulk promote students to a target class/section or mark PASSED_OUT.
 * @param {object} payload
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<{ updatedCount: number }>}
 */
export async function promoteStudents(payload, actor, ip) {
  if (!payload.markPassedOut) {
    if (!payload.targetClassId || !payload.targetSectionId) {
      throw new ApiError(
        400,
        'Target class and section are required unless marking Passed Out'
      );
    }
    await verifyClassAndSection(payload.targetClassId, payload.targetSectionId);
  }

  return prisma.$transaction(async (tx) => {
    const result = await tx.student.updateMany({
      where: { id: { in: payload.studentIds }, deletedAt: null },
      data: payload.markPassedOut
        ? { status: 'PASSED_OUT' }
        : { classId: payload.targetClassId, sectionId: payload.targetSectionId },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'PROMOTE',
      entity: 'Student',
      entityId: 'bulk-promote',
      after: {
        count: result.count,
        targetClassId: payload.targetClassId || null,
        markPassedOut: Boolean(payload.markPassedOut),
      },
      ip,
    });

    return { updatedCount: result.count };
  });
}

/**
 * Export filtered students to Excel buffer.
 * @param {object} query
 * @returns {Promise<Buffer>}
 */
export async function exportStudentsExcel(query) {
  const where = { deletedAt: null };
  if (query.classId) where.classId = query.classId;
  if (query.sectionId) where.sectionId = query.sectionId;
  if (query.status) where.status = query.status;

  const students = await prisma.student.findMany({
    where,
    orderBy: [{ class: { displayOrder: 'asc' } }, { name: 'asc' }],
    include: { class: true, section: true },
  });

  const columns = [
    { header: 'Admission No', key: 'admissionNo', width: 18 },
    { header: 'Student Name', key: 'name', width: 24 },
    { header: 'Class', key: 'className', width: 14 },
    { header: 'Section', key: 'sectionName', width: 10 },
    { header: 'Gender', key: 'gender', width: 10 },
    { header: 'DOB', key: 'dob', width: 14 },
    { header: "Father's Name", key: 'fatherName', width: 22 },
    { header: "Mother's Name", key: 'motherName', width: 22 },
    { header: 'Guardian Phone', key: 'guardianPhone', width: 16 },
    { header: 'Status', key: 'status', width: 14 },
  ];

  const rows = students.map((s) => ({
    admissionNo: s.admissionNo,
    name: s.name,
    className: s.class?.name || '',
    sectionName: s.section?.name || '',
    gender: s.gender,
    dob: dayjs(s.dob).format('YYYY-MM-DD'),
    fatherName: s.fatherName,
    motherName: s.motherName,
    guardianPhone: s.guardianPhone,
    status: s.status,
  }));

  return buildExcelBuffer('Students', columns, rows);
}

/**
 * Bulk import students from CSV or Excel buffer.
 * @param {Buffer} buffer
 * @param {string} originalName
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<{ imported: number, errors: Array<object> }>}
 */
export async function importStudentsSpreadsheet(buffer, originalName, actor, ip) {
  const rows = await parseSpreadsheetBuffer(buffer, originalName);
  if (rows.length === 0) {
    throw new ApiError(400, 'Uploaded file contains no student rows');
  }

  const classes = await prisma.class.findMany({
    where: { deletedAt: null },
    include: { sections: { where: { deletedAt: null } } },
  });

  const classMap = new Map(classes.map((c) => [c.name.toLowerCase(), c]));
  let imported = 0;
  const errors = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 2;
    try {
      const name = String(r.name || r.student_name || '').trim();
      const className = String(r.class || r.class_name || '').trim().toLowerCase();
      const sectionName = String(r.section || r.section_name || 'A')
        .trim()
        .toLowerCase();
      const cls = classMap.get(className);
      if (!cls) throw new Error(`Unknown class "${r.class || r.class_name || ''}"`);

      const sec = cls.sections.find((s) => s.name.toLowerCase() === sectionName);
      if (!sec) throw new Error(`Unknown section "${r.section || 'A'}" for ${cls.name}`);

      const genderRaw = String(r.gender || 'MALE').trim().toUpperCase();
      const gender = ['MALE', 'FEMALE', 'OTHER'].includes(genderRaw)
        ? genderRaw
        : 'OTHER';

      const dob = r.dob ? new Date(r.dob) : new Date('2015-01-01');
      if (Number.isNaN(dob.getTime())) throw new Error('Invalid DOB');

      await prisma.$transaction(async (tx) => {
        const admissionNo =
          String(r.admission_no || '').trim() || (await generateAdmissionNo(tx));
        await tx.student.create({
          data: {
            admissionNo,
            name,
            dob,
            gender,
            classId: cls.id,
            sectionId: sec.id,
            fatherName: String(r.father_name || r.fathers_name || 'Parent').trim(),
            motherName: String(r.mother_name || r.mothers_name || 'Parent').trim(),
            guardianPhone: String(r.guardian_phone || r.phone || '9999999999').trim(),
            address: String(r.address || 'Not Provided').trim(),
          },
        });
      });
      imported++;
    } catch (err) {
      errors.push({ row: rowNum, message: err.message });
    }
  }

  await recordAudit(prisma, {
    userId: actor.id,
    action: 'IMPORT',
    entity: 'Student',
    entityId: 'bulk-import',
    after: { imported, errorCount: errors.length },
    ip,
  });

  return { imported, errors };
}
