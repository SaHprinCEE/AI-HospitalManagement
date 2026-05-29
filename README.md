# AI-Powered Hospital Management System

## Complete Project README
**React • Spring Boot • MySQL • Claude API • JWT • Voice + Multilingual**

---

## 1. Project Overview
A full-stack AI-powered Hospital Management System that handles patient registration, appointment booking, doctor management, prescriptions, lab reports, billing, and bed management — all tied together by an intelligent Claude AI chatbot that speaks Hindi, Bengali, English, Tamil, and Telugu.

The chatbot reads each patient's real data from MySQL (appointments, prescriptions, lab reports, bills) and injects it into Claude's system prompt — so it gives personalized answers without any manual data entry. Same context-injection architecture as the e-commerce chatbot, adapted for the medical domain.

---

## 2. Three User Roles
The system has three distinct roles. On the Login / Register page the user FIRST selects their role, and only then fills in their details. This is the most important UX decision in the project.

| Role | Who Uses It | What They Can Do |
|------|-------------|------------------|
| **PATIENT** | Registered patients | Book appointments, view records, prescriptions, lab reports, bills, use AI chatbot |
| **DOCTOR** | Hospital doctors (created by admin) | View schedule, see patient list, write prescriptions, mark appointments complete |
| **ADMIN** | Hospital administrator | Manage doctors, departments, beds, view all bills, upload lab reports |

---

## 3. Role-Based Login & Register Flow (Step by Step)
This is the feature you specifically asked for — user selects role FIRST before filling any form.

### How the Register Page Works
1. User opens Register page
2. THREE role buttons shown at the top: Patient | Doctor | Admin
3. User clicks their role — button highlights in green
4. ONLY THEN the registration form fields appear below
5. Patient form has: Name, Email, Password, Phone, Date of Birth, Blood Group
6. Doctor form has: Name, Email, Password, Phone, Specialization, Experience, Department, Fees
7. Admin form has: Name, Email, Password, Admin Secret Key (extra security)
8. On submit → Spring Boot saves user with role field in DB

### How the Login Page Works
9. User opens Login page
10. THREE role buttons shown: Patient | Doctor | Admin
11. User clicks their role
12. Email and Password fields appear
13. On submit → Spring Boot verifies credentials AND checks role matches
14. If role does not match (e.g. doctor trying to login as patient) → error shown
15. On success → JWT token returned with role embedded inside
16. React reads role from JWT → redirects to correct dashboard

*(Code snippets for React and Spring Boot provided in original documentation)*

---

## 4. Spring Boot Project Structure
```text
src/main/java/com/hospital/
├── config/
│   ├── SecurityConfig.java       -- JWT + CORS + role-based access
│   └── ClaudeApiConfig.java      -- Claude API properties
├── controller/
│   ├── AuthController.java       -- /api/auth/register, /api/auth/login
│   ├── DepartmentController.java -- /api/departments
│   ├── DoctorController.java     -- /api/doctors
│   ├── SlotController.java       -- /api/slots
│   ├── AppointmentController.java-- /api/appointments
│   ├── MedicalRecordController.java
│   ├── PrescriptionController.java
│   ├── LabReportController.java
│   ├── BedController.java
│   ├── BillController.java
│   └── ChatController.java       -- /api/chat
├── service/
│   ├── AuthService.java
│   ├── AppointmentService.java
│   └── ChatService.java          -- Claude API + context injection
├── repository/          -- JPA repos for all 11 tables
├── model/               -- Entity classes for all 11 tables
├── dto/                 -- Request/Response DTOs
└── security/
    ├── JwtUtil.java     -- Generate + validate + extract role from JWT
    └── JwtFilter.java   -- Intercept all requests
```

---

## 5. All REST API Endpoints
| Method | Endpoint | Role Allowed | Purpose |
|--------|----------|--------------|---------|
| POST | `/api/auth/register` | All | Register as Patient / Doctor / Admin |
| POST | `/api/auth/login` | All | Login with role verification |
| GET | `/api/departments` | All | List all departments |
| GET | `/api/doctors/{deptId}` | All | Doctors in a department |
| GET | `/api/slots/{doctorId}/{date}`| Patient | Available time slots |
| POST | `/api/appointments/book` | Patient | Book an appointment (auto saves) |
| GET | `/api/appointments/my` | Patient | My appointments |
| PUT | `/api/appointments/{id}/cancel` | Patient | Cancel appointment |
| GET | `/api/appointments/today` | Doctor | Doctor's schedule today |
| PUT | `/api/appointments/{id}/complete` | Doctor | Mark appointment complete |
| GET | `/api/medical-records/my` | Patient | My medical history |
| POST | `/api/medical-records` | Doctor | Create medical record |
| GET | `/api/prescriptions/my` | Patient | My prescriptions |
| POST | `/api/prescriptions` | Doctor | Write prescription |
| GET | `/api/lab-reports/my` | Patient | My lab reports |
| POST | `/api/lab-reports` | Admin | Upload lab report |
| GET | `/api/beds/availability` | All | Check bed availability |
| PUT | `/api/beds/{id}/assign` | Admin | Assign bed to patient |
| GET | `/api/bills/my` | Patient | My bills |
| PUT | `/api/bills/{id}/pay` | Patient | Pay bill |
| GET | `/api/admin/doctors` | Admin | All doctors list |
| POST | `/api/admin/doctors` | Admin | Add new doctor |
| POST | `/api/chat/send` | Patient | Send message to AI bot |
| GET | `/api/chat/history` | Patient | Get chat history |

