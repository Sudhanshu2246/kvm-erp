import { jest } from '@jest/globals';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const MANAGER_ID = '22222222-2222-4222-8222-222222222222';
const TEACHER_USER_ID = '33333333-3333-4333-8333-333333333333';
const TEACHER_ID = '44444444-4444-4444-8444-444444444444';
const STUDENT_ID = '55555555-5555-4555-8555-555555555555';
const INVOICE_ID = '66666666-6666-4666-8666-666666666666';
const PERIOD_ID = '77777777-7777-4777-8777-777777777777';
const CLASS_ID = '88888888-8888-4888-8888-888888888888';
const SECTION_ID = '99999999-9999-4999-8999-999999999999';
const SUBJECT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const YEAR_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const LEAVE_REQ_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const LEAVE_TYPE_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const passwordHash = await bcrypt.hash('Admin@12345', 4);

const mockUsers = {
  [ADMIN_ID]: {
    id: ADMIN_ID,
    name: 'Super Admin',
    email: 'admin@kamlavidyamandir.local',
    passwordHash,
    role: 'SUPER_ADMIN',
    isActive: true,
    mustChangePassword: false,
    deletedAt: null,
    teacher: null,
  },
  [MANAGER_ID]: {
    id: MANAGER_ID,
    name: 'Manager User',
    email: 'manager@kamlavidyamandir.local',
    passwordHash,
    role: 'MANAGER',
    isActive: true,
    mustChangePassword: false,
    deletedAt: null,
    teacher: null,
  },
  [TEACHER_USER_ID]: {
    id: TEACHER_USER_ID,
    name: 'Teacher User',
    email: 'teacher@kamlavidyamandir.local',
    passwordHash,
    role: 'TEACHER',
    isActive: true,
    mustChangePassword: false,
    deletedAt: null,
    teacher: { id: TEACHER_ID, employeeId: 'KVM-E-2026-0001' },
  },
};

