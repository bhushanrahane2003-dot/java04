# Programming Assignment 5 — Advanced Employee Attendance Management System

Enhanced full-stack **Employee Attendance Management and Analytics System** built with **Spring Boot 3.5.7**, **PostgreSQL**, **React JS (Vite)**, **Tailwind CSS**, **React Router DOM**, **Axios**, and **Recharts**, while preserving all Assignment 4 CRUD capabilities.

---

## Folder Structure

- `CrudApplication/` — Spring Boot backend (REST APIs, business rules, analytics, CSV/PDF reports, PostgreSQL schema)
- `assignment5/frontend/` — React JS + Tailwind CSS + Recharts + React Router frontend
- `assignment5/API_DOCUMENTATION.md` — Complete REST API reference with sample requests & responses
- `assignment5/DATABASE_SCHEMA.md` — PostgreSQL tables, constraints, relationships, and calculation rules
- `assignment5/sample-reports/` — Generated CSV and PDF sample attendance reports from live PostgreSQL data

---

## Configurable Business & Calculation Rules (`CrudApplication/src/main/resources/application.properties`)

- **Office Start Time:** `attendance.office.start-time=09:30` (check-in strictly after `09:30` is marked **Late Check-in**)
- **Office End Time:** `attendance.office.end-time=18:00` (check-out before `18:00` on full working days is marked **Early Check-out**)
- **Expected Working Hours:** `8.0` hrs for `Present` / `Work From Home`; `4.0` hrs for `Half-Day`
- **Weekly Off:** `SUNDAY` (excluded from working days)
- **Public Holidays:** Configurable `attendance.office.public-holidays` plus any recorded `Holiday` dates (excluded from working days)
- **Attendance Percentage Formula:**
  `Attendance Percentage = (Present Equivalent Days / Total Working Days) × 100`
  - `Present` = `1.0`, `Work From Home` = `1.0`, `Half-Day` = `0.5`, `Absent` = `0.0`
  - `Leave` is handled per selected reporting policy (`EXCLUDE` = excused/excluded from working days denominator by default, or `COUNT_AS_ABSENT`)

---

## Running Locally

1. **PostgreSQL:** Ensure PostgreSQL is running on `localhost:5432` with database `employee_attendance_db` (`openpg` / `openpgpwd`).
2. **Start Spring Boot Backend (port `8080`):**
   ```bash
   cd CrudApplication
   mvn spring-boot:run
   ```
3. **Start React Frontend (port `5173`):**
   ```bash
   cd assignment5/frontend
   npm install
   npm run dev
   ```
4. Open **`http://localhost:5173/`** in your browser.

---

## Testing

- **Backend unit & controller tests:**
  ```bash
  mvn -f CrudApplication/pom.xml test
  ```
- **Frontend unit tests & production build:**
  ```bash
  cd assignment5/frontend
  npm test
  npm run build
  ```
