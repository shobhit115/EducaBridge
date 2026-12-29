# EducaBridge Academy — Project Documentation

## A. Project Overview

**EducaBridge Academy** is a full-stack online language learning platform built for live, cohort-based instruction across English, French, German, and Spanish (including general fluency and exam preparation such as IELTS).

### Technology Stack
- **Framework:** Next.js `16.4.6` (App Router, Turbopack)
- **Frontend:** React `19.3.0`, TypeScript `5`, Tailwind CSS `4.3.3`, Lucide React
- **Backend & API:** Next.js Route Handlers (`src/app/api/*`)
- **Database:** MongoDB (`mongodb` `7.10.0` native driver)
- **Authentication:** Better Auth (`better-auth` `1.7.29`) with MongoDB adapter + custom Email OTP & Admin OTP session flow
- **Payments:** Razorpay (Orders, Signature Verification, Webhooks)
- **Email:** Resend API / Nodemailer SMTP (`src/lib/email/mailer.ts`)

### Main Application Modules
1. **Public Website (`src/app/(website)/`)** — Marketing pages, course showcase, about, contact, and policy pages.
2. **Authentication (`src/app/signin/`)** — Student/teacher sign-in, sign-up (`?mode=signup`) with OTP verification, and admin OTP login.
3. **Student Portal (`src/app/student/`)** — Dashboard, enrolled courses, course explorer & Razorpay checkout, class schedule, attendance tracking, announcements, notifications, profile, settings, and support.
4. **Teacher Portal (`src/app/teacher/`)** — Dashboard, assigned batches, class schedule, session attendance marking & corrections, learning materials, announcements, notifications, profile, and settings.
5. **Admin Portal (`src/app/admin/`)** — Overview analytics, course management, batch & session management, student & teacher management, enrolments, payments, announcements, notifications, and system settings.

---

## B. Folder Structure

```text
educa-bridge-academy/
├── public/                        # Static images and SVG assets
├── scripts/
│   └── seed.mjs                   # MongoDB index setup and demo data seeder
├── src/
│   ├── app/                       # Next.js App Router pages, layouts & API routes
│   │   ├── (website)/             # Public marketing & legal pages
│   │   ├── admin/                 # Admin portal pages & layout
│   │   ├── signin/                # Authentication page (sign-in & ?mode=signup)
│   │   ├── student/               # Student portal pages & layout
│   │   ├── teacher/               # Teacher portal pages & layout
│   │   └── api/                   # REST API route handlers (admin, auth, student, teacher, courses, payments, demo-bookings)
│   ├── components/                # Layout shells and shared UI components
│   │   ├── admin/                 # Admin layout, navigation, dashboard & shared UI
│   │   ├── student/               # Student layout, navigation & shared UI
│   │   ├── teacher/               # Teacher layout & navigation
│   │   ├── ui/                    # Core reusable UI primitives (Logo)
│   │   └── website/               # Public navbar, footer, and home sections
│   ├── features/                  # Domain-grouped components, services, schemas & types
│   │   ├── batches/               # Batch forms, calendar preview, schedule generator & services
│   │   ├── courses/               # Course catalog, filters, forms & services
│   │   ├── enrollments/           # Enrolment cards, types & services
│   │   ├── payments/              # Checkout summary & Razorpay payment service
│   │   ├── student/               # Student dashboard components & portal services
│   │   └── teacher/               # Teacher attendance, batch & schedule services
│   ├── lib/                       # Infrastructure & integrations
│   │   ├── auth/                  # Better Auth config, session helpers, admin OTP/session
│   │   ├── email/                 # Email delivery (Resend / Nodemailer)
│   │   ├── mongodb/               # MongoDB client singleton & index initialization
│   │   ├── permissions/           # Role checks and dashboard routing helpers
│   │   ├── razorpay/              # Razorpay client helper
│   │   └── env.ts                 # Environment variable accessors
│   ├── models/                    # TypeScript interfaces for MongoDB collections
│   ├── services/                  # Core shared backend services (audit, user, batch, enrollment)
│   └── types/                     # Aggregated type exports
├── proxy.ts                       # Next.js request proxy
├── next.config.ts                 # Next.js configuration
├── tsconfig.json                  # TypeScript configuration
└── PROJECT_DOCUMENTATION.md       # Project documentation
```

