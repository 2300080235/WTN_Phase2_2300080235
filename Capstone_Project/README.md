# EduCore — Student Management System (Microservices)

A centralized, full-stack **Student Management System** built with **React (Vite)**, **Spring Boot 3.3 (Java 21)**, **Spring Cloud Gateway**, **JWT Security**, and **MySQL 8** using the **database-per-service** microservices architecture.

---

## Architecture Overview

```mermaid
flowchart LR
    UI["React Frontend (Vite / Nginx)<br/>:5173 (dev) / :3000 (docker)"] --> GW["API Gateway<br/>Spring Cloud Gateway :8080"]
    GW --> AUTH["AuthService :8081<br/>(sms_auth_db)"]
    GW --> STU["StudentService :8082<br/>(sms_student_db)"]
    GW --> FAC["FacultyService :8083<br/>(sms_faculty_db)"]
    GW --> CRS["CourseService :8084<br/>(sms_course_db)"]
    GW --> ATT["AttendanceService :8085<br/>(sms_attendance_db)"]
    GW --> RES["ResultService :8086<br/>(sms_result_db)"]
```

### Microservices

| Service | Port | Database | Responsibilities |
| :--- | :--- | :--- | :--- |
| **API Gateway** | `8080` | — | Centralized routing, CORS configuration, and `/health/{service}` Actuator proxies |
| **AuthService** | `8081` | `sms_auth_db` | User registration & login, BCrypt hashing, JWT issuance/validation, role-based access (`STUDENT`, `FACULTY`, `ADMIN`), profile sync on signup |
| **StudentService** | `8082` | `sms_student_db` | Student profile CRUD, roll number & cohort management, search/filtering, self-service profile editing |
| **FacultyService** | `8083` | `sms_faculty_db` | Faculty directory, designations, qualifications, specializations, department assignments |
| **CourseService** | `8084` | `sms_course_db` | Department CRUD, course catalog, seat capacity checks, student course enrollment & drop |
| **AttendanceService** | `8085` | `sms_attendance_db` | Single & bulk daily session attendance, per-course & overall percentage calculation, `<75%` shortage alerts |
| **ResultService** | `8086` | `sms_result_db` | Internal (0–40) & external (0–60) marks entry, auto 10-point grading (`O`–`F`), SGPA/CGPA transcripts & analytics |

Shared JWT authentication filter, `UserPrincipal`, and global exception handling live in the `sms-common` Maven module.

---

## Functional Modules

1. **Student Registration & Login** — Tabbed login/registration portal with JWT auth and role-aware routing.
2. **Student Profile Management** — Self-service profile editing for students; searchable CRUD directory for faculty/admin.
3. **Department & Course Management** — Academic department cards and course catalog with capacity bars & schedule info.
4. **Faculty Management** — Searchable faculty directory with office location, qualifications, and Admin CRUD.
5. **Student Course Enrollment** — Live seat availability, one-click enroll/drop, credit counter, and faculty class rosters.
6. **Attendance Management** — Student attendance percentage ring, subject-wise breakdown, shortage alerts (`<75%`), and Faculty bulk session marking sheet.
7. **Internal & External Marks Entry** — Spreadsheet-style marks entry (Internal `/40`, External `/60`) with live grade preview & bulk publish.
8. **Academic Performance Reports** — Printable official transcript with SGPA progression chart, cumulative CGPA, CSV export, and institutional grade/department analytics.
9. **Microservices Health Dashboard** — Live Spring Boot Actuator status probes across all 6 backend services.

---

## Seeded Demo Accounts

Every microservice automatically seeds realistic initial data on first startup (idempotent).

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student** | Aarav Kumar (`CSE2024001`, Sem 5) | `aarav.kumar@sms.edu` | `Student@123` |
| **Faculty** | Dr. Ananya Sharma (`CSE` HOD) | `dr.sharma@sms.edu` | `Faculty@123` |
| **Admin** | Dr. Rajesh Verma | `admin@sms.edu` | `Admin@123` |

### Case Study Walkthrough (Student Portal)
1. Click **Student** on the sign-in screen (or log in as `aarav.kumar@sms.edu` / `Student@123`).
2. Review the dashboard KPIs: enrolled courses, overall attendance percentage (notice the **CS503** `<75%` alert!), and cumulative GPA.
3. Navigate to **Course Registration** and enroll in **CS504 (Machine Learning Foundations)** — seat count updates live.
4. Open **Attendance** to inspect the overall percentage ring, subject-wise bars, and session-by-session log.
5. Open **Exam Results** and **Performance Reports** to view internal/external marks, SGPA trend chart, print the transcript, or export as CSV.

