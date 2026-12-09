import bcrypt from 'bcrypt';
import dayjs from 'dayjs';
import { PrismaClient } from '@prisma/client';
import { BCRYPT_ROUNDS, DAYS_OF_WEEK, SCHOOL_DEFAULTS } from '../src/config/constants.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Kamla Vidya Mandir ERP database...');

  // 1. Settings
  for (const [key, value] of Object.entries(SCHOOL_DEFAULTS)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  // 2. Academic Year
  const year = await prisma.academicYear.upsert({
    where: { name: '2026-27' },
    update: { isCurrent: true },
    create: {
      name: '2026-27',
      startDate: new Date('2026-04-01T00:00:00.000Z'),
      endDate: new Date('2027-03-31T23:59:59.000Z'),
      isCurrent: true,
    },
  });

  // 3. Demo Users
  const demoUsersData = [
    {
      name: 'Principal Rajeshwar Sharma',
      email: 'admin@kamlavidyamandir.local',
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
      role: 'SUPER_ADMIN',
    },
    {
      name: 'Meenakshi Verma',
      email: 'manager@kamlavidyamandir.local',
      password: process.env.SEED_MANAGER_PASSWORD || 'Manager@12345',
      role: 'MANAGER',
    },
    {
      name: 'Suresh Chandra Gupta',
      email: 'accounts@kamlavidyamandir.local',
      password: process.env.SEED_ACCOUNTANT_PASSWORD || 'Accounts@12345',
      role: 'ACCOUNTANT',
    },
    {
      name: 'Anjali Mishra',
      email: 'teacher@kamlavidyamandir.local',
      password: process.env.SEED_TEACHER_PASSWORD || 'Teacher@12345',
      role: 'TEACHER',
    },
  ];

  const usersByEmail = {};
  for (const u of demoUsersData) {
    const passwordHash = await bcrypt.hash(u.password, BCRYPT_ROUNDS);
    usersByEmail[u.email] = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, isActive: true },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        isActive: true,
      },
    });
  }

  // 4. Classes (Nursery to Class 10) with sections A and B
  const classNames = [
    'Nursery',
    'LKG',
    'UKG',
    ...Array.from({ length: 10 }, (_, idx) => `Class ${idx + 1}`),
  ];

  const classes = [];
  for (let i = 0; i < classNames.length; i++) {
    const cls = await prisma.class.upsert({
      where: { name: classNames[i] },
      update: { displayOrder: i + 1 },
      create: {
        name: classNames[i],
        displayOrder: i + 1,
      },
    });
    const secA = await prisma.section.upsert({
      where: { classId_name: { classId: cls.id, name: 'A' } },
      update: {},
      create: { classId: cls.id, name: 'A' },
    });
    const secB = await prisma.section.upsert({
      where: { classId_name: { classId: cls.id, name: 'B' } },
      update: {},
      create: { classId: cls.id, name: 'B' },
    });
    classes.push({ ...cls, sections: [secA, secB] });
  }

  // Remove Class 11 and Class 12 if present from earlier seed runs
  const class10 = classes.find((c) => c.name === 'Class 10');
  const deprecatedClasses = await prisma.class.findMany({
    where: { name: { in: ['Class 11', 'Class 12'] } },
  });
  for (const dep of deprecatedClasses) {
    if (class10?.sections?.[0]) {
      await prisma.student.updateMany({
        where: { classId: dep.id },
        data: { classId: class10.id, sectionId: class10.sections[0].id },
      });
    }
    await prisma.timetableEntry.deleteMany({ where: { classId: dep.id } });
    await prisma.teacherClassAssignment.deleteMany({ where: { classId: dep.id } });
    await prisma.feeStructure.deleteMany({ where: { classId: dep.id } });
    await prisma.section.deleteMany({ where: { classId: dep.id } });
    await prisma.class.delete({ where: { id: dep.id } });
  }

  // 5. 10 Subjects
  const subjectsData = [
    { name: 'English', code: 'ENG' },
    { name: 'Hindi', code: 'HIN' },
    { name: 'Mathematics', code: 'MAT' },
    { name: 'Science', code: 'SCI' },
    { name: 'Social Studies', code: 'SST' },
    { name: 'Computer Science', code: 'CSC' },
    { name: 'Physics', code: 'PHY' },
    { name: 'Chemistry', code: 'CHE' },
    { name: 'Sanskrit', code: 'SAN' },
    { name: 'Physical Education', code: 'PED' },
  ];

  const subjects = [];
  for (const sub of subjectsData) {
    const saved = await prisma.subject.upsert({
      where: { code: sub.code },
      update: { name: sub.name },
      create: sub,
    });
    subjects.push(saved);
  }

  // 6. 8 Periods (with Lunch Break)
  const periodsData = [
    { name: 'Period 1', order: 1, startTime: '08:00', endTime: '08:40', isBreak: false },
    { name: 'Period 2', order: 2, startTime: '08:40', endTime: '09:20', isBreak: false },
    { name: 'Period 3', order: 3, startTime: '09:20', endTime: '10:00', isBreak: false },
    { name: 'Period 4', order: 4, startTime: '10:00', endTime: '10:40', isBreak: false },
    { name: 'Lunch Break', order: 5, startTime: '10:40', endTime: '11:10', isBreak: true },
    { name: 'Period 5', order: 6, startTime: '11:10', endTime: '11:50', isBreak: false },
    { name: 'Period 6', order: 7, startTime: '11:50', endTime: '12:30', isBreak: false },
    { name: 'Period 7', order: 8, startTime: '12:30', endTime: '13:10', isBreak: false },
  ];

  const periods = [];
  for (const p of periodsData) {
    const saved = await prisma.period.upsert({
      where: { order: p.order },
      update: p,
      create: p,
    });
    periods.push(saved);
  }

  // 7. Fee Heads & Fee Structures for every class
  const feeHeadNames = [
    { name: 'Tuition Fee', description: 'Monthly academic tuition fee' },
    { name: 'Transport Fee', description: 'School bus transport charges' },
    { name: 'Exam Fee', description: 'Term examination fee' },
    { name: 'Admission Fee', description: 'One-time admission charge' },
    { name: 'Books & Stationery', description: 'Annual books and notebooks' },
    { name: 'Uniform', description: 'School uniform set' },
  ];

  const feeHeads = [];
  for (const fh of feeHeadNames) {
    const saved = await prisma.feeHead.upsert({
      where: { name: fh.name },
      update: { description: fh.description },
      create: fh,
    });
    feeHeads.push(saved);
  }

  const tuitionHead = feeHeads.find((f) => f.name === 'Tuition Fee');
  const transportHead = feeHeads.find((f) => f.name === 'Transport Fee');
  const examHead = feeHeads.find((f) => f.name === 'Exam Fee');

  for (let i = 0; i < classes.length; i++) {
    const cls = classes[i];
    const baseTuition = 1800 + i * 250;
    await prisma.feeStructure.upsert({
      where: {
        academicYearId_classId_feeHeadId: {
          academicYearId: year.id,
          classId: cls.id,
          feeHeadId: tuitionHead.id,
        },
      },
      update: { amount: `${baseTuition}.00` },
      create: {
        academicYearId: year.id,
        classId: cls.id,
        feeHeadId: tuitionHead.id,
        amount: `${baseTuition}.00`,
        frequency: 'MONTHLY',
        dueDay: 10,
      },
    });
    await prisma.feeStructure.upsert({
      where: {
        academicYearId_classId_feeHeadId: {
          academicYearId: year.id,
          classId: cls.id,
          feeHeadId: transportHead.id,
        },
      },
      update: { amount: '900.00' },
      create: {
        academicYearId: year.id,
        classId: cls.id,
        feeHeadId: transportHead.id,
        amount: '900.00',
        frequency: 'MONTHLY',
        dueDay: 10,
      },
    });
    await prisma.feeStructure.upsert({
      where: {
        academicYearId_classId_feeHeadId: {
          academicYearId: year.id,
          classId: cls.id,
          feeHeadId: examHead.id,
        },
      },
      update: { amount: '500.00' },
      create: {
        academicYearId: year.id,
        classId: cls.id,
        feeHeadId: examHead.id,
        amount: '500.00',
        frequency: 'HALF_YEARLY',
        dueDay: 10,
      },
    });
  }

  // 8. Leave Types
  const leaveTypesData = [
    { name: 'Casual Leave', yearlyQuota: 12, isPaid: true, isUnlimited: false },
    { name: 'Sick Leave', yearlyQuota: 10, isPaid: true, isUnlimited: false },
    { name: 'Paid Leave', yearlyQuota: 5, isPaid: true, isUnlimited: false },
    { name: 'Unpaid Leave', yearlyQuota: 0, isPaid: false, isUnlimited: true },
  ];
  const leaveTypes = [];
  for (const lt of leaveTypesData) {
    const saved = await prisma.leaveType.upsert({
      where: { name: lt.name },
      update: lt,
      create: lt,
    });
    leaveTypes.push(saved);
  }

  // 9. 6 Teachers (first linked to demo teacher user) with salary structures
  const teachersSeed = [
    {
      employeeId: 'KVM-E-2026-0001',
      userId: usersByEmail['teacher@kamlavidyamandir.local'].id,
      name: 'Anjali Mishra',
      phone: '9811011001',
      email: 'teacher@kamlavidyamandir.local',
      address: 'B-14, Shastri Nagar, New Delhi',
      qualification: 'M.Sc. Mathematics, B.Ed.',
      designation: 'PGT Mathematics',
      joiningDate: new Date('2021-07-01'),
      bankName: 'State Bank of India',
      accountNo: '30124567890',
      ifsc: 'SBIN0001234',
      basic: '36000.00',
      allowances: '8500.00',
      deductions: '2200.00',
      subjectCodes: ['MAT', 'CSC'],
    },
    {
      employeeId: 'KVM-E-2026-0002',
      name: 'Rakesh Tiwari',
      phone: '9811011002',
      email: 'rakesh.tiwari@kamlavidyamandir.local',
      address: 'C-22, Patel Nagar, New Delhi',
      qualification: 'M.A. English, B.Ed.',
      designation: 'PGT English',
      joiningDate: new Date('2020-04-15'),
      bankName: 'HDFC Bank',
      accountNo: '501002345678',
      ifsc: 'HDFC0000456',
      basic: '34000.00',
      allowances: '7500.00',
      deductions: '2000.00',
      subjectCodes: ['ENG'],
    },
    {
      employeeId: 'KVM-E-2026-0003',
      name: 'Sunita Deshmukh',
      phone: '9811011003',
      email: 'sunita.deshmukh@kamlavidyamandir.local',
      address: '19, Rajendra Place, New Delhi',
      qualification: 'M.Sc. Physics, B.Ed.',
      designation: 'PGT Science',
      joiningDate: new Date('2022-06-10'),
      bankName: 'ICICI Bank',
      accountNo: '000701234567',
      ifsc: 'ICIC0000007',
      basic: '35000.00',
      allowances: '8000.00',
      deductions: '2100.00',
      subjectCodes: ['SCI', 'PHY'],
    },
    {
      employeeId: 'KVM-E-2026-0004',
      name: 'Harishankar Joshi',
      phone: '9811011004',
      email: 'hari.joshi@kamlavidyamandir.local',
      address: 'D-9, Janakpuri, New Delhi',
      qualification: 'M.A. Hindi & Sanskrit, B.Ed.',
      designation: 'TGT Hindi',
      joiningDate: new Date('2019-08-01'),
      bankName: 'Punjab National Bank',
      accountNo: '0123000100987654',
      ifsc: 'PUNB0012300',
      basic: '30000.00',
      allowances: '6000.00',
      deductions: '1800.00',
      subjectCodes: ['HIN', 'SAN'],
    },
    {
      employeeId: 'KVM-E-2026-0005',
      name: 'Kavita Nair',
      phone: '9811011005',
      email: 'kavita.nair@kamlavidyamandir.local',
      address: '42, Dwarka Sector 12, New Delhi',
      qualification: 'M.Sc. Chemistry, B.Ed.',
      designation: 'PGT Chemistry',
      joiningDate: new Date('2023-03-01'),
      bankName: 'Axis Bank',
      accountNo: '912010045678901',
      ifsc: 'UTIB0000123',
      basic: '33000.00',
      allowances: '7000.00',
      deductions: '1900.00',
      subjectCodes: ['CHE', 'SCI'],
    },
    {
      employeeId: 'KVM-E-2026-0006',
      name: 'Vikram Singh Rathore',
      phone: '9811011006',
      email: 'vikram.rathore@kamlavidyamandir.local',
      address: '88, Rohini Sector 7, New Delhi',
      qualification: 'M.P.Ed., B.A. History',
      designation: 'TGT Social Studies & Sports',
      joiningDate: new Date('2021-01-12'),
      bankName: 'State Bank of India',
      accountNo: '30987654321',
      ifsc: 'SBIN0001234',
      basic: '29000.00',
      allowances: '5500.00',
      deductions: '1700.00',
      subjectCodes: ['SST', 'PED'],
    },
  ];

  const subjectByCode = new Map(subjects.map((s) => [s.code, s]));
  const teachers = [];
  for (const t of teachersSeed) {
    const teacher = await prisma.teacher.upsert({
      where: { employeeId: t.employeeId },
      update: {
        name: t.name,
        userId: t.userId || undefined,
        designation: t.designation,
      },
      create: {
        employeeId: t.employeeId,
        userId: t.userId || null,
        name: t.name,
        phone: t.phone,
        email: t.email,
        address: t.address,
        qualification: t.qualification,
        designation: t.designation,
        joiningDate: t.joiningDate,
        bankName: t.bankName,
        accountNo: t.accountNo,
        ifsc: t.ifsc,
        status: 'ACTIVE',
      },
    });
    teachers.push(teacher);

    for (const code of t.subjectCodes) {
      const sub = subjectByCode.get(code);
      if (sub) {
        await prisma.teacherSubject.upsert({
          where: {
            teacherId_subjectId: { teacherId: teacher.id, subjectId: sub.id },
          },
          update: {},
          create: { teacherId: teacher.id, subjectId: sub.id },
        });
      }
    }

    const existingStruct = await prisma.salaryStructure.findFirst({
      where: { teacherId: teacher.id },
    });
    if (!existingStruct) {
      await prisma.salaryStructure.create({
        data: {
          teacherId: teacher.id,
          basic: t.basic,
          allowances: t.allowances,
          deductions: t.deductions,
          effectiveFrom: t.joiningDate,
        },
      });
    }
  }

  // 10. 30 Sample Students
  const firstNames = [
    'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan',
    'Krishna', 'Ishaan', 'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Myra',
    'Pari', 'Ira', 'Navya', 'Riya', 'Rohan', 'Kabir', 'Pranav', 'Neha',
    'Pooja', 'Tanvi', 'Kartik', 'Dev', 'Shruti', 'Manav',
  ];
  const lastNames = [
    'Sharma', 'Verma', 'Gupta', 'Patel', 'Singh', 'Yadav', 'Mishra', 'Joshi',
    'Nair', 'Agarwal',
  ];

  const students = [];
  for (let i = 0; i < 30; i++) {
    const admissionNo = `KVM-2026-${String(i + 1).padStart(4, '0')}`;
    const cls = classes[i % classes.length];
    const sec = cls.sections[i % 2];
    const fn = firstNames[i];
    const ln = lastNames[i % lastNames.length];
    const gender = i % 2 === 0 ? 'MALE' : 'FEMALE';

    const student = await prisma.student.upsert({
      where: { admissionNo },
      update: {},
      create: {
        admissionNo,
        name: `${fn} ${ln}`,
        dob: dayjs().subtract(6 + (i % 11), 'year').toDate(),
        gender,
        classId: cls.id,
        sectionId: sec.id,
        rollNumber: String(Math.floor(i / classes.length) + 1),
        admissionDate: new Date('2026-04-02'),
        fatherName: `Shri Ramesh ${ln}`,
        motherName: `Smt. Sunita ${ln}`,
        guardianPhone: `98100${String(10000 + i).padStart(5, '0')}`,
        address: `House ${10 + i}, Vidya Nagar, New Delhi`,
        status: 'ACTIVE',
      },
    });
    students.push(student);
  }

  // 11. Sample Timetable for Class 1 A and Class 5 A
  const teachingPeriods = periods.filter((p) => !p.isBreak);
  const sampleClasses = [classes[3], classes[7]]; // Class 1, Class 5
  for (let cIdx = 0; cIdx < sampleClasses.length; cIdx++) {
    const cls = sampleClasses[cIdx];
    const secA = cls.sections[0];
    for (let dIdx = 0; dIdx < DAYS_OF_WEEK.length; dIdx++) {
      const day = DAYS_OF_WEEK[dIdx];
      for (let pIdx = 0; pIdx < 4; pIdx++) {
        const period = teachingPeriods[pIdx];
        const teacher = teachers[(pIdx + cIdx + dIdx) % teachers.length];
        const subject = subjects[(pIdx + cIdx) % 6];
        const exists = await prisma.timetableEntry.findFirst({
          where: {
            academicYearId: year.id,
            dayOfWeek: day,
            periodId: period.id,
            OR: [
              { classId: cls.id, sectionId: secA.id },
              { teacherId: teacher.id },
            ],
          },
        });
        if (!exists) {
          await prisma.timetableEntry.create({
            data: {
              academicYearId: year.id,
              classId: cls.id,
              sectionId: secA.id,
              dayOfWeek: day,
              periodId: period.id,
              subjectId: subject.id,
              teacherId: teacher.id,
              room: `Room ${101 + cIdx}`,
            },
          });
        }
      }
    }
  }

  // 12. Sample Fee Invoices & Payments for first 8 students
  const existingInvoicesCount = await prisma.feeInvoice.count();
  if (existingInvoicesCount === 0) {
    const collector = usersByEmail['accounts@kamlavidyamandir.local'];
    for (let i = 0; i < 8; i++) {
      const st = students[i];
      const isPaid = i < 4;
      const isPartial = i === 4 || i === 5;
      const isOverdue = i >= 6;
      const dueDate = isOverdue
        ? dayjs().subtract(12, 'day').toDate()
        : dayjs().add(5, 'day').toDate();

      const inv = await prisma.feeInvoice.create({
        data: {
          studentId: st.id,
          academicYearId: year.id,
          periodLabel: 'Dec 2026',
          month: 12,
          year: 2026,
          totalAmount: '3200.00',
          paidAmount: isPaid ? '3200.00' : isPartial ? '1500.00' : '0.00',
          status: isPaid ? 'PAID' : isPartial ? 'PARTIAL' : 'OVERDUE',
          dueDate,
          items: {
            create: [
              { feeHeadId: tuitionHead.id, amount: '2300.00' },
              { feeHeadId: transportHead.id, amount: '900.00' },
            ],
          },
        },
      });

      if (isPaid || isPartial) {
        await prisma.feePayment.create({
          data: {
            receiptNo: `KVM-R-2026-${String(i + 1).padStart(6, '0')}`,
            invoiceId: inv.id,
            studentId: st.id,
            amount: isPaid ? '3200.00' : '1500.00',
            mode: i % 2 === 0 ? 'UPI' : 'CASH',
            reference: i % 2 === 0 ? `UPI-REF-${1000 + i}` : null,
            paidOn: dayjs().subtract(i, 'day').toDate(),
            collectedById: collector.id,
          },
        });
      }
    }
  }

  // 13. Sample Events & Notices
  const existingEvents = await prisma.event.count();
  if (existingEvents === 0) {
    const admin = usersByEmail['admin@kamlavidyamandir.local'];
    await prisma.event.createMany({
      data: [
        {
          title: 'Annual Sports Day',
          description: 'Inter-house athletics and march past at main playground.',
          date: dayjs().add(10, 'day').toDate(),
          startTime: '09:00',
          endTime: '14:00',
          type: 'SPORTS',
          audience: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'TEACHER'],
          createdById: admin.id,
        },
        {
          title: 'Parent-Teacher Meeting (PTM)',
          description: 'Term 2 progress review for Nursery to Class 12.',
          date: dayjs().add(16, 'day').toDate(),
          startTime: '09:30',
          endTime: '13:00',
          type: 'MEETING',
          audience: ['SUPER_ADMIN', 'MANAGER', 'TEACHER'],
          createdById: admin.id,
        },
        {
          title: 'Winter Vacation Begins',
          description: 'School closed for winter break.',
          date: dayjs().add(23, 'day').toDate(),
          type: 'HOLIDAY',
          audience: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'TEACHER'],
          createdById: admin.id,
        },
      ],
    });

    await prisma.notice.createMany({
      data: [
        {
          title: 'Fee Submission Reminder for December 2026',
          body: 'Please ensure all pending monthly fee invoices are settled by the 10th of the month to avoid late fine.',
          audienceRoles: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT'],
          postedById: admin.id,
        },
        {
          title: 'Lesson Plan Submission for Next Term',
          body: 'All teaching faculty are requested to submit term lesson plans to the Manager office by Friday.',
          audienceRoles: ['SUPER_ADMIN', 'MANAGER', 'TEACHER'],
          postedById: admin.id,
        },
      ],
    });
  }

  // 14. Sample Expense
  const existingExpenses = await prisma.expense.count();
  if (existingExpenses === 0) {
    const accountant = usersByEmail['accounts@kamlavidyamandir.local'];
    await prisma.expense.createMany({
      data: [
        {
          category: 'Electricity & Utilities',
          amount: '14500.00',
          date: dayjs().subtract(3, 'day').toDate(),
          description: 'Monthly electricity bill for main building and labs',
          paidMode: 'BANK',
          reference: 'NEFT-88231',
          createdById: accountant.id,
        },
        {
          category: 'Stationery & Printing',
          amount: '4200.00',
          date: dayjs().subtract(1, 'day').toDate(),
          description: 'Exam answer sheets and office stationery',
          paidMode: 'UPI',
          reference: 'UPI-44512',
          createdById: accountant.id,
        },
      ],
    });
  }

  // 15. Sample Staff Tasks (including pending, overdue, and completed historical tasks)
  const existingTasks = await prisma.task.count();
  if (existingTasks === 0) {
    const manager = usersByEmail['manager@kamlavidyamandir.local'];
    const accountant = usersByEmail['accounts@kamlavidyamandir.local'];
    const teacherUser = usersByEmail['teacher@kamlavidyamandir.local'];

    await prisma.task.createMany({
      data: [
        {
          userId: manager.id,
          title: 'Review pending teacher leave applications',
          category: 'ADMIN',
          priority: 'HIGH',
          dueDate: dayjs().endOf('day').toDate(),
          dueTime: '15:30',
          isCompleted: false,
        },
        {
          userId: manager.id,
          title: 'Call parents regarding Class 10 PTM schedule',
          category: 'CALL',
          priority: 'MEDIUM',
          dueDate: dayjs().add(1, 'day').toDate(),
          dueTime: '11:00',
          isCompleted: false,
        },
        {
          userId: manager.id,
          title: 'Finalize Annual Sports Day circular',
          category: 'EMAIL',
          priority: 'MEDIUM',
          dueDate: dayjs().subtract(3, 'day').toDate(),
          isCompleted: true,
          completedAt: dayjs().subtract(2, 'day').toDate(),
        },
        {
          userId: accountant.id,
          title: 'Follow up on overdue December tuition invoices',
          category: 'FOLLOW_UP',
          priority: 'HIGH',
          dueDate: dayjs().subtract(1, 'day').toDate(),
          isCompleted: false,
        },
        {
          userId: accountant.id,
          title: 'Reconcile UPI fee receipts with bank statement',
          category: 'ADMIN',
          priority: 'MEDIUM',
          dueDate: dayjs().endOf('day').toDate(),
          dueTime: '16:00',
          isCompleted: false,
        },
        {
          userId: accountant.id,
          title: 'Prepare November salary payslips',
          category: 'ADMIN',
          priority: 'HIGH',
          dueDate: dayjs().subtract(6, 'day').toDate(),
          isCompleted: true,
          completedAt: dayjs().subtract(5, 'day').toDate(),
        },
        {
          userId: teacherUser.id,
          title: 'Submit Class 5 Mathematics unit test marks',
          category: 'ADMIN',
          priority: 'HIGH',
          dueDate: dayjs().endOf('day').toDate(),
          dueTime: '14:00',
          isCompleted: false,
        },
        {
          userId: teacherUser.id,
          title: 'Email syllabus sheet to Class 1 coordinator',
          category: 'EMAIL',
          priority: 'LOW',
          dueDate: dayjs().subtract(4, 'day').toDate(),
          isCompleted: true,
          completedAt: dayjs().subtract(4, 'day').toDate(),
        },
      ],
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
