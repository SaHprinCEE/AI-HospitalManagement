# AI-Powered Hospital Management System

## Complete Project README & Build Guide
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

## 4. Complete Database Schema (MySQL)

**Table 1 — users**
```sql
CREATE TABLE users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) UNIQUE NOT NULL,
  password      VARCHAR(255) NOT NULL,  -- BCrypt hashed
  phone         VARCHAR(15),
  role          VARCHAR(20) NOT NULL,   -- PATIENT / DOCTOR / ADMIN
  date_of_birth DATE,                   -- patients only
  blood_group   VARCHAR(5),             -- patients only
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Table 2 — departments**
```sql
CREATE TABLE departments (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,  -- Cardiology, Ortho, General
  description TEXT
);
```

**Table 3 — doctors**
```sql
CREATE TABLE doctors (
  id               BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id          BIGINT NOT NULL,
  department_id    BIGINT,
  specialization   VARCHAR(100),
  experience_years INT,
  consultation_fee DECIMAL(10,2),
  available_days   VARCHAR(100),  -- 'MON,TUE,WED,THU,FRI'
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (department_id) REFERENCES departments(id)
);
```

**Table 4 — time_slots**
```sql
CREATE TABLE time_slots (
  id        BIGINT AUTO_INCREMENT PRIMARY KEY,
  doctor_id BIGINT NOT NULL,
  slot_date DATE NOT NULL,
  slot_time TIME NOT NULL,
  is_booked BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);
