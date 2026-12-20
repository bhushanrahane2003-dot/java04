export const ATTENDANCE_STATUSES = [
  'Present',
  'Absent',
  'Half-Day',
  'Leave',
  'Work From Home',
  'Holiday',
];

export const STATUS_COLORS = {
  Present: {
    hex: '#10b981',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    calendarCell: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  Absent: {
    hex: '#ef4444',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    calendarCell: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  'Half-Day': {
    hex: '#f97316',
    badge: 'bg-orange-50 text-orange-800 ring-orange-600/20',
    dot: 'bg-orange-500',
    calendarCell: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  Leave: {
    hex: '#3b82f6',
    badge: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    dot: 'bg-blue-500',
    calendarCell: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  'Work From Home': {
    hex: '#8b5cf6',
    badge: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    dot: 'bg-purple-500',
    calendarCell: 'bg-purple-100 text-purple-900 border-purple-300',
  },
  Holiday: {
    hex: '#64748b',
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-500',
    calendarCell: 'bg-slate-200 text-slate-800 border-slate-300',
  },
};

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

export const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toInputTime(timeStr) {
  if (!timeStr) return '';
  return String(timeStr).slice(0, 5);
}

export function toApiTime(timeStr) {
  if (!timeStr || !String(timeStr).trim()) return null;
  const trimmed = String(timeStr).trim();
  return trimmed.length === 5 ? `${trimmed}:00` : trimmed;
}

export function formatDisplayTime(timeStr) {
  if (!timeStr) return '—';
  const [hourStr, minuteStr] = String(timeStr).split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour) || minuteStr === undefined) return timeStr;
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, '0')}:${minuteStr} ${period}`;
}

export function formatHours(hours) {
  if (hours === null || hours === undefined || Number.isNaN(Number(hours))) {
    return '—';
  }
  return `${Number(hours).toFixed(2)} hrs`;
}

export function formatMinutes(minutes) {
  const mins = Number(minutes || 0);
  if (mins <= 0) return '0m';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
}

export function disallowsCheckTimes(status) {
  return status === 'Absent' || status === 'Holiday';
}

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

  if (disallowsCheckTimes(attendanceStatus)) {
    if (checkInTime) {
      errors.checkInTime = `Check-in time is not allowed for ${attendanceStatus} records.`;
    }
    if (checkOutTime) {
      errors.checkOutTime = `Check-out time is not allowed for ${attendanceStatus} records.`;
    }
  } else {
    if (checkOutTime && !checkInTime) {
      errors.checkInTime = 'Check-in time is required when check-out time is provided.';
    }
    if (checkInTime && checkOutTime && checkOutTime <= checkInTime) {
      errors.checkOutTime = 'Check-out time must be later than check-in time.';
    }
  }

  if (remarks.length > 500) {
    errors.remarks = 'Remarks must not exceed 500 characters.';
  }

  return errors;
}

export function validateDateRange(startDate, endDate) {
  if (!startDate || !endDate) {
    return 'Both start date and end date are required.';
  }
  if (endDate < startDate) {
    return 'End date cannot be earlier than start date.';
  }
  return '';
}

export function buildMonthCalendarCells(year, month) {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startWeekday = firstDay.getDay(); // 0=Sun..6=Sat

  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const weekday = new Date(year, month - 1, day).getDay();
    cells.push({
      day,
      dateStr,
      isSunday: weekday === 0,
    });
  }
  return cells;
}
