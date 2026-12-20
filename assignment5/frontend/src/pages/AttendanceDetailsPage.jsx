import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlarmClock,
  ArrowLeft,
  Calendar,
  Clock,
  Loader2,
  Pencil,
  Trash2,
  UserCheck,
} from 'lucide-react';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  deleteAttendance,
  extractApiError,
  getAttendanceById,
} from '../api/attendanceApi.js';
import {
  formatDisplayTime,
  formatHours,
  formatMinutes,
} from '../utils/attendanceUtils.js';

export default function AttendanceDetailsPage({ onShowAlert }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setLoadError('');
    getAttendanceById(id)
      .then(setRecord)
      .catch((error) => {
        const { message } = extractApiError(error, `Failed to load record #${id}.`);
        setLoadError(message);
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleConfirmDelete = async () => {
    if (!record) return;
    setIsDeleting(true);
    try {
      await deleteAttendance(record.attendanceId);
      onShowAlert('success', `Attendance record #${record.attendanceId} deleted successfully.`);
      navigate('/attendance');
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to delete attendance record.');
      onShowAlert('error', message);
    } finally {
      setIsDeleting(false);
      setShowDelete(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="mt-3 text-sm font-medium">Loading attendance details...</p>
      </div>
    );
  }

  if (loadError || !record) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <p className="font-semibold">{loadError || 'Record not found.'}</p>
        <Link
          to="/attendance"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Attendance Management
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              Attendance Details #{record.attendanceId}
            </h2>
            <StatusBadge status={record.attendanceStatus} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/employees/${encodeURIComponent(record.employeeId)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <UserCheck className="h-4 w-4" />
            Employee History
          </Link>
          <Link
            to={`/attendance/${record.attendanceId}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setShowDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Employee ID</dt>
            <dd className="mt-1 font-mono text-base font-semibold text-indigo-700">{record.employeeId}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Employee Name</dt>
            <dd className="mt-1 text-base font-semibold text-slate-900">{record.employeeName}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Department</dt>
            <dd className="mt-1 text-sm text-slate-800">{record.department}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Date &amp; Day</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm text-slate-800">
              <Calendar className="h-4 w-4 text-slate-400" />
              {record.attendanceDate} ({record.dayOfWeek})
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Check-in Time</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm text-slate-800">
              <Clock className="h-4 w-4 text-slate-400" />
              {formatDisplayTime(record.checkInTime)}
              {record.lateCheckin && (
                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  Late +{formatMinutes(record.lateMinutes)}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Check-out Time</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm text-slate-800">
              <AlarmClock className="h-4 w-4 text-slate-400" />
              {formatDisplayTime(record.checkOutTime)}
              {record.earlyCheckout && (
                <span className="ml-2 rounded-full bg-pink-100 px-2 py-0.5 text-xs font-semibold text-pink-800">
                  Early -{formatMinutes(record.earlyCheckoutMinutes)}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Working Hours</dt>
            <dd className="mt-1 text-base font-bold text-slate-900">
              {formatHours(record.totalWorkingHours)}
              {record.expectedWorkingHours > 0 && (
                <span className="ml-2 text-xs font-normal text-slate-500">
                  (Expected: {record.expectedWorkingHours} hrs
                  {record.underworked ? ' — Underworked' : ''})
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Timestamps</dt>
            <dd className="mt-1 text-xs text-slate-500">
              Created: {record.createdAt ? record.createdAt.replace('T', ' ').slice(0, 19) : '—'}
              <br />
              Updated: {record.updatedAt ? record.updatedAt.replace('T', ' ').slice(0, 19) : '—'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Remarks</dt>
            <dd className="mt-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {record.remarks && record.remarks.trim() ? record.remarks : 'No remarks added.'}
            </dd>
          </div>
        </dl>
      </div>

      <ConfirmDeleteModal
        record={showDelete ? record : null}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setShowDelete(false)}
      />
    </div>
  );
}
