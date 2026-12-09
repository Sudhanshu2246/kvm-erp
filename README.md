# Kamla Vidya Mandir — School ERP

A full-stack School Management System built for **Kamla Vidya Mandir** with role-based access control, student admissions, academics, fee collection with PDF receipts, staff payroll with PDF payslips, conflict-checked timetables, leave management, events & notices, and accounts tracking.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Redux Toolkit (`createAsyncThunk` + Axios), React Router, React Hook Form + Zod, Recharts, React Icons, Day.js
- **Backend:** Node.js (ES Modules), Express.js, JWT + httpOnly Refresh Cookies, bcrypt (12 rounds), Zod, Helmet, CORS, express-rate-limit, Morgan, PDFKit, ExcelJS, Multer
- **Database:** PostgreSQL + Prisma ORM

---

## Prerequisites

- **Node.js** >= 20
- **PostgreSQL** >= 15 running locally (or reachable via `DATABASE_URL`)
- **npm** >= 10

---

## Setup Instructions

### 1. Create PostgreSQL Database

Create a database named `kvm_erp` in PostgreSQL:

```sql
CREATE DATABASE kvm_erp;
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set DATABASE_URL, JWT_ACCESS_SECRET, and JWT_REFRESH_SECRET
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

---

## Running the Application

Start both apps in separate terminals:

**Backend API (port 5000):**
```bash
cd backend
npm run dev
```

**Frontend App (port 5173):**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser. Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:5000`.

---

## Demo Logins (Seeded Data)

> **Security Note:** Change all demo passwords immediately before deploying to production.

| Role | Email | Password | Landing Route |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@kamlavidyamandir.local` | `Admin@12345` | `/dashboard` |
| **Manager** | `manager@kamlavidyamandir.local` | `Manager@12345` | `/dashboard` |
| **Accountant** | `accounts@kamlavidyamandir.local` | `Accounts@12345` | `/accounts/dashboard` |
| **Teacher** | `teacher@kamlavidyamandir.local` | `Teacher@12345` | `/teacher/dashboard` |

---

## Implemented Features

- **Authentication & RBAC:** JWT access tokens + rotating httpOnly refresh cookies, 4 roles (`SUPER_ADMIN`, `MANAGER`, `ACCOUNTANT`, `TEACHER`), Manager restriction blocking creation/editing of Super Admins and Managers (`403`).
- **Academics:** Academic years, classes (Nursery–Class 10), sections, and subjects with in-use delete protection.
- **Students:** Admissions with auto-generated `KVM-{YEAR}-{0001}` numbers, photo & document uploads, bulk CSV/Excel import, Excel export, bulk promotion, and fee summary.
- **Fees & Receipts:** Fee heads, class fee structures, monthly invoice generation, automatic overdue tracking & late fine rules, partial/advance collection, receipt cancellation with reason, PDF receipts (`KVM-R-{YEAR}-{000001}`), month/year student ledger, defaulters list, and collection analytics.
- **Teachers & Payroll:** Faculty profiles, subject & class assignments, salary structures, monthly payroll generation with unpaid leave deduction, salary payment tracking, and PDF payslips (`KVM-P-{YEAR}{MM}-{000001}`).
- **Timetable:** Period setup, class-wise & teacher-wise weekly grids, teacher & class double-booking conflict detection (`409`), substitute assignment, and landscape PDF export.
- **Leave Management:** Leave quotas, overlap & balance validation, Manager/Admin approval queue with suggested free substitute teachers, and leave calendar.
- **Events, Notices & Accounts:** Role-filtered events and notices, school expense tracking, income vs expense charts, and daily cash book.
- **Settings & Audit Logs:** School preferences, receipt/payslip prefixes, late-fine configuration, and automatic audit logging.
- **Teacher Portal:** Personal dashboard, weekly schedule, leave application & balance tracking, payslips download, events/notices, and profile/password management.

---

## Scripts & Verification

```bash
# Backend lint & API tests
cd backend
npm run lint
npm test

# Frontend build & lint
cd frontend
npm run build
npm run lint
```

API documentation is available in [backend/docs/openapi.yaml](backend/docs/openapi.yaml).