```

**Table 5 — appointments**
```sql
CREATE TABLE appointments (
  id               BIGINT AUTO_INCREMENT PRIMARY KEY,
  patient_id       BIGINT NOT NULL,
  doctor_id        BIGINT NOT NULL,
  slot_id          BIGINT NOT NULL,
  status           VARCHAR(30) DEFAULT 'SCHEDULED',
  -- SCHEDULED / COMPLETED / CANCELLED / NO_SHOW
  reason           TEXT,
  appointment_date DATE,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES users(id),
  FOREIGN KEY (doctor_id)  REFERENCES doctors(id),
  FOREIGN KEY (slot_id)    REFERENCES time_slots(id)
);
```

**Table 6 — medical_records**
```sql
CREATE TABLE medical_records (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  patient_id     BIGINT NOT NULL,
  doctor_id      BIGINT NOT NULL,
  appointment_id BIGINT,
  diagnosis      TEXT,
  notes          TEXT,
  visit_date     DATE,
  FOREIGN KEY (patient_id) REFERENCES users(id),
  FOREIGN KEY (doctor_id)  REFERENCES doctors(id)
);
```

**Table 7 — prescriptions**
```sql
CREATE TABLE prescriptions (
  id                BIGINT AUTO_INCREMENT PRIMARY KEY,
  medical_record_id BIGINT NOT NULL,
  medicine_name     VARCHAR(200),
  dosage            VARCHAR(100),  -- '1 tablet twice a day'
  duration          VARCHAR(100),  -- '7 days'
  FOREIGN KEY (medical_record_id) REFERENCES medical_records(id)
);
```

**Table 8 — lab_reports**
```sql
CREATE TABLE lab_reports (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  patient_id   BIGINT NOT NULL,
  test_name    VARCHAR(200),
  result       TEXT,
  normal_range VARCHAR(100),
  report_date  DATE,
  uploaded_by  BIGINT,  -- admin user id
  FOREIGN KEY (patient_id) REFERENCES users(id)
);
```

**Table 9 — beds**
```sql
CREATE TABLE beds (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  ward_type   VARCHAR(50),   -- GENERAL / ICU / PRIVATE
  bed_number  VARCHAR(20),
  is_occupied BOOLEAN DEFAULT FALSE,
  patient_id  BIGINT NULL,
  FOREIGN KEY (patient_id) REFERENCES users(id)
);
```

**Table 10 — bills**
```sql
CREATE TABLE bills (
  id               BIGINT AUTO_INCREMENT PRIMARY KEY,
  patient_id       BIGINT NOT NULL,
  appointment_id   BIGINT,
  consultation_fee DECIMAL(10,2),
  medicine_cost    DECIMAL(10,2),
  lab_cost         DECIMAL(10,2),
  total_amount     DECIMAL(10,2),
  payment_status   VARCHAR(30) DEFAULT 'PENDING',
  -- PENDING / PAID / WAIVED
  bill_date        DATE,
  FOREIGN KEY (patient_id) REFERENCES users(id)
);
```

**Table 11 — chat_messages**
```sql
CREATE TABLE chat_messages (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT NOT NULL,
  role       VARCHAR(20),   -- 'user' or 'assistant'
  message    TEXT,
  session_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## 5. Spring Boot Project Structure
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

## 6. All REST API Endpoints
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

## 7. React Frontend — All Pages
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

## 8. AI Chatbot — Context Injection for Hospital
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

## 9. Voice + Multilingual Feature
Patients can speak in Hindi, Bengali, English, Tamil, or Telugu and hear the bot reply in the same language. Uses browser's built-in Web Speech API and SpeechSynthesis API — completely free, no extra service needed.

---

## 10. Edge Cases and Solutions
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

---

## 11. Step-by-Step Build Process

### Phase 1 — Setup (Day 1)
1. Create MySQL database: `CREATE DATABASE hospital_db;`
2. Create Spring Boot project at start.spring.io — add Web, JPA, MySQL Driver, Spring Security, Lombok
3. Create React app: `npx create-react-app hospital-frontend` or `npx create-vite hospital-frontend --template react`
4. Install axios: `npm install axios react-router-dom`
5. Get Claude API key from console.anthropic.com
6. Add all keys to `application.properties` and `.env` files

### Phase 2 — Database (Day 2)
7. Create all 11 tables from the schema
8. Create all Entity (Model) classes in Spring Boot for each table
9. Create all Repository interfaces (extend JpaRepository)
10. Set `spring.jpa.hibernate.ddl-auto=update` — tables auto-create
11. Insert seed data: 3 departments, 3 doctors, 5 time slots

### Phase 3 — Auth with Role (Day 3)
12. Build User entity with role field
13. Build RegisterRequest and LoginRequest DTOs with role field
14. Build AuthService — register with role, BCrypt password, admin key check
15. Build JwtUtil — generateToken(userId, role), extractUserId, extractRole
16. Build JwtFilter — validate token on every request
17. Build SecurityConfig — permit /api/auth/**, secure rest
18. Test registration for all 3 roles using Postman

### Phase 4 — Core Backend APIs (Day 4-6)
19. Build Department APIs
20. Build Doctor APIs
21. Build Slot APIs
22. Build Appointment APIs
23. Build Medical Record APIs
24. Build Prescription APIs
25. Build Lab Report APIs
26. Build Bed APIs
27. Build Bill APIs

### Phase 5 — AI Chatbot Backend (Day 7)
28. Build ChatService.java with `buildHospitalSystemPrompt()`
29. Implement context builder
30. Add language detection
31. Call Claude API using RestTemplate
32. Save user message and bot reply
33. Build ChatController

### Phase 6 — React Frontend (Day 8-11)
34. Build RoleSelector component
35. Build Register page
36. Build Login page
37. Build AuthContext
38. Build Patient Dashboard
39. Build Book Appointment page
40. Build My Appointments, Prescriptions, Lab Reports, Bills pages
41. Build Doctor Dashboard and Schedule page
42. Build Admin Dashboard, Doctors management, Beds management
43. Build AI Chat page with VoiceInput

### Phase 7 — Voice Feature (Day 12)
44. Add VoiceInput.jsx using Web Speech API
45. Add language dropdown in Chat page
46. Add speakText() using SpeechSynthesis API
47. Add mute toggle button
48. Update ChatRequest DTO and system prompt
49. Test voice

### Phase 8 — Testing and Deployment (Day 13-14)
50. Test all 10+ edge cases
51. Add error handling and loading states
52. Push code to GitHub
53. Deploy React, Spring Boot, MySQL

---

## 12. Environment Variables

**Backend — `application.properties`**
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/hospital_db
spring.datasource.username=root
spring.datasource.password=YOUR_DB_PASSWORD
claude.api.key=YOUR_CLAUDE_API_KEY
jwt.secret=YOUR_VERY_LONG_SECRET_KEY_MIN_32_CHARS
jwt.expiration=86400000
admin.secret.key=YOUR_ADMIN_REGISTRATION_KEY
spring.jpa.hibernate.ddl-auto=update
```

**Frontend — `.env`**
```env
REACT_APP_API_URL=http://localhost:8080
```

---

## 13. Advanced Production Features & Updates

To elevate the application into a highly resilient, enterprise-ready hospital portal, three critical systems were deployed:

### 📥 1. Native HTTP Document Downloader (Bypassing Sandbox Restrictions)
* **The Problem**: Programmatic `blob:` URL downloads inside React are often blocked or stripped of filenames by modern Chromium browser sandboxes, saving downloads as cryptic UUID files.
* **The Solution**: Designed and deployed a secure native streaming endpoint `GET /api/auth/lab-reports/download/{id}?token=<jwt>` inside `AuthController.java`.
* **How It Works**:
  1. Cryptographically validates the user's session JWT directly from the query parameter.
  2. Pulls the base64-encoded document data (PDF, Word, or image) from the database CLOB.
  3. Decodes the data into binary streams at the server level.
  4. Writes the binary output cleanly to the HTTP response, using standard `Content-Disposition: attachment; filename="..."` headers.
  5. Forces the browser's native download manager to handle the download cleanly, saving the file perfectly on the user's PC with its original filename!

### 🛡️ 2. Gemini AI Free-Tier 429 Rate-Limit Shield
* **The Problem**: The Google Gemini Free Tier is restricted to 15 Requests Per Minute (RPM). If throttled once, the backend was aggressively retrying across 3 models in under 2 seconds, exacerbating the lock and outputting unreadable, raw JSON error blocks in the Chatbot UI.
* **The Solution**: Implemented a smart rate-limit interceptor inside `ChatService.java`.
* **How It Works**:
  1. The moment the backend detects a `429`, `RESOURCE_EXHAUSTED`, or `quota` error, it immediately aborts all active retry loops to preserve API key health.
  2. Returns a clean, user-friendly plain-text notice: *"⏳ Our AI assistant is temporarily resting! The free-tier Google Gemini API has hit its limit of 15 requests per minute. Please wait 30 to 45 seconds for the cooldown to finish..."*
  3. Preserves high-end portal aesthetics without ever displaying raw code or scary server traces!

### 🎨 3. Pristine Responsive Emoji restorations
* **The Problem**: Emoji characters across the entire React Admin Dashboard (`AdminDashboard.jsx`) were corrupted into unreadable ANSI characters (like `ðŸ‘¨â€ âš•ï¸ `) due to file-system encoding issues.
* **The Solution**: Conducted a byte-level UTF-8 restoration using a custom Node.js script.
* **Result**: Perfectly restored all close icons (`✖`), card titles (👨‍⚕️, 🧑‍🤝‍🧑, 📊, 🔬), calendar badges (`📅`), and warnings (`⚠️`) to original premium graphics!

