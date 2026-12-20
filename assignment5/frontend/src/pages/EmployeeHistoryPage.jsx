import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Eye, Loader2, UserCheck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  extractApiError,
  getEmployees,
  getEmployeeSummary,
  getMonthlySummary,
} from '../api/attendanceApi.js';
import {
  ATTENDANCE_STATUSES,
  formatDisplayTime,
  formatHours,
  MONTH_OPTIONS,
} from '../utils/attendanceUtils.js';

export default function EmployeeHistoryPage() {
  const { employeeId: routeEmployeeId } = useParams();
  const navigate = useNavigate();

  const now = new Date();
  const [employees, setEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState(routeEmployeeId || '');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [useAllMonths, setUseAllMonths] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [leavePolicy, setLeavePolicy] = useState('EXCLUDE');

  const [summary, setSummary] = useState(null);
  const [monthlyOverview, setMonthlyOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    getEmployees()
      .then((list) => {
        setEmployees(list);
        if (!routeEmployeeId && list.length > 0) {
          setSelectedEmpId(list[0].employeeId);
        }
      })
      .catch(() => {});
  }, [routeEmployeeId]);

  useEffect(() => {
    if (routeEmployeeId) {
      setSelectedEmpId(routeEmployeeId);
    }
  }, [routeEmployeeId]);

  const loadEmployeeHistory = useCallback(async () => {
    if (!selectedEmpId) {
      setSummary(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg('');
    try {
      const params = {
        leavePolicy,
        ...(useAllMonths ? {} : { month, year }),
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
      };
      const [empData, monthData] = await Promise.all([
        getEmployeeSummary(selectedEmpId, params),
        getMonthlySummary({ month, year, leavePolicy }),
      ]);
      setSummary(empData);
      setMonthlyOverview(monthData);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to load employee attendance history.');
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  }, [selectedEmpId, month, year, useAllMonths, statusFilter, leavePolicy]);

  useEffect(() => {
    loadEmployeeHistory();
  }, [loadEmployeeHistory]);

  const handleEmployeeChange = (newId) => {
    setSelectedEmpId(newId);
    navigate(`/employees/${encodeURIComponent(newId)}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Employee-wise Attendance History
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select an employee, month, and year to view complete attendance metrics and daily history.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Select Employee</label>
            <select
              value={selectedEmpId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {employees.length === 0 && <option value="">No employees yet</option>}
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeId} — {emp.employeeName} ({emp.department})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Month</label>
            <select
              value={month}
              disabled={useAllMonths}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-100"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Year</label>
            <input
              type="number"
              min={2020}
              max={2035}
              disabled={useAllMonths}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              <option value="All">All Statuses</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Leave Policy</label>
            <select
              value={leavePolicy}
              onChange={(e) => setLeavePolicy(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              <option value="EXCLUDE">Exclude Leave</option>
              <option value="COUNT_AS_ABSENT">Count as Absent</option>
            </select>
          </div>
        </div>

        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
          <input
            type="checkbox"
            checked={useAllMonths}
            onChange={(e) => setUseAllMonths(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Show complete all-time history instead of a single month
        </label>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm">Loading employee attendance history...</p>
        </div>
      ) : summary ? (
        <>
          {/* Employee Profile + KPI Cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {summary.employeeName}{' '}
                    <span className="font-mono text-sm font-semibold text-indigo-600">
                      ({summary.employeeId})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Department: <strong>{summary.department}</strong> &bull; Period:{' '}
                    {summary.startDate} to {summary.endDate}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-indigo-50 px-4 py-2 text-right">
                <p className="text-xs font-medium text-indigo-700">Attendance Percentage</p>
                <p className="text-2xl font-bold text-indigo-900">{summary.attendancePercentage}%</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">Present Days</p>
                <p className="mt-1 text-xl font-bold text-emerald-900">{summary.totalPresentDays}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-xs text-rose-700">Absent Days</p>
                <p className="mt-1 text-xl font-bold text-rose-900">{summary.totalAbsentDays}</p>
              </div>
              <div className="rounded-xl bg-orange-50 p-3">
                <p className="text-xs text-orange-700">Half-Days</p>
                <p className="mt-1 text-xl font-bold text-orange-900">{summary.totalHalfDays}</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3">
                <p className="text-xs text-blue-700">Leave Days</p>
                <p className="mt-1 text-xl font-bold text-blue-900">{summary.totalLeaveDays}</p>
              </div>
              <div className="rounded-xl bg-purple-50 p-3">
                <p className="text-xs text-purple-700">WFH Days</p>
                <p className="mt-1 text-xl font-bold text-purple-900">
                  {summary.totalWorkFromHomeDays}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-600">Total Hours</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {summary.totalWorkingHours}h
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-600">Avg Hours</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {summary.averageWorkingHours}h
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs text-amber-700">Late Check-ins</p>
                <p className="mt-1 text-xl font-bold text-amber-900">{summary.lateCheckinCount}</p>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">{summary.calculationFormula}</p>
          </div>

          {monthlyOverview && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/70 px-4 py-3 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span>
                  <strong>Organization Monthly Summary ({monthlyOverview.monthLabel}):</strong>{' '}
                  {monthlyOverview.totalRecords} records across {monthlyOverview.totalEmployees}{' '}
                  employee(s), average {monthlyOverview.averageWorkingHours} hrs/day, overall rate{' '}
                  <strong>{monthlyOverview.attendancePercentage}%</strong>
                </span>
              </div>
            </div>
          )}

          {/* Daily Details Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-base font-semibold text-slate-900">
                Daily Attendance Details ({summary.records.length} record
                {summary.records.length === 1 ? '' : 's'})
              </h3>
            </div>
            {summary.records.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No attendance records match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Day</th>
                      <th className="px-4 py-3">Check-in</th>
                      <th className="px-4 py-3">Check-out</th>
                      <th className="px-4 py-3">Working Hours</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Flags</th>
                      <th className="px-4 py-3">Remarks</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.records.map((r) => (
                      <tr key={r.attendanceId} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                          {r.attendanceDate}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{r.dayOfWeek}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDisplayTime(r.checkInTime)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDisplayTime(r.checkOutTime)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                          {formatHours(r.totalWorkingHours)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={r.attendanceStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs">
                          {r.lateCheckin && (
                            <span className="mr-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                              Late +{r.lateMinutes}m
                            </span>
                          )}
                          {r.earlyCheckout && (
                            <span className="rounded-full bg-pink-100 px-2 py-0.5 font-semibold text-pink-800">
                              Early -{r.earlyCheckoutMinutes}m
                            </span>
                          )}
                          {!r.lateCheckin && !r.earlyCheckout && (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-slate-600">
                          {r.remarks || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Link
                            to={`/attendance/${r.attendanceId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Add an attendance record first to view employee-wise history.
        </div>
      )}
    </div>
  );
}
