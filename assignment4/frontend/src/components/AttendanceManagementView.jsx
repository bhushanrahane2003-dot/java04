import React, { useMemo, useState } from 'react';
import {
  Filter,
  Loader2,
  Pencil,
  PlusCircle,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { ATTENDANCE_STATUSES, formatDisplayTime } from '../utils/attendanceUtils.js';

export default function AttendanceManagementView({
  records,
  isLoading,
  loadError,
  onRetry,
  onStartCreate,
  onEditRecord,
  onRequestDelete,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const departments = useMemo(() => {
    const unique = new Set(
      records.map((r) => (r.department || '').trim()).filter(Boolean)
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return records.filter((record) => {
      if (statusFilter !== 'All' && record.attendanceStatus !== statusFilter) {
        return false;
      }
      if (departmentFilter !== 'All' && record.department !== departmentFilter) {
        return false;
      }
      if (dateFilter && record.attendanceDate !== dateFilter) {
        return false;
      }
      if (!query) {
        return true;
      }

      return (
        String(record.attendanceId ?? '').toLowerCase().includes(query) ||
        (record.employeeId || '').toLowerCase().includes(query) ||
        (record.employeeName || '').toLowerCase().includes(query) ||
        (record.department || '').toLowerCase().includes(query) ||
        (record.remarks || '').toLowerCase().includes(query)
      );
    });
  }, [records, searchTerm, statusFilter, departmentFilter, dateFilter]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    statusFilter !== 'All' ||
    departmentFilter !== 'All' ||
    dateFilter !== '';

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDepartmentFilter('All');
    setDateFilter('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, update, and delete employee attendance records.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartCreate}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 sm:self-auto"
        >
          <PlusCircle className="h-4 w-4" />
          Add Attendance
        </button>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by ID, employee name, department, or remarks..."
              aria-label="Search attendance records"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by attendance status"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="All">All Statuses</option>
                {ATTENDANCE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by attendance date"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center md:col-span-1">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              title="Reset filters"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="md:hidden">Reset</span>
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing <span className="font-semibold text-slate-800">{filteredRecords.length}</span> of{' '}
            <span className="font-semibold text-slate-800">{records.length}</span> attendance record
            {records.length === 1 ? '' : 's'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>{loadError}</p>
            <button
              type="button"
              onClick={onRetry}
              className="w-fit rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Attendance Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium">Loading attendance records from backend...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-slate-800">
              {records.length === 0
                ? 'No attendance records found'
                : 'No records match your search or filters'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {records.length === 0
                ? 'Click "Add Attendance" to save a new record to PostgreSQL.'
                : 'Try clearing or adjusting your search query and filters.'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {records.length > 0 && hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={onStartCreate}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <PlusCircle className="h-4 w-4" />
                Add Attendance
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="whitespace-nowrap px-4 py-3.5">Attendance ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Employee ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Employee Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Attendance Date</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Check-in Time</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Check-out Time</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Attendance Status</th>
                  <th className="px-4 py-3.5">Remarks</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredRecords.map((record) => (
                  <tr
                    key={record.attendanceId}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-slate-500">
                      #{record.attendanceId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-indigo-700">
                      {record.employeeId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                      {record.employeeName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {record.department}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {record.attendanceDate}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {formatDisplayTime(record.checkInTime)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {formatDisplayTime(record.checkOutTime)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <StatusBadge status={record.attendanceStatus} />
                    </td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-slate-600" title={record.remarks || ''}>
                      {record.remarks && record.remarks.trim() ? record.remarks : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEditRecord(record.attendanceId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(record)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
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
      </div>
    </div>
  );
}
