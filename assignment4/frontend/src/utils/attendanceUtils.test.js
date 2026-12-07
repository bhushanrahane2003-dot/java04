import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardStats,
  formatDisplayTime,
  toApiTime,
  toInputTime,
  validateAttendanceForm,
} from './attendanceUtils.js';

test('computeDashboardStats counts unique employees and each attendance status', () => {
  const records = [
    { attendanceId: 1, employeeId: 'EMP001', attendanceStatus: 'Present' },
    { attendanceId: 2, employeeId: 'emp001', attendanceStatus: 'Half-Day' },
    { attendanceId: 3, employeeId: 'EMP002', attendanceStatus: 'Absent' },
    { attendanceId: 4, employeeId: 'EMP003', attendanceStatus: 'Leave' },
  ];

  const stats = computeDashboardStats(records);
  assert.deepEqual(stats, {
    totalEmployees: 3,
    totalRecords: 4,
    presentCount: 1,
    absentCount: 1,
    halfDayCount: 1,
    leaveCount: 1,
  });
});

test('validateAttendanceForm rejects empty mandatory fields and invalid time order', () => {
  const errors = validateAttendanceForm({
    employeeId: '   ',
    employeeName: '',
    department: '',
    attendanceDate: '',
    attendanceStatus: '',
    checkInTime: '18:00',
    checkOutTime: '09:00',
    remarks: '',
  });

  assert.ok(errors.employeeId);
  assert.ok(errors.employeeName);
  assert.ok(errors.department);
  assert.ok(errors.attendanceDate);
  assert.ok(errors.attendanceStatus);
  assert.ok(errors.checkOutTime);
});

test('validateAttendanceForm accepts valid record with optional fields blank', () => {
  const errors = validateAttendanceForm({
    employeeId: 'EMP010',
    employeeName: 'Neha Kulkarni',
    department: 'Finance',
    attendanceDate: '2026-12-04',
    attendanceStatus: 'Leave',
    checkInTime: '',
    checkOutTime: '',
    remarks: '',
  });

  assert.deepEqual(errors, {});
});

test('time conversion helpers format API and input values properly', () => {
  assert.equal(toInputTime('09:15:00'), '09:15');
  assert.equal(toInputTime(null), '');
  assert.equal(toApiTime('09:15'), '09:15:00');
  assert.equal(toApiTime(''), null);
  assert.equal(formatDisplayTime('13:30:00'), '01:30 PM');
  assert.equal(formatDisplayTime(null), '—');
});
