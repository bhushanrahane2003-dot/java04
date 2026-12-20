# Assignment 5 — PostgreSQL Database Schema

Database: `employee_attendance_db`

## Tables & Relationships

### 1. `employees`
Master table for employees linked via primary-foreign key relationship.

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `employee_id` | `VARCHAR(50)` | `PRIMARY KEY` |
| `employee_name` | `VARCHAR(100)` | `NOT NULL` |
| `department` | `VARCHAR(100)` | `NOT NULL` |
| `created_at` | `TIMESTAMP` | `NOT NULL` |
| `updated_at` | `TIMESTAMP` | `NOT NULL` |

### 2. `employee_attendance`
Stores individual daily attendance records with derived working hours and check-in/out flags.

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `attendance_id` | `BIGSERIAL` | `PRIMARY KEY` |
| `employee_id` | `VARCHAR(50)` | `NOT NULL`, `FOREIGN KEY (fk_attendance_employee) REFERENCES employees(employee_id)` |
| `employee_name` | `VARCHAR(100)` | `NOT NULL` |
| `department` | `VARCHAR(100)` | `NOT NULL` |
| `attendance_date` | `DATE` | `NOT NULL` |
| `check_in_time` | `TIME` | Nullable (disallowed for `ABSENT` / `HOLIDAY`) |
| `check_out_time` | `TIME` | Nullable (must be `> check_in_time`) |
| `attendance_status` | `VARCHAR(25)` | `NOT NULL`, `CHECK (attendance_status IN ('PRESENT','ABSENT','HALF_DAY','LEAVE','WORK_FROM_HOME','HOLIDAY'))` |
| `total_working_hours` | `DOUBLE PRECISION` | Derived from `check_in_time` and `check_out_time` |
| `is_late_checkin` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` |
| `is_early_checkout` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` |
| `remarks` | `VARCHAR(500)` | Nullable |
| `created_at` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `updated_at` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |

### Constraints
- `uk_employee_attendance_date`: `UNIQUE (employee_id, attendance_date)` prevents duplicate attendance entries for the same employee on the same date.
- `fk_attendance_employee`: Foreign key linking `employee_attendance.employee_id` to `employees.employee_id`.
- `employee_attendance_attendance_status_check`: Ensures only valid enum values are persisted.