---

## 6. React Frontend — All Pages
| Page / Route | Role | What It Shows |
|--------------|------|---------------|
| `/login` | All | Role selector buttons first, then email + password |
| `/register` | All | Role selector buttons first, then role-specific form |
| `/patient/dashboard` | Patient | Welcome card, upcoming appointment, quick links |
| `/patient/book-appointment` | Patient | Select dept → doctor → date → slot → confirm |
| `/patient/appointments` | Patient | List of all past and upcoming appointments |
| `/patient/medical-records`| Patient | Visit history with diagnosis and notes |
| `/patient/prescriptions` | Patient | All prescriptions with medicine, dosage, duration |
| `/patient/lab-reports` | Patient | All lab test results with normal range comparison |
| `/patient/bills` | Patient | Bills list with payment status and Pay Now button |
| `/patient/chat` | Patient | AI chatbot with voice + language selector |
| `/doctor/dashboard` | Doctor | Today's appointment count, quick stats |
| `/doctor/schedule` | Doctor | Today's patient list with time slots |
| `/doctor/patient/:id` | Doctor | Full patient history, write prescription |
| `/admin/dashboard` | Admin | Hospital stats — beds, doctors, revenue |
| `/admin/doctors` | Admin | Manage doctors — add, deactivate |
| `/admin/beds` | Admin | Bed occupancy map — assign / free beds |
| `/admin/lab-reports` | Admin | Upload lab reports for patients |
| `/admin/bills` | Admin | All bills, filter by status |

---

## 7. AI Chatbot — Context Injection for Hospital
Same concept as e-commerce. Spring Boot fetches the patient's real data from MySQL and injects it into Claude's system prompt before every API call. Claude does not access the database directly.

### What Gets Injected Into Context
| Data Type | Where Fetched From | Example Injected Text |
|-----------|--------------------|-----------------------|
| Appointments | `appointments` table | Upcoming: Dr. Sharma, Cardiology, May 20 at 10 AM |
| Medical records| `medical_records` table| Last visit: May 1 — Diagnosis: Viral fever |
| Prescriptions | `prescriptions` table| Paracetamol 500mg — twice daily — 5 days |
| Lab reports | `lab_reports` table | Hemoglobin: 11.2 (Normal: 12-16) — May 10 |
| Bills | `bills` table | Bill #201 — Rs.1500 — PENDING |

---

## 8. Voice + Multilingual Feature
Patients can speak in Hindi, Bengali, English, Tamil, or Telugu and hear the bot reply in the same language. Uses browser's built-in Web Speech API and SpeechSynthesis API — completely free, no extra service needed.

---

## 9. Edge Cases and Solutions
| # | Edge Case | Problem | Solution |
|---|-----------|---------|----------|
| 1 | Double booking | Two patients book same slot at same time | `@Transactional` + check is_booked=TRUE before confirming. Return error if already booked. |
| 2 | Wrong role login| Doctor tries to login selecting Patient | Backend checks role in DB matches role sent in login request. Returns 403 error. |
| 3 | Doctor on leave | Patient books slot but doctor is absent | Admin marks all slots is_booked=TRUE for that date. Slots won't appear. |
| 4 | Emergency symptoms| Patient types chest pain, breathing difficulty | System prompt rule: always redirect to Emergency ward and say call 112 immediately. |
| 5 | Diagnosis request | Patient asks bot to diagnose their disease | System prompt rule: NEVER diagnose. Always say consult your doctor. |
| 6 | Past appt cancel | Patient tries to cancel an appointment already done| AppointmentService checks appointment_date is in future before allowing cancel. |
| 7 | Lab report not ready| Patient asks for report that is not yet uploaded | DB query returns empty. Bot says: report not available yet, check after 24 hours. |
| 8 | Unpaid bill reminder| Patient opens chatbot with pending bill | Context injection includes bill status. Bot reminds patient automatically. |
| 9 | JWT expired mid-chat| Token expires while patient is chatting | Spring Security returns 401. React catches it and redirects to login. |
| 10 | Admin secret key wrong| Someone tries to register as admin without key| AuthService validates adminKey against env variable. Returns 403 if wrong. |
| 11 | Token limit in chat | Long chat history makes Claude request too large | Only last 10 messages sent to Claude API. Full history stays in DB. |
| 12 | Medicine dosage | Patient asks for medicine dosage info | Bot only reads from their actual prescription in DB. Never suggests new dosage. |