---

## C. Database Schemas

All application data is stored in MongoDB (`educabridge` database by default). Better Auth also manages its own `user`, `account`, and `session` collections.

### 1. `users` (`src/models/user.ts` — `UserDocument`)
Stores application profiles for **Students**, **Teachers**, and **Admins** (role-based representation via `role`).
- `_id`: `ObjectId`
- `authUserId`: `string` (unique, references Better Auth `user.id`)
- `fullName`: `string`
- `email`: `string` (unique)
- `phone`: `string` (optional)
- `preferredLanguage`: `string`
- `role`: `"student" | "teacher" | "admin"`
- `isActive`: `boolean`
- `createdAt`, `updatedAt`: `Date`

### 2. `courses` (`src/models/course.ts` — `CourseDocument`)
Represents language and exam-prep courses offered by the academy.
- `_id`: `ObjectId`
- `title`, `slug` (unique), `shortDescription`, `description`: `string`
- `language`: `"English" | "French" | "German" | "Spanish" | string`
- `courseType`: `"General Language Learning" | "Exam Preparation"`
- `level`: `string`, `examType`: `string` (optional), `thumbnail`: `string` (optional)
- `learningOutcomes`: `string[]`, `syllabus`: `{ title: string; topics: string[] }[]`
- `prerequisites`, `targetAudience`: `string` (optional)
- `courseDuration`: `number`, `durationUnit`: `"weeks" | "months" | "hours"`
- `classesPerWeek`, `classDuration`: `number` (minutes)
- `learningMaterials`: `string[]`
- `basePrice`: `number`, `currency`: `"INR"`, `registrationFee`: `number` (optional)
- `isFeatured`: `boolean`, `status`: `"draft" | "published" | "archived"`
- `createdBy`: `string`, `createdAt`, `updatedAt`: `Date`

### 3. `batches` (`src/models/batch.ts` — `BatchDocument`)
Represents scheduled cohorts linked to a course and an assigned teacher.
- `_id`: `ObjectId`
- `courseId`: `ObjectId | null` (references `courses._id`)
- `teacherId`: `ObjectId | null` (references `users._id`)
- `batchName`, `batchCode` (unique), `code` (legacy alias): `string`
- `batchType`: `"weekday" | "weekend"`
- `language`, `level`, `schedule`, `classTimings`, `timezone`: `string`
- `startDate`, `endDate`: `Date | null` (optional)
- `sessionsPerWeek`, `defaultDurationMinutes`: `number` (optional)
- `weeklySchedule`: `{ weekday: number; startTime: string; durationMinutes: number }[]` (optional)
- `holidays`: `string[]` (optional)
- `capacity`, `enrolledCount`: `number`
- `price`: `number | null` (optional override for `course.basePrice`)
- `meetingLink`: `string | null` (optional, restricted to enrolled students, assigned teacher, and admins)
- `status`: `"upcoming" | "open" | "full" | "ongoing" | "completed" | "cancelled"`
- `createdAt`, `updatedAt`: `Date`

### 4. `classSessions` (`src/models/classSession.ts` — `ClassSessionDocument`)
Individual live class sessions belonging to a batch.
- `_id`: `ObjectId`
- `batchId`: `ObjectId` (references `batches._id`)
- `teacherId`: `ObjectId` (references `users._id`)
- `title`: `string`, `topic`: `string` (optional), `sessionNumber`: `number` (optional)
- `scheduledAt`: `Date`, `endTime`: `Date | null` (optional), `durationMinutes`: `number`
- `meetingUrl`: `string`, `recordingUrl`: `string | null` (optional)
- `status`: `"scheduled" | "live" | "completed" | "cancelled"`
- `notes`: `string` (optional), `conductedAt`: `Date | null` (optional)
- `attendanceStatus`: `"pending" | "submitted"` (optional)
- `attendanceSubmittedBy`: `ObjectId | null` (optional), `attendanceSubmittedAt`: `Date | null` (optional)
- `createdAt`, `updatedAt`: `Date`

