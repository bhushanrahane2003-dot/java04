# Assignment 5 — REST API Documentation

Base URL: `http://localhost:8080/api`

---

## 1. Attendance Management (`/api/attendance`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/attendance` | Create attendance record (`201 Created`, `400` validation/business rule, `409` duplicate employee+date) |
| `GET` | `/api/attendance` | Fetch all records (`sortDir=desc\|asc`); optional `page` & `size` params for server-side pagination |
| `GET` | `/api/attendance/{id}` | Fetch single attendance record (`200 OK` / `404 Not Found`) |
| `PUT` | `/api/attendance/{id}` | Update attendance record (`200 OK` / `400` / `404` / `409`) |
| `DELETE` | `/api/attendance/{id}` | Delete attendance record (`200 OK` / `404 Not Found`) |

### Sample `POST /api/attendance` Request
```json
{
  "employeeId": "EMP001",
  "employeeName": "Aarav Sharma",
  "department": "Engineering",
  "attendanceDate": "2026-12-21",
  "checkInTime": "09:45:00",
  "checkOutTime": "18:15:00",
  "attendanceStatus": "Present",
  "remarks": "Traffic delay"
}
```

### Allowed `attendanceStatus` Values
`Present`, `Absent`, `Half-Day`, `Leave`, `Work From Home`, `Holiday`

---

## 2. Attendance Filtering

| Method | Endpoint | Query Parameters |
| :--- | :--- | :--- |
| `GET` | `/api/attendance/search` | `employeeName` (matches employee name or ID) |
| `GET` | `/api/attendance/filter` | `status`, `department` |
| `GET` | `/api/attendance/date-range` | `startDate=YYYY-MM-DD`, `endDate=YYYY-MM-DD` |
| `GET` | `/api/attendance/employee/{employeeId}` | Optional `month`, `year`, `status` |

---

## 3. Attendance Summaries (`/api/attendance/summary`)

| Method | Endpoint | Query Parameters |
| :--- | :--- | :--- |
| `GET` | `/api/attendance/summary/daily` | Optional `date=YYYY-MM-DD` (defaults to today) |
| `GET` | `/api/attendance/summary/monthly` | Optional `month`, `year`, `leavePolicy` (`EXCLUDE` \| `COUNT_AS_ABSENT`) |
| `GET` | `/api/attendance/summary/employee/{employeeId}` | Optional `month`, `year`, `status`, `leavePolicy` |

---

## 4. Dashboard & Monitoring (`/api/dashboard`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard/statistics` | All 9 KPI counts, today's overview + present/absent %, monthly summary, department summaries, and office rules |
| `GET` | `/api/dashboard/attendance-trends?days=7` | Daily trend points for Recharts (`days=7` or `days=30`) |
| `GET` | `/api/dashboard/late-checkins` | Late check-in & early check-out records, per-employee late counts/minutes, and monthly summaries (`month`, `year` optional) |

---

## 5. Reports & Exports (`/api/reports`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/reports/daily` | Daily Attendance Report (`date`, `employeeId`) |
| `GET` | `/api/reports/weekly` | Weekly Attendance Report (`startDate`, `employeeId`) |
| `GET` | `/api/reports/monthly` | Monthly Attendance Report (`month`, `year`, `employeeId`, `leavePolicy`) |
| `GET` | `/api/reports/employee-wise` | Employee-wise Attendance Report (`startDate`, `endDate`, `employeeId`, `leavePolicy`) |
| `GET` | `/api/reports/department-wise` | Department-wise Attendance Report (`startDate`, `endDate`, `leavePolicy`) |
| `GET` | `/api/reports/late-checkins` | Late Check-in Report (`startDate`, `endDate`, `employeeId`) |
| `GET` | `/api/reports/early-checkouts` | Early Check-out Report (`startDate`, `endDate`, `employeeId`) |
| `GET` | `/api/reports/working-hours` | Monthly Working Hours Report (`startDate`, `endDate`, `month`, `year`, `employeeId`) |
| `GET` | `/api/reports/attendance-percentage` | Employee Attendance Percentage Report (`startDate`, `endDate`, `month`, `year`, `employeeId`, `leavePolicy`) |
| `GET` | `/api/reports/export/csv` | Download any report type (`?type=...`) as CSV |
| `GET` | `/api/reports/export/pdf` | Download any report type (`?type=...`) as PDF |

---

## 6. Employees & Rules

- `GET /api/employees` — List employees registered in the `employees` table
- `GET /api/config/attendance-rules` — Returns configured office timings, expected hours, weekly off, and public holidays