---

## Running with Docker Compose (Recommended)

Make sure Docker Desktop / Docker Engine is running, then from the project root:

```bash
cp .env.example .env
docker compose up --build
```

- **Frontend Portal**: http://localhost:3000
- **API Gateway**: http://localhost:8080
- **MySQL 8.0**: `localhost:3306` (`root` / `root`) — automatically initialized with all 6 databases via `docker/mysql/init.sql`.

---

## Running Locally (Development Mode)

### Prerequisites
- **Java 21** & **Maven 3.9+**
- **Node.js 20+** & **npm**
- **MySQL 8.0** (or pass `-Dspring-boot.run.profiles=h2` for zero-setup in-memory testing!)

### 1. Build Backend
```bash
cd Backend
mvn test
mvn package -DskipTests
```

### 2. Start Microservices & Gateway
Run each service in a separate terminal (with MySQL running on `localhost:3306`, or add `-Dspring-boot.run.profiles=h2`):

```bash
cd Backend
mvn -pl auth-service spring-boot:run
mvn -pl student-service spring-boot:run
mvn -pl faculty-service spring-boot:run
mvn -pl course-service spring-boot:run
mvn -pl attendance-service spring-boot:run
mvn -pl result-service spring-boot:run
mvn -pl api-gateway spring-boot:run
```

### 3. Start React Frontend
```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173 (Vite proxies `/api` and `/health` automatically to `http://localhost:8080`).

---

## REST API Reference (via API Gateway `:8080`)

| Prefix | Service | Key Endpoints |
| :--- | :--- | :--- |
| `/api/auth` | AuthService | `POST /register`, `POST /login`, `GET /me`, `GET /validate`, `GET /users` |
| `/api/students` | StudentService | `GET /`, `GET /me`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `GET /stats` |
| `/api/faculty` | FacultyService | `GET /`, `GET /{id}`, `GET /by-department/{code}`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `GET /stats` |
| `/api/departments` | CourseService | `GET /`, `POST /`, `PUT /{id}`, `DELETE /{id}` |
| `/api/courses` | CourseService | `GET /`, `GET /{id}`, `GET /by-faculty/{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `GET /stats` |
| `/api/enrollments` | CourseService | `GET /student/{id}`, `GET /course/{id}`, `POST /`, `DELETE /{id}` |
| `/api/attendance` | AttendanceService | `POST /mark`, `POST /mark-bulk`, `GET /student/{id}`, `GET /student/{id}/summary`, `GET /course/{id}`, `GET /low-attendance`, `GET /stats` |
| `/api/results` | ResultService | `GET /student/{id}`, `GET /course/{id}`, `POST /`, `POST /bulk`, `PUT /{id}`, `DELETE /{id}` |
| `/api/reports` | ResultService | `GET /student/{id}`, `GET /course/{id}`, `GET /overview` |

---

## Project Structure

```
Capstone_Project/
├── docker/mysql/init.sql
├── docker-compose.yml
├── .env.example
├── README.md
├── Backend/
│   ├── pom.xml
│   ├── Dockerfile
│   ├── sms-common/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── student-service/
│   ├── faculty-service/
│   ├── course-service/
│   ├── attendance-service/
│   └── result-service/
└── Frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── index.css
        ├── main.jsx
        ├── App.jsx
        ├── context/AuthContext.jsx
        ├── services/api.js
        ├── components/
        └── pages/
```

---

## Grading Scale (ResultService)

| Total Marks (`/100`) | Grade | Grade Points | Status |
| :--- | :---: | :---: | :---: |
| 90 – 100 | `O` | 10 | PASS |
| 80 – 89.9 | `A+` | 9 | PASS |
| 70 – 79.9 | `A` | 8 | PASS |
| 60 – 69.9 | `B+` | 7 | PASS |
| 50 – 59.9 | `B` | 6 | PASS |
| 40 – 49.9 | `C` | 5 | PASS |
| `< 40` or External `< 21` | `F` | 0 | FAIL |

---

## License
MIT License — Educational / Academic Project.
