# Java & Spring Boot Assignments — Employee Attendance Management System

Complete repository containing core Java programming assignments alongside the full-stack **Employee Attendance Management System** built with **Spring Boot**, **PostgreSQL**, **React JS (Vite)**, and **Tailwind CSS**.

## Repository Structure

```text
springboot project/
├── 01-arrays/                     # 1D & 2D array operations in Java
├── 02-collections/                # Java Collections Framework demos (List, Stack, Queue, Set, Map)
├── 03-exception-handling/         # Exception handling & custom checked/unchecked exceptions
├── CrudApplication/               # Spring Boot 3.5.7 REST API + Spring Data JPA + PostgreSQL
│   ├── pom.xml
│   └── src/
├── assignment4/                   # Programming Assignment 4: React JS + Tailwind CSS Frontend
│   ├── README.md
│   └── frontend/
└── assignment5/                   # Programming Assignment 5: Advanced Attendance & Analytics
    ├── README.md
    ├── API_DOCUMENTATION.md
    ├── DATABASE_SCHEMA.md
    ├── sample-reports/
    └── frontend/
```

---

## 1. Core Java Assignments (`01-arrays`, `02-collections`, `03-exception-handling`)

Compile and run any program with JDK 21+:

```bash
# 01-arrays
javac 01-arrays/ArrayOperationsDemo.java 01-arrays/TwoDArrayAndTypesDemo.java
java -cp 01-arrays ArrayOperationsDemo
java -cp 01-arrays TwoDArrayAndTypesDemo

# 02-collections
javac 02-collections/CollectionsDemo.java 02-collections/CollectionsTypedDemo.java
java -cp 02-collections CollectionsDemo
java -cp 02-collections CollectionsTypedDemo

# 03-exception-handling
javac 03-exception-handling/BankAccountExceptionDemo.java 03-exception-handling/ExceptionHandlingDemo.java
java -cp 03-exception-handling BankAccountExceptionDemo
java -cp 03-exception-handling ExceptionHandlingDemo
```

---

## 2. Full-Stack Employee Attendance Management System (`CrudApplication` + `assignment4/frontend`)

### Architecture & Complete Data Flow

```text
React UI (Vite + Tailwind CSS)
  └── Axios Client (assignment4/frontend/src/api/attendanceApi.js)
        │  HTTP JSON (/api/attendance, CORS enabled via CorsConfig.java)
        ▼
Spring Boot REST Controller (EmployeeAttendanceController.java)
        │  @Valid payload validation + GlobalExceptionHandler.java
        ▼
Service Layer (EmployeeAttendanceService.java)
        │  Business logic + descending date/ID sorting
        ▼
Spring Data JPA Repository (EmployeeAttendanceRepository.java)
        │
        ▼
PostgreSQL Database (employee_attendance_db -> employee_attendance table)
```

### REST API Endpoints (`http://localhost:8080/api/attendance`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/attendance` | Create a new attendance record (`201 Created`) |
| `GET` | `/api/attendance` | Fetch all attendance records sorted newest-first (`200 OK`) |
| `GET` | `/api/attendance/{id}` | Fetch a single attendance record by ID (`200 OK` / `404 Not Found`) |
| `PUT` | `/api/attendance/{id}` | Update an existing attendance record (`200 OK` / `404 Not Found`) |
| `DELETE` | `/api/attendance/{id}` | Delete an attendance record by ID (`200 OK` / `404 Not Found`) |

### Prerequisites & Running Locally

1. **PostgreSQL:** Ensure PostgreSQL is running on `localhost:5432` with database `employee_attendance_db` matching `CrudApplication/src/main/resources/application.properties` (`openpg` / `openpgpwd`). Hibernate (`spring.jpa.hibernate.ddl-auto=update`) automatically creates/updates the `employee_attendance` table.
2. **Start Spring Boot Backend (port `8080`):**
   ```bash
   cd CrudApplication
   mvn spring-boot:run
   ```
3. **Start React Frontend (port `5173`):**
   ```bash
   cd assignment4/frontend
   npm install
   npm run dev
   ```
4. Open **`http://localhost:5173/`** in your browser.

### Running Automated Tests

- **Backend controller & CORS tests:**
  ```bash
  mvn -f CrudApplication/pom.xml test
  ```
- **Frontend utility tests & production build:**
  ```bash
  cd assignment4/frontend
  npm test
  npm run build
  ```

---

## 3. How to Present & Demonstrate the Project

1. **Explain the Architecture:** Walk through `React UI -> Axios -> EmployeeAttendanceController -> EmployeeAttendanceService -> EmployeeAttendanceRepository -> PostgreSQL`, noting how `CorsConfig.java` enables `http://localhost:5173` to call `/api/**` and `GlobalExceptionHandler.java` returns structured `400`/`404` JSON responses.
2. **Show the Dashboard:** Open `http://localhost:5173/` and point out the 6 live KPI cards (`Total Employees`, `Total Attendance Records`, `Present`, `Absent`, `Half-Day`, `Leave`), Status Breakdown bars, and Recent Attendance Records fetched directly from PostgreSQL (zero hardcoded dummy data).
3. **Demonstrate Validation & Create (`POST`):** Open **Add Attendance**, submit with blank required fields to show client-side validation, then enter a real record and click **Submit Attendance** to show the success toast and live table update.
4. **Demonstrate Search, Filter & Edit (`GET /{id}` + `PUT`):** Go to **Attendance Management**, filter by search text/status/department/date, click **Edit** (fetches record by ID), change status (e.g., `Present` to `Half-Day`), and click **Update Attendance**.
5. **Demonstrate Delete (`DELETE`) & Persistence on Refresh:** Delete a test record via the confirmation modal, then press **F5 / Refresh** in the browser (and optionally query `SELECT * FROM employee_attendance;` in PostgreSQL) to prove all changes persist in PostgreSQL.
