# Architecture & Engineering Decisions — Kamla Vidya Mandir ERP

This file documents assumptions, tooling choices, and file adaptations made while building the Kamla Vidya Mandir School ERP.

1. **Tailwind CSS v4 Theme Tokens (`frontend/src/index.css`)**:
   - The scaffolded frontend uses `@tailwindcss/vite` (`4.3.5`). As specified in Section 3, all color tokens (`primary-900`, `primary-700`, `primary-500`, `primary-100`, `accent-500`, `accent-100`, `success-600`, `danger-600`, `warning-500`, `bg-app`, `surface`, `border-soft`, `text-main`, `text-muted`) and typography tokens (`--font-sans`, `--font-heading`) are defined via `@theme` in `frontend/src/index.css` rather than a v3 `tailwind.config.js`.

2. **TypeScript Consistency Renames (`frontend/src/`)**:
   - Replaced empty scaffolded `frontend/src/connection/store.js` with `frontend/src/connection/store.ts`.
   - Replaced empty scaffolded `frontend/src/routes/routes.jsx` with `frontend/src/routes/routes.tsx`.
   - Configured `@/*` path alias in both `frontend/tsconfig.app.json` and `frontend/vite.config.ts`.

3. **Backend ES Modules (`backend/package.json`)**:
   - Updated `backend/package.json` from `"type": "commonjs"` to `"type": "module"` and `"main": "src/server.js"` to satisfy Section 3.2 ("Use JavaScript with ES modules and JSDoc comments on service functions").

4. **Prisma v6 (`@prisma/client@^6.19.3`, `prisma@^6.19.3`)**:
   - Aligned both `@prisma/client` and `prisma` CLI to v6.19.3 so `schema.prisma` `datasource db { url = env("DATABASE_URL") }` and classic `new PrismaClient()` work cleanly without Prisma 7/8 config adapter changes.

5. **Monetary Precision (`Decimal(12,2)` + Integer Paise Math)**:
   - All money fields (`FeeStructure.amount`, `FeeInvoice.*`, `FeePayment.amount`, `SalaryStructure.*`, `SalaryPayment.*`, `Expense.amount`) use PostgreSQL `Decimal(12, 2)`.
   - All arithmetic in `backend/src/utils/money.js` converts amounts to integer paise (`Math.round(value * 100)`) before adding, subtracting, or computing proportions (e.g., unpaid leave deductions) and converts back via `paiseToDecimalString`.

6. **Overdue Invoices & Late Fine**:
   - Overdue invoice status (`PENDING`/`PARTIAL` past `dueDate` -> `OVERDUE`) is synchronized both on invoice/dashboard reads (`syncOverdueInvoices()`) and by a daily background interval job (`backend/src/jobs/overdueInvoices.job.js`).
   - Late fines read `lateFineEnabled`, `lateFineType` (`PER_DAY` or `FLAT`), and `lateFineAmount` from `Setting` and expose `suggestedFine` on invoice responses while allowing fee collectors to adjust before payment.

7. **Timetable Substitutions vs Regular Entries**:
   - `TimetableEntry` uses database unique constraints (`uq_timetable_teacher_slot`, `uq_timetable_class_slot`) and hard-deletes on slot removal so freed slots can be reassigned cleanly.
   - Date-specific substitutions are stored in `TimetableSubstitute` (`@@unique([timetableEntryId, date])`) so regular weekly schedules remain intact.

8. **Teacher Portal Login Provisioning**:
   - Creating a teacher includes an optional `createLogin` flag that provisions a linked `User` (`role: TEACHER`) with `mustChangePassword: true` (default password `Teacher@12345` when not specified) inside the same transaction.

9. **Auth Token Strategy**:
   - Short-lived JWT access tokens (`15m`) are kept in Redux memory (never `localStorage`), while refresh tokens (`7d`) are stored as SHA-256 hashes in `RefreshToken` and delivered via `httpOnly`, `sameSite=lax`, `secure` (in production) cookies on `/api/v1/auth`.

10. **API Tests (`backend/tests/api.test.js`)**:
    - Jest + Supertest API tests mock `@prisma/client` database calls via `jest.unstable_mockModule('../src/config/database.js', ...)` so the test suite verifies Express routing, Zod validation, JWT auth, RBAC (including Manager 403 restrictions), fee receipt generation, timetable 409 conflicts, and leave approval deterministically without requiring an active PostgreSQL server during CI/offline runs.

11. **Future Phase Placeholders**:
    - `StudentAttendance` and `TeacherAttendance` tables and `AttendanceStatus` enum are present in `backend/prisma/schema.prisma` with `TODO` markers; their APIs/UI are deferred. The Teacher Portal sidebar displays a disabled `"Attendance (Coming soon)"` menu item.

12. **Skeuomorphic Theme Override (User Request)**:
    - Per user direction, updated the UI design system in `frontend/index.html` and `frontend/src/index.css` to match the Folio Skeuomorphism CRM Dashboard aesthetic (`Fraunces`, `Inter`, `IBM Plex Mono`, `Caveat` fonts; woven linen desk `#d3cab9`, stitched espresso-leather sidebar `#5e3d2b`–`#3d261b`, brushed-aluminum toolbar, brass coins/buttons `#c7a45c`, forest-green primary `#2f6b4f`, warm ivory paper cards `#faf7f1`, recessed wells `#e9e2d6`, and a wood-framed corkboard with pinned index cards on `AdminDashboardPage`).

13. **Class Range (Nursery–Class 10) & 8 Periods**:
    - Per user confirmation, the school curriculum spans `Nursery` through `Class 10` (`backend/prisma/seed.js` automatically cleans up any previously seeded `Class 11`/`Class 12` records) and runs 8 total periods (`Period 1–4`, `Lunch Break`, `Period 5–7`).

14. **Role-Scoped Tasks & Persistent History**:
    - Non-Super-Admin users (`MANAGER`, `ACCOUNTANT`, `TEACHER`) have a personal Legal Pad Tasks page (`/tasks` or `/teacher/tasks`) to define, edit, and complete tasks; all completed, pending, and overdue tasks remain persisted in the PostgreSQL `Task` table (`isCompleted`, `completedAt`, `dueDate`).
    - `SUPER_ADMIN` does not see the personal task-creation page (`403` on personal task endpoints) and instead gets `/staff-tasks` (`GET /api/v1/tasks/staff-overview`) to monitor every staff member's completed, pending, and overdue tasks.