### 5. `enrollments` (`src/models/enrollment.ts` — `EnrollmentDocument`)
Links a student to a batch (and optionally a course and payment). Unique index on `(batchId, studentId)`.
- `_id`: `ObjectId`
- `studentId`: `ObjectId` (references `users._id`)
- `courseId`: `ObjectId | null` (references `courses._id`)
- `batchId`: `ObjectId` (references `batches._id`)
- `paymentId`: `ObjectId | null` (references `payments._id`)
- `enrollmentStatus`: `"pending" | "active" | "completed" | "cancelled" | "suspended"`
- `status`: `string` (legacy alias)
- `enrolledAt`: `Date`, `accessStartDate`, `accessEndDate`: `Date | null` (optional)
- `progressPercent`: `number` (optional)
- `createdAt`, `updatedAt`: `Date`

### 6. `payments` (`src/models/payment.ts` — `PaymentDocument`)
Tracks Razorpay orders and verified payments for batch enrolments.
- `_id`: `ObjectId`
- `studentId`: `ObjectId` (references `users._id`)
- `courseId`: `ObjectId` (references `courses._id`)
- `batchId`: `ObjectId` (references `batches._id`)
- `amount`: `number`, `currency`: `"INR"`
- `gateway`: `"razorpay"`
- `gatewayOrderId`, `gatewayPaymentId`, `gatewaySignature`: `string` (optional; partial unique indexes on order/payment IDs)
- `paymentStatus`: `"created" | "pending" | "authorized" | "captured" | "failed" | "refunded"`
- `paymentMethod`, `webhookEventId`: `string` (optional)
- `verifiedAt`: `Date | null` (optional)
- `createdAt`, `updatedAt`: `Date`

### 7. `attendance` & `attendanceCorrections` (`src/models/attendance.ts`)
Tracks per-session student attendance (`AttendanceDocument`, unique on `(sessionId, studentId)`) and post-submission edits (`AttendanceCorrectionDocument`).
- **`attendance`**: `_id`, `sessionId` (`classSessions._id`), `batchId` (`batches._id`), `courseId` (`courses._id | null`), `studentId` (`users._id`), `teacherId` (`users._id`), `status` (`"present" | "absent" | "late" | "excused"`), `remarks`, `markedAt`, `submittedAt`, `createdAt`, `updatedAt`.
- **`attendanceCorrections`**: `_id`, `attendanceId` (`attendance._id`), `sessionId`, `batchId`, `studentId`, `originalStatus`, `updatedStatus`, `reason`, `correctedById`, `correctedByEmail`, `correctedByRole` (`"teacher" | "admin"`), `correctedAt`.

### 8. `learningMaterials` (`src/models/learningMaterial.ts` — `LearningMaterialDocument`)
Study resources shared by teachers for a batch.
- `_id`: `ObjectId`
- `courseId`: `ObjectId | null`, `batchId`: `ObjectId`, `teacherId`: `ObjectId`
- `title`: `string`, `description`: `string` (optional)
- `materialType`: `"pdf" | "document" | "link" | "worksheet" | "notes"`
- `resourceUrl`: `string`
- `createdAt`, `updatedAt`: `Date`

### 9. `announcements` (`src/models/announcement.ts` — `AnnouncementDocument`)
Academy-wide or batch-specific announcements.
- `_id`: `ObjectId`
- `authorId`: `ObjectId` (references `users._id`)
- `batchId`: `ObjectId | null` (optional, references `batches._id`)
- `targetRole`: `"student" | "teacher" | "admin" | "all"` (optional)
- `title`, `body`: `string`, `isPinned`: `boolean`
- `createdAt`, `updatedAt`: `Date`

### 10. `notifications` (`src/models/notification.ts` — `NotificationDocument`)
User-targeted notifications.
- `_id`: `ObjectId`
- `userId`: `ObjectId` (references `users._id`)
- `title`, `message`: `string`
- `channel`: `"email" | "dashboard" | "both"`
- `isRead`: `boolean`, `link`: `string | null` (optional), `sentAt`: `Date | null` (optional)
- `createdAt`, `updatedAt`: `Date`

