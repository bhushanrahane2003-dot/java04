import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Info, Loader2, Save } from 'lucide-react';
import {
  createAttendance,
  extractApiError,
  getAttendanceById,
  getAttendanceRules,
  updateAttendance,
} from '../api/attendanceApi.js';
import {
  ATTENDANCE_STATUSES,
  DEPARTMENT_SUGGESTIONS,
  disallowsCheckTimes,
  getTodayDateString,
  toApiTime,
  toInputTime,
  validateAttendanceForm,
} from '../utils/attendanceUtils.js';

function emptyFormState() {
  return {
    employeeId: '',
    employeeName: '',
    department: '',
    attendanceDate: getTodayDateString(),
    checkInTime: '',
    checkOutTime: '',
    attendanceStatus: 'Present',
    remarks: '',
  };
}

export default function AttendanceFormPage({ onShowAlert }) {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState(emptyFormState);
  const [errors, setErrors] = useState({});
  const [rules, setRules] = useState(null);
  const [isLoadingRecord, setIsLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getAttendanceRules().then(setRules).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditMode) {
      setFormData(emptyFormState());
      setErrors({});
      setIsLoadingRecord(false);
      return;
    }

    let cancelled = false;
    setIsLoadingRecord(true);
    getAttendanceById(id)
      .then((record) => {
        if (cancelled) return;
        setFormData({
          employeeId: record.employeeId || '',
          employeeName: record.employeeName || '',
          department: record.department || '',
          attendanceDate: record.attendanceDate || getTodayDateString(),
          checkInTime: toInputTime(record.checkInTime),
          checkOutTime: toInputTime(record.checkOutTime),
          attendanceStatus: record.attendanceStatus || 'Present',
          remarks: record.remarks || '',
        });
      })
      .catch((error) => {
        if (cancelled) return;
        const { message } = extractApiError(error, `Failed to load attendance record #${id}.`);
        onShowAlert('error', message);
        navigate('/attendance');
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRecord(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, navigate, onShowAlert]);

  const timesDisabled = disallowsCheckTimes(formData.attendanceStatus);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'attendanceStatus' && disallowsCheckTimes(value)) {
        next.checkInTime = '';
        next.checkOutTime = '';
      }
      return next;
    });
    if (errors[name] || (name === 'attendanceStatus' && (errors.checkInTime || errors.checkOutTime))) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        if (name === 'attendanceStatus') {
          delete next.checkInTime;
          delete next.checkOutTime;
        }
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateAttendanceForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      employeeId: formData.employeeId.trim().toUpperCase(),
      employeeName: formData.employeeName.trim(),
      department: formData.department.trim(),
      attendanceDate: formData.attendanceDate,
      checkInTime: timesDisabled ? null : toApiTime(formData.checkInTime),
      checkOutTime: timesDisabled ? null : toApiTime(formData.checkOutTime),
      attendanceStatus: formData.attendanceStatus,
      remarks: formData.remarks.trim() ? formData.remarks.trim() : null,
    };

    setIsSubmitting(true);
    setErrors({});
    try {
      if (isEditMode) {
        const updated = await updateAttendance(id, payload);
        onShowAlert(
          'success',
          `Attendance record #${updated.attendanceId} for ${updated.employeeName} updated successfully.`
        );
      } else {
        const created = await createAttendance(payload);
        onShowAlert(
          'success',
          `Attendance record #${created.attendanceId} for ${created.employeeName} added successfully.`
        );
      }
      navigate('/attendance');
    } catch (error) {
      const { message, fieldErrors } = extractApiError(
        error,
        isEditMode ? 'Failed to update attendance record.' : 'Failed to create attendance record.'
      );
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      onShowAlert('error', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (fieldName) =>
    `w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 ${
      errors[fieldName]
        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
        : 'border-slate-300 bg-white focus:border-indigo-500 focus:ring-indigo-500/20'
    }`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/attendance"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Attendance Management
        </Link>
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {isEditMode ? 'Edit Attendance Record' : 'Add Attendance Record'}
          </h2>
          {isEditMode && (
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
              ID #{id}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {isEditMode
            ? 'Modify the attendance details and save changes to PostgreSQL.'
            : 'Create a new employee attendance record with automatic working hours & late check-in calculation.'}
        </p>
      </div>

      {rules && (
        <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <div>
            <strong>Office Rules:</strong> Standard hours {rules.officeStartTime} –{' '}
            {rules.officeEndTime} (Expected {rules.expectedWorkingHours} hrs; Half-Day{' '}
            {rules.halfDayExpectedHours} hrs). Check-in &amp; Check-out are disabled for{' '}
            <strong>Absent</strong> and <strong>Holiday</strong>, optional for <strong>Leave</strong>.
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {isLoadingRecord ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium">Loading record from backend...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="employeeId" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Employee ID <span className="text-rose-600">*</span>
                </label>
                <input
                  id="employeeId"
                  name="employeeId"
                  type="text"
                  value={formData.employeeId}
                  onChange={handleChange}
                  placeholder="e.g. EMP001"
                  maxLength={50}
                  className={inputClass('employeeId')}
                />
                {errors.employeeId && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.employeeId}</p>
                )}
              </div>

              <div>
                <label htmlFor="employeeName" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Employee Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="employeeName"
                  name="employeeName"
                  type="text"
                  value={formData.employeeName}
                  onChange={handleChange}
                  placeholder="e.g. Aarav Sharma"
                  maxLength={100}
                  className={inputClass('employeeName')}
                />
                {errors.employeeName && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.employeeName}</p>
                )}
              </div>

              <div>
                <label htmlFor="department" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Department <span className="text-rose-600">*</span>
                </label>
                <input
                  id="department"
                  name="department"
                  type="text"
                  list="department-options"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="e.g. Engineering"
                  maxLength={100}
                  className={inputClass('department')}
                />
                <datalist id="department-options">
                  {DEPARTMENT_SUGGESTIONS.map((dept) => (
                    <option key={dept} value={dept} />
                  ))}
                </datalist>
                {errors.department && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.department}</p>
                )}
              </div>

              <div>
                <label htmlFor="attendanceDate" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Attendance Date <span className="text-rose-600">*</span>
                </label>
                <input
                  id="attendanceDate"
                  name="attendanceDate"
                  type="date"
                  value={formData.attendanceDate}
                  onChange={handleChange}
                  className={inputClass('attendanceDate')}
                />
                {errors.attendanceDate && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.attendanceDate}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="attendanceStatus" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Attendance Status <span className="text-rose-600">*</span>
                </label>
                <select
                  id="attendanceStatus"
                  name="attendanceStatus"
                  value={formData.attendanceStatus}
                  onChange={handleChange}
                  className={inputClass('attendanceStatus')}
                >
                  {ATTENDANCE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                {errors.attendanceStatus && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.attendanceStatus}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkInTime" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Check-in Time {timesDisabled && <span className="text-xs text-slate-400">(Disabled)</span>}
                </label>
                <input
                  id="checkInTime"
                  name="checkInTime"
                  type="time"
                  disabled={timesDisabled}
                  value={formData.checkInTime}
                  onChange={handleChange}
                  className={`${inputClass('checkInTime')} disabled:cursor-not-allowed disabled:bg-slate-100`}
                />
                {errors.checkInTime && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.checkInTime}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkOutTime" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Check-out Time {timesDisabled && <span className="text-xs text-slate-400">(Disabled)</span>}
                </label>
                <input
                  id="checkOutTime"
                  name="checkOutTime"
                  type="time"
                  disabled={timesDisabled}
                  value={formData.checkOutTime}
                  onChange={handleChange}
                  className={`${inputClass('checkOutTime')} disabled:cursor-not-allowed disabled:bg-slate-100`}
                />
                {errors.checkOutTime && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.checkOutTime}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="remarks" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Remarks <span className="text-xs font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  id="remarks"
                  name="remarks"
                  rows={3}
                  value={formData.remarks}
                  onChange={handleChange}
                  maxLength={500}
                  placeholder="Optional notes..."
                  className={inputClass('remarks')}
                />
                <div className="mt-1 flex items-center justify-between">
                  {errors.remarks ? (
                    <p className="text-xs font-medium text-rose-600">{errors.remarks}</p>
                  ) : (
                    <span />
                  )}
                  <span className="text-xs text-slate-400">{formData.remarks.length}/500</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
              <Link
                to="/attendance"
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isEditMode ? 'Updating...' : 'Saving...'}
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {isEditMode ? 'Update Attendance' : 'Submit Attendance'}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
