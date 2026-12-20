import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthCalendarCells,
  disallowsCheckTimes,
  formatDisplayTime,
  formatHours,
  formatMinutes,
  toApiTime,
  toInputTime,
  validateAttendanceForm,
  validateDateRange,
} from './attendanceUtils.js';

test('validateAttendanceForm enforces mandatory fields, time order, and Absent/Holiday rules', () => {
  const errors = validateAttendanceForm({
    employeeId: '   ',
    employeeName: '',
    department: '',
    attendanceDate: '',
    attendanceStatus: 'Absent',
    checkInTime: '09:30',
    checkOutTime: '18:00',
    remarks: '',
  });

  assert.ok(errors.employeeId);
  assert.ok(errors.employeeName);
  assert.ok(errors.department);
  assert.ok(errors.attendanceDate);
  assert.ok(errors.checkInTime);
  assert.ok(errors.checkOutTime);

  const timeOrderErrors = validateAttendanceForm({
    employeeId: 'EMP001',
    employeeName: 'Aarav',
    department: 'Engineering',
    attendanceDate: '2026-12-20',
    attendanceStatus: 'Present',
    checkInTime: '18:00',
    checkOutTime: '09:00',
    remarks: '',
  });
  assert.ok(timeOrderErrors.checkOutTime);
});

test('validateAttendanceForm accepts Work From Home and Leave without times', () => {
  assert.deepEqual(
    validateAttendanceForm({
      employeeId: 'EMP002',
      employeeName: 'Neha',
      department: 'Product',
      attendanceDate: '2026-12-20',
      attendanceStatus: 'Work From Home',
      checkInTime: '09:15',
      checkOutTime: '18:10',
      remarks: 'Remote sprint',
    }),
    {}
  );

  assert.deepEqual(
    validateAttendanceForm({
      employeeId: 'EMP003',
      employeeName: 'Rohan',
      department: 'Finance',
      attendanceDate: '2026-12-20',
      attendanceStatus: 'Leave',
      checkInTime: '',
      checkOutTime: '',
      remarks: '',
    }),
    {}
  );
  assert.equal(disallowsCheckTimes('Holiday'), true);
  assert.equal(disallowsCheckTimes('Leave'), false);
});

test('helpers format time, hours, minutes, date ranges, and calendar grid', () => {
  assert.equal(toInputTime('09:15:00'), '09:15');
  assert.equal(toApiTime('09:15'), '09:15:00');
  assert.equal(formatDisplayTime('13:30:00'), '01:30 PM');
  assert.equal(formatHours(8.5), '8.50 hrs');
  assert.equal(formatMinutes(75), '1h 15m');
  assert.ok(validateDateRange('2026-12-20', '2026-12-10'));
  assert.equal(validateDateRange('2026-12-10', '2026-12-20'), '');

  const decCells = buildMonthCalendarCells(2026, 12);
  const nonNullDays = decCells.filter(Boolean);
  assert.equal(nonNullDays.length, 31);
  assert.equal(nonNullDays[0].dateStr, '2026-12-01');
});