### 11. `demoBookings` (`src/models/demoBooking.ts` — `DemoBookingDocument`)
Captures free demo class booking requests.
- `_id`: `ObjectId`
- `fullName`, `email`, `preferredLanguage`: `string`
- `phone`, `preferredSlot`, `notes`: `string` (optional)
- `status`: `"pending" | "confirmed" | "completed" | "cancelled"`
- `assignedTeacherId`: `ObjectId | null` (optional)
- `createdAt`, `updatedAt`: `Date`

### 12. `emailOtps` (`src/models/emailOtp.ts` — `EmailOtpDocument`)
Stores hashed email OTPs with a TTL index on `expiresAt`.
- `_id`: `ObjectId`
- `email`: `string` (unique), `otpHash`: `string`, `fullName`: `string` (optional)
- `expiresAt`: `Date` (TTL `0`), `attempts`: `number`
- `createdAt`, `updatedAt`: `Date`

### 13. `auditLogs` (`src/models/auditLog.ts` — `AuditLogDocument`)
Records administrative and teacher actions for traceability.
- `_id`: `ObjectId`
- `actorId`: `ObjectId | null` (optional), `actorEmail`: `string`, `actorRole`: `UserRole | "system"`
- `action`: `string`, `targetCollection`, `targetId`: `string` (optional)
- `metadata`: `Record<string, unknown>` (optional)
- `createdAt`: `Date`

> **Note:** Placement test schemas are not present in the codebase. Assignment and submission schemas have been removed.

---

## D. Application Functionalities

- **Authentication & Role Management:** Better Auth email/password authentication with email OTP verification (`/api/auth/send-otp`, `/api/auth/verify-otp`), role-based server guards (`requireAdmin`, `requireTeacher`, `requireStudent`), and a separate admin OTP login flow (`/api/auth/admin-login`, `/api/auth/admin-verify-otp`).
- **Student Management:** Admin listing, creation, detail view, and updates (`/admin/students`, `/api/admin/students/*`); student profile and account settings (`/student/profile`, `/student/settings`).
- **Teacher Management:** Admin teacher creation, listing, and status management (`/admin/teachers`, `/api/admin/create-teacher`, `/api/admin/teachers/[id]`); teacher profile and settings (`/teacher/profile`, `/teacher/settings`).
- **Course Management:** Public course catalog (`/courses`, `/api/courses/*`) and full admin CRUD (`/admin/courses/*`, `/api/admin/courses/*`).
- **Batch Management:** Admin batch creation, editing, teacher assignment, capacity tracking, and meeting link configuration (`/admin/batches/*`, `/api/admin/batches/*`).
- **Class Scheduling:** Automated session generation from weekly schedules (`schedule-generator.ts`) with teacher overlap detection, admin session management (`/api/admin/sessions`), and student/teacher schedule views (`/student/schedule`, `/teacher/schedule`).
- **Attendance Management:** Teacher session attendance marking and submission (`/teacher/attendance`, `/teacher/batches/[batchId]/attendance/[sessionId]`), attendance correction logging, and student attendance history/rate (`/student/attendance`).
- **Enrolments:** Automated enrolment creation upon verified payment, student enrolled course portal (`/student/my-courses/*`), and admin enrolment management (`/admin/enrollments`, `/api/admin/batch-students`).
- **Payment Management:** Razorpay order creation (`/api/payments/create-order`), payment signature verification (`/api/payments/verify`), webhook handling (`/api/payments/webhook`), student checkout (`/student/checkout`), and admin payment logs (`/admin/payments`).
- **Demo Bookings:** Public submission and admin retrieval API (`/api/demo-bookings`). *Incomplete:* No dedicated admin UI page exists yet to manage demo bookings.
- **Placement Tests:** *Not implemented* in the current codebase.
- **Notifications & Announcements:** Role-scoped announcements (`/admin/announcements`, `/student/announcements`, `/teacher/announcements`) and in-app notifications with read tracking (`/api/*/notifications`).
- **Admin Management:** Central analytics overview (`/admin/dashboard`, `/api/admin/overview`) and integration health/configuration view (`/admin/settings`, `/api/admin/settings`).
