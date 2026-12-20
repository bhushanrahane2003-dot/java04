import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Loader2,
  Pencil,
  PlusCircle,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  deleteAttendance,
  extractApiError,
  getAllAttendance,
} from '../api/attendanceApi.js';
import {
  ATTENDANCE_STATUSES,
  formatDisplayTime,
  formatHours,
  validateDateRange,
} from '../utils/attendanceUtils.js';

export default function AttendanceManagementPage({ onShowAlert }) {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortDir, setSortDir] = useState('desc');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [recordToDelete, setRecordToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await getAllAttendance({ sortDir });
      setRecords(Array.isArray(data) ? data : data.content || []);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to fetch attendance records.');
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, [sortDir]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const dateRangeError = useMemo(() => {
    if (startDate && endDate) {
      return validateDateRange(startDate, endDate);
    }
    return '';
  }, [startDate, endDate]);

  const departments = useMemo(() => {
    const unique = new Set(records.map((r) => (r.department || '').trim()).filter(Boolean));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (dateRangeError) return [];
    const query = searchTerm.trim().toLowerCase();

    return records.filter((record) => {
      if (statusFilter !== 'All' && record.attendanceStatus !== statusFilter) {
        return false;
      }
      if (departmentFilter !== 'All' && record.department !== departmentFilter) {
        return false;
      }
      if (startDate && record.attendanceDate < startDate) {
        return false;
      }
      if (endDate && record.attendanceDate > endDate) {
        return false;
      }
      if (!query) return true;

      return (
        (record.employeeId || '').toLowerCase().includes(query) ||
        (record.employeeName || '').toLowerCase().includes(query) ||
        (record.department || '').toLowerCase().includes(query) ||
        String(record.attendanceId ?? '').includes(query)
      );
    });
  }, [records, searchTerm, statusFilter, departmentFilter, startDate, endDate, dateRangeError]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, departmentFilter, startDate, endDate, pageSize, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters =
    searchTerm.trim() !== '' ||
    statusFilter !== 'All' ||
    departmentFilter !== 'All' ||
    startDate !== '' ||
    endDate !== '';

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDepartmentFilter('All');
    setStartDate('');
    setEndDate('');
  };

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAttendance(recordToDelete.attendanceId);
      const deletedId = recordToDelete.attendanceId;
      const deletedName = recordToDelete.employeeName;
      setRecordToDelete(null);
      await fetchRecords();
      onShowAlert(
        'success',
        `Attendance record #${deletedId} (${deletedName}) deleted successfully.`
      );
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to delete attendance record.');
      onShowAlert('error', message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter by status, department, and date range, sort, paginate, and manage records.
          </p>
        </div>

        <Link
          to="/attendance/new"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 sm:self-auto"
        >
          <PlusCircle className="h-4 w-4" />
          Add Attendance
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Employee ID or Name..."
              aria-label="Search by Employee ID or Name"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="relative md:col-span-2">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Filter start date"
              title="Start date"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Filter end date"
              title="End date"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 md:col-span-1">
            <button
              type="button"
              onClick={() => setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              title={`Sort by attendance date (${sortDir === 'desc' ? 'Newest first' : 'Oldest first'})`}
              className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowDownUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              title="Reset filters"
              className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {dateRangeError && (
          <p className="mt-2 text-xs font-medium text-rose-600">{dateRangeError}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filteredRecords.length}</strong> of{' '}
            <strong className="text-slate-800">{records.length}</strong> record(s) — sorted by date (
            {sortDir === 'desc' ? 'newest first' : 'oldest first'})
          </span>
          <div className="flex items-center gap-2">
            <label htmlFor="page-size-select">Rows per page:</label>
            <select
              id="page-size-select"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
            >
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex items-center justify-between gap-3">
            <p>{loadError}</p>
            <button
              type="button"
              onClick={fetchRecords}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium">Loading attendance records...</p>
          </div>
        ) : paginatedRecords.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-slate-800">No attendance records found</p>
            <p className="mt-1 text-sm text-slate-500">
              {hasFilters ? 'Try adjusting your filters.' : 'Add a record to get started.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="whitespace-nowrap px-3 py-3">ID</th>
                  <th className="whitespace-nowrap px-3 py-3">Emp ID</th>
                  <th className="whitespace-nowrap px-3 py-3">Employee Name</th>
                  <th className="whitespace-nowrap px-3 py-3">Department</th>
                  <th className="whitespace-nowrap px-3 py-3">Date</th>
                  <th className="whitespace-nowrap px-3 py-3">Day</th>
                  <th className="whitespace-nowrap px-3 py-3">Check-in</th>
                  <th className="whitespace-nowrap px-3 py-3">Check-out</th>
                  <th className="whitespace-nowrap px-3 py-3">Total Hours</th>
                  <th className="whitespace-nowrap px-3 py-3">Status</th>
                  <th className="whitespace-nowrap px-3 py-3">Late Check-in</th>
                  <th className="px-3 py-3">Remarks</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginatedRecords.map((record) => (
                  <tr key={record.attendanceId} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-500">
                      #{record.attendanceId}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-semibold text-indigo-700">
                      <Link
                        to={`/employees/${encodeURIComponent(record.employeeId)}`}
                        className="hover:underline"
                      >
                        {record.employeeId}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-900">
                      {record.employeeName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {record.department}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {record.attendanceDate}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {record.dayOfWeek || '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {formatDisplayTime(record.checkInTime)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {formatDisplayTime(record.checkOutTime)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`font-semibold ${
                          record.underworked ? 'text-amber-700' : 'text-slate-800'
                        }`}
                        title={
                          record.underworked
                            ? `Below expected ${record.expectedWorkingHours} hrs`
                            : ''
                        }
                      >
                        {formatHours(record.totalWorkingHours)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusBadge status={record.attendanceStatus} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {record.lateCheckin ? (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Late (+{record.lateMinutes}m)
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">On time</span>
                      )}
                    </td>
                    <td
                      className="max-w-[180px] truncate px-3 py-3 text-slate-600"
                      title={record.remarks || ''}
                    >
                      {record.remarks && record.remarks.trim() ? record.remarks : '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          to={`/attendance/${record.attendanceId}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        <Link
                          to={`/attendance/${record.attendanceId}/edit`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setRecordToDelete(record)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && filteredRecords.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <span>
              Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDeleteModal
        record={recordToDelete}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setRecordToDelete(null)}
      />
    </div>
  );
}
