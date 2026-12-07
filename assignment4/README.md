# Programming Assignment 4 — Employee Attendance Management System (Frontend + Backend Integration)

React JS + Vite + Tailwind CSS frontend for the Employee Attendance Management System, integrated with the Spring Boot REST API in `../CrudApplication` and PostgreSQL.

## Structure

- `assignment4/frontend/` — React JS + Vite + Tailwind CSS frontend ([frontend README](frontend/README.md))
- `CrudApplication/` (at repository root) — Spring Boot REST API (`http://localhost:8080/api/attendance`)

## Running Locally

1. Ensure PostgreSQL is running with the `employee_attendance_db` database configured in `CrudApplication/src/main/resources/application.properties`.
2. Start the Spring Boot backend (`CrudApplication`) on port `8080`.
3. Install dependencies and start the React frontend:
   ```bash
   cd assignment4/frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173/` in your browser.

## Data Flow

`React UI -> Axios (src/api/attendanceApi.js) -> Spring Boot REST Controller -> Service -> JPA Repository -> PostgreSQL`