const mockPrisma = {
  $transaction: jest.fn(async (arg) => {
    if (Array.isArray(arg)) return Promise.all(arg);
    return arg(mockPrisma);
  }),
  user: {
    findFirst: jest.fn(async ({ where }) => {
      if (where?.id) return mockUsers[where.id] || null;
      if (where?.email) {
        return (
          Object.values(mockUsers).find((u) => u.email === where.email) || null
        );
      }
      return null;
    }),
    findUnique: jest.fn(async ({ where }) => {
      if (where?.email) {
        return (
          Object.values(mockUsers).find((u) => u.email === where.email) || null
        );
      }
      return null;
    }),
    update: jest.fn(async ({ where, data }) => ({
      ...mockUsers[where.id],
      ...data,
    })),
    create: jest.fn(async ({ data }) => ({
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      ...data,
      isActive: true,
      mustChangePassword: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
  },
  refreshToken: {
    create: jest.fn(async ({ data }) => ({ id: 'rt-1', ...data })),
    updateMany: jest.fn(async () => ({ count: 1 })),
  },
  setting: {
    findMany: jest.fn(async () => []),
  },
  academicYear: {
    findFirst: jest.fn(async () => ({
      id: YEAR_ID,
      name: '2026-27',
      isCurrent: true,
    })),
  },
  student: {
    findFirst: jest.fn(async ({ where }) => {
      if (where?.id === STUDENT_ID) {
        return {
          id: STUDENT_ID,
          admissionNo: 'KVM-2026-0001',
          name: 'Aarav Sharma',
        };
      }
      return null;
    }),
  },
  feeInvoice: {
    findFirst: jest.fn(async ({ where }) => {
      if (where?.id === INVOICE_ID) {
        return {
          id: INVOICE_ID,
          studentId: STUDENT_ID,
          academicYearId: YEAR_ID,
          periodLabel: 'Dec 2026',
          totalAmount: '3200.00',
          discount: '0.00',
          fine: '0.00',
          paidAmount: '0.00',
          dueDate: new Date('2026-12-20'),
          status: 'PENDING',
        };
      }
      return null;
    }),
    update: jest.fn(async ({ where, data }) => ({
      id: where.id,
      periodLabel: 'Dec 2026',
      ...data,
    })),
  },
  feePayment: {
    findFirst: jest.fn(async () => null),
    create: jest.fn(async ({ data }) => ({
      id: 'pay-1',
      ...data,
      student: {
        id: STUDENT_ID,
        name: 'Aarav Sharma',
        admissionNo: 'KVM-2026-0001',
        fatherName: 'Ramesh Sharma',
        class: { name: 'Class 1' },
        section: { name: 'A' },
      },
      invoice: { id: INVOICE_ID, periodLabel: 'Dec 2026', status: 'PAID' },
      collectedBy: { id: ADMIN_ID, name: 'Super Admin' },
    })),
  },
  period: {
    findUnique: jest.fn(async ({ where }) =>
      where.id === PERIOD_ID
        ? { id: PERIOD_ID, name: 'Period 1', isBreak: false }
        : null
    ),
  },
  timetableEntry: {
    findFirst: jest.fn(async ({ where }) => {
      if (where?.teacherId === TEACHER_ID) {
        return {
          id: 'tt-existing',
          teacher: { name: 'Anjali Mishra' },
          class: { name: 'Class 1' },
          section: { name: 'A' },
          subject: { name: 'Mathematics' },
        };
      }
      return null;
    }),
    findMany: jest.fn(async () => []),
  },
  teacher: {
    findMany: jest.fn(async () => []),
  },
  leaveRequest: {
    findUnique: jest.fn(async ({ where }) => {
      if (where.id === LEAVE_REQ_ID) {
        return {
          id: LEAVE_REQ_ID,
          teacherId: TEACHER_ID,
          leaveTypeId: LEAVE_TYPE_ID,
          fromDate: new Date('2026-12-15'),
          toDate: new Date('2026-12-16'),
          days: 2,
          status: 'PENDING',
          leaveType: {
            id: LEAVE_TYPE_ID,
            name: 'Casual Leave',
            yearlyQuota: 12,
            isUnlimited: false,
          },
          teacher: { id: TEACHER_ID, name: 'Anjali Mishra' },
        };
      }
      return null;
    }),
    update: jest.fn(async ({ where, data }) => ({
      id: where.id,
      ...data,
      teacher: { id: TEACHER_ID, name: 'Anjali Mishra', employeeId: 'KVM-E-2026-0001' },
      leaveType: { id: LEAVE_TYPE_ID, name: 'Casual Leave' },
      reviewedBy: { id: MANAGER_ID, name: 'Manager User' },
    })),
  },
  leaveBalance: {
    findUnique: jest.fn(async () => ({ used: 2 })),
    upsert: jest.fn(async () => ({ used: 4 })),
  },
  auditLog: {
    create: jest.fn(async ({ data }) => ({ id: 'audit-1', ...data })),
  },
  task: {
    findMany: jest.fn(async () => []),
    count: jest.fn(async () => 0),
    create: jest.fn(async ({ data }) => ({
      id: 'task-1',
      ...data,
      isCompleted: false,
      completedAt: null,
    })),
    findFirst: jest.fn(async ({ where }) =>
      where?.id === 'task-1'
        ? { id: 'task-1', userId: TEACHER_USER_ID, isCompleted: false }
        : null
    ),
    update: jest.fn(async ({ where, data }) => ({
      id: where.id,
      userId: TEACHER_USER_ID,
      title: 'Check attendance',
      ...data,
    })),
  },
};

await jest.unstable_mockModule('../src/config/database.js', () => ({
  prisma: mockPrisma,
}));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function makeToken(userId, role) {
  return jwt.sign({ sub: userId, role }, env.jwtAccessSecret, { expiresIn: '15m' });
}

describe('Kamla Vidya Mandir ERP API Tests', () => {
  test('GET /health returns 200 and school name', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.school).toBe('Kamla Vidya Mandir');
  });

  test('CORS allows https://kvm-erp.devs.surf and http://kvm-erp.devs.surf origins', async () => {
    const httpsRes = await request(app)
      .get('/health')
      .set('Origin', 'https://kvm-erp.devs.surf');
    expect(httpsRes.status).toBe(200);
    expect(httpsRes.headers['access-control-allow-origin']).toBe(
      'https://kvm-erp.devs.surf'
    );

    const httpRes = await request(app)
      .get('/health')
      .set('Origin', 'http://kvm-erp.devs.surf');
    expect(httpRes.status).toBe(200);
    expect(httpRes.headers['access-control-allow-origin']).toBe(
      'http://kvm-erp.devs.surf'
    );
  });

  test('Auth: POST /api/v1/auth/login issues accessToken and sets httpOnly cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@kamlavidyamandir.local', password: 'Admin@12345' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.role).toBe('SUPER_ADMIN');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('Auth: POST /api/v1/auth/login rejects wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@kamlavidyamandir.local', password: 'WrongPassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('RBAC: Teacher is blocked (403) from creating or listing users', async () => {
    const teacherToken = makeToken(TEACHER_USER_ID, 'TEACHER');
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${teacherToken}`);

    expect(res.status).toBe(403);
  });

  test('RBAC Manager restriction: Manager attempting to create a Manager receives 403', async () => {
    const managerToken = makeToken(MANAGER_ID, 'MANAGER');
    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Another Manager',
        email: 'newmanager@kamlavidyamandir.local',
        password: 'Password@123',
        role: 'MANAGER',
      });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/Managers cannot/i);
  });

  test('RBAC Manager restriction: Manager attempting to edit a Super Admin receives 403', async () => {
    const managerToken = makeToken(MANAGER_ID, 'MANAGER');
    const res = await request(app)
      .patch(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Tampered Admin' });

    expect(res.status).toBe(403);
  });

  test('RBAC Manager restriction: Manager CAN create an Accountant (201)', async () => {
    const managerToken = makeToken(MANAGER_ID, 'MANAGER');
    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'New Accountant',
        email: 'acc2@kamlavidyamandir.local',
        password: 'Password@123',
        role: 'ACCOUNTANT',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('ACCOUNTANT');
  });

  test('Super Admin protection: Super Admin cannot delete or deactivate himself, and other users cannot act on Super Admin', async () => {
    const adminToken = makeToken(ADMIN_ID, 'SUPER_ADMIN');
    const managerToken = makeToken(MANAGER_ID, 'MANAGER');
    const OTHER_ADMIN_ID = '99999999-1111-4111-8111-999999999999';
    mockUsers[OTHER_ADMIN_ID] = {
      id: OTHER_ADMIN_ID,
      name: 'Other Super Admin',
      email: 'otheradmin@kamlavidyamandir.local',
      passwordHash,
      role: 'SUPER_ADMIN',
      isActive: true,
      mustChangePassword: false,
      deletedAt: null,
      teacher: null,
    };
    const otherAdminToken = makeToken(OTHER_ADMIN_ID, 'SUPER_ADMIN');

    const selfDelete = await request(app)
      .delete(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(selfDelete.status).toBe(403);

    const selfStatusDeactivate = await request(app)
      .patch(`/api/v1/users/${ADMIN_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfStatusDeactivate.status).toBe(403);

    const selfPatchDeactivate = await request(app)
      .patch(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfPatchDeactivate.status).toBe(403);

    const selfRoleDowngrade = await request(app)
      .patch(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'MANAGER' });
    expect(selfRoleDowngrade.status).toBe(403);

    const managerDeleteAdmin = await request(app)
      .delete(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(managerDeleteAdmin.status).toBe(403);

    const managerDeactivateAdmin = await request(app)
      .patch(`/api/v1/users/${ADMIN_ID}/status`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ isActive: false });
    expect(managerDeactivateAdmin.status).toBe(403);

    const peerEditAdmin = await request(app)
      .patch(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${otherAdminToken}`)
      .send({ name: 'Hijacked' });
    expect(peerEditAdmin.status).toBe(403);

    const peerDeleteAdmin = await request(app)
      .delete(`/api/v1/users/${ADMIN_ID}`)
      .set('Authorization', `Bearer ${otherAdminToken}`);
    expect(peerDeleteAdmin.status).toBe(403);
  });

  test('Fee Collection: Collect fee against invoice generates KVM-R receipt', async () => {
    const adminToken = makeToken(ADMIN_ID, 'SUPER_ADMIN');
    const res = await request(app)
      .post('/api/v1/fees/payments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        invoiceId: INVOICE_ID,
        studentId: STUDENT_ID,
        amount: 3200,
        mode: 'UPI',
        reference: 'UPI-999',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.receiptNo).toMatch(/^KVM-R-\d{4}-\d{6}$/);
  });

  test('Timetable Conflict: Returns 409 with clear message when teacher is double-booked', async () => {
    const adminToken = makeToken(ADMIN_ID, 'SUPER_ADMIN');
    const res = await request(app)
      .post('/api/v1/timetable/entries')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        classId: CLASS_ID,
        sectionId: SECTION_ID,
        dayOfWeek: 'MONDAY',
        periodId: PERIOD_ID,
        subjectId: SUBJECT_ID,
        teacherId: TEACHER_ID,
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/Teacher conflict/i);
  });

  test('Leave Approval: Manager approves pending leave and updates balance', async () => {
    const managerToken = makeToken(MANAGER_ID, 'MANAGER');
    const res = await request(app)
      .patch(`/api/v1/leaves/${LEAVE_REQ_ID}/review`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'APPROVED', remarks: 'Approved' });

    expect(res.status).toBe(200);
    expect(res.body.data.request.status).toBe('APPROVED');
    expect(mockPrisma.leaveBalance.upsert).toHaveBeenCalled();
  });

  test('Tasks RBAC: Super Admin cannot access personal tasks (403) and CAN view staff overview (200)', async () => {
    const adminToken = makeToken(ADMIN_ID, 'SUPER_ADMIN');
    mockPrisma.user.findMany = jest.fn(async () => []);

    const personalRes = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(personalRes.status).toBe(403);

    const overviewRes = await request(app)
      .get('/api/v1/tasks/staff-overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.userSummaries).toBeDefined();
  });

  test('Tasks Workflow: Teacher creates and completes a task', async () => {
    const teacherToken = makeToken(TEACHER_USER_ID, 'TEACHER');

    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ title: 'Prepare weekly quiz', category: 'ADMIN', priority: 'HIGH' });
    expect(createRes.status).toBe(201);

    const toggleRes = await request(app)
      .patch('/api/v1/tasks/task-1/toggle')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ isCompleted: true });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.data.isCompleted).toBe(true);
  });

  test('Teacher Dashboard & Portal Permissions: Teacher loads dashboard, events, tasks, and is blocked from admin/fee endpoints', async () => {
    const teacherToken = makeToken(TEACHER_USER_ID, 'TEACHER');

    mockPrisma.teacher.findUnique = jest.fn(async () => ({
      id: TEACHER_ID,
      employeeId: 'KVM-E-2026-0001',
      name: 'Teacher User',
      designation: 'PGT Math',
      subjects: [],
    }));
    mockPrisma.event = {
      count: jest.fn(async () => 0),
      findMany: jest.fn(async () => []),
    };
    mockPrisma.notice = {
      count: jest.fn(async () => 0),
      findMany: jest.fn(async () => []),
    };
    mockPrisma.salaryPayment = { findMany: jest.fn(async () => []) };
    mockPrisma.leaveType = {
      findMany: jest.fn(async () => [
        { id: LEAVE_TYPE_ID, name: 'Casual Leave', isPaid: true, isUnlimited: false, yearlyQuota: 12 },
      ]),
    };
    mockPrisma.leaveBalance.findMany = jest.fn(async () => []);

    const dashRes = await request(app)
      .get('/api/v1/dashboard/teacher')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.teacher.employeeId).toBe('KVM-E-2026-0001');
    expect(Array.isArray(dashRes.body.data.leaveBalances)).toBe(true);

    const tasksRes = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(tasksRes.status).toBe(200);

    const eventsRes = await request(app)
      .get('/api/v1/communications/events')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(eventsRes.status).toBe(200);

    const feeBlocked = await request(app)
      .get('/api/v1/fees/heads')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(feeBlocked.status).toBe(403);

    const adminDashBlocked = await request(app)
      .get('/api/v1/dashboard/admin')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(adminDashBlocked.status).toBe(403);
  });

  test('Teacher Dashboard fallback: Unlinked TEACHER user still receives dashboard data cleanly', async () => {
    const UNLINKED_TEACHER_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
    mockUsers[UNLINKED_TEACHER_ID] = {
      id: UNLINKED_TEACHER_ID,
      name: 'Unlinked Teacher',
      email: 'unlinked@kamlavidyamandir.local',
      passwordHash,
      role: 'TEACHER',
      isActive: true,
      mustChangePassword: false,
      deletedAt: null,
      teacher: null,
    };
    mockPrisma.teacher.findFirst = jest.fn(async () => null);
    mockPrisma.event = {
      count: jest.fn(async () => 0),
      findMany: jest.fn(async () => []),
    };
    mockPrisma.notice = {
      count: jest.fn(async () => 0),
      findMany: jest.fn(async () => []),
    };

    const token = makeToken(UNLINKED_TEACHER_ID, 'TEACHER');
    const res = await request(app)
      .get('/api/v1/dashboard/teacher')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.teacher.name).toBe('Unlinked Teacher');
    expect(res.body.data.todaySchedule).toEqual([]);
  });
});
