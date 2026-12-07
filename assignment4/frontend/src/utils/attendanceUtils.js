export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Half-Day', 'Leave'];

export const DEPARTMENT_SUGGESTIONS = [
  'Engineering',
  'Human Resources',
  'Finance',
  'Marketing',
  'Sales',
  'Operations',
  'Product',
  'Customer Support',
];

/**
 * Returns today's date in YYYY-MM-DD format using local timezone.
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Converts backend LocalTime string ("09:15:00" or "09:15") to HTML <input type="time"> value ("09:15").
 */
export function toInputTime(timeStr) {
  if (!timeStr) return '';
  return String(timeStr).slice(0, 5);
}

/**
 * Converts HTML <input type="time"> value ("09:15" or "") to Spring Boot LocalTime format ("09:15:00" or null).
 */
export function toApiTime(timeStr) {
  if (!timeStr || !String(timeStr).trim()) return null;
  const trimmed = String(timeStr).trim();
  return trimmed.length === 5 ? `${trimmed}:00` : trimmed;
}

/**
 * Formats a time string for readable table display.
 */
export function formatDisplayTime(timeStr) {
  if (!timeStr) return '—';
  const [hourStr, minuteStr] = String(timeStr).split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour) || minuteStr === undefined) return timeStr;
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, '0')}:${minuteStr} ${period}`;
}

/**
 * Computes dashboard KPI metrics from live attendance records.
 */
export function computeDashboardStats(records) {
  const uniqueEmployees = new Set();
  let presentCount = 0;
  let absentCount = 0;
  let halfDayCount = 0;
  let leaveCount = 0;

  for (const record of records) {
    if (record.employeeId) {
      uniqueEmployees.add(record.employeeId.trim().toUpperCase());
    }
    switch (record.attendanceStatus) {
      case 'Present':
        presentCount += 1;
        break;
      case 'Absent':
        absentCount += 1;
        break;
      case 'Half-Day':
        halfDayCount += 1;
        break;
      case 'Leave':
        leaveCount += 1;
        break;
      default:
        break;
    }
  }

  return {
    totalEmployees: uniqueEmployees.size,
    totalRecords: records.length,
    presentCount,
    absentCount,
    halfDayCount,
    leaveCount,
  };
}

/**
 * Validates Add/Edit Attendance form fields on the client before submitting to the REST API.
 */
export function validateAttendanceForm(values) {
  const errors = {};

  const employeeId = (values.employeeId || '').trim();
  const employeeName = (values.employeeName || '').trim();
  const department = (values.department || '').trim();
  const attendanceDate = (values.attendanceDate || '').trim();
  const attendanceStatus = (values.attendanceStatus || '').trim();
  const checkInTime = (values.checkInTime || '').trim();
  const checkOutTime = (values.checkOutTime || '').trim();
  const remarks = values.remarks || '';

  if (!employeeId) {
    errors.employeeId = 'Employee ID is required.';
  } else if (employeeId.length > 50) {
    errors.employeeId = 'Employee ID must not exceed 50 characters.';
  }

  if (!employeeName) {
    errors.employeeName = 'Employee name is required.';
  } else if (employeeName.length > 100) {
    errors.employeeName = 'Employee name must not exceed 100 characters.';
  }

  if (!department) {
    errors.department = 'Department is required.';
  } else if (department.length > 100) {
    errors.department = 'Department must not exceed 100 characters.';
  }

  if (!attendanceDate) {
    errors.attendanceDate = 'Attendance date is required.';
  }

  if (!attendanceStatus) {
    errors.attendanceStatus = 'Attendance status is required.';
  } else if (!ATTENDANCE_STATUSES.includes(attendanceStatus)) {
    errors.attendanceStatus = 'Select a valid attendance status.';
  }

  if (checkInTime && checkOutTime && checkOutTime < checkInTime) {
    errors.checkOutTime = 'Check-out time cannot be earlier than check-in time.';
  }

  if (remarks.length > 500) {
    errors.remarks = 'Remarks must not exceed 500 characters.';
  }

  return errors;
}
