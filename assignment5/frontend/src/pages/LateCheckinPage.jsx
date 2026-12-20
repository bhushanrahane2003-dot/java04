import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlarmClock, Clock, Eye, Loader2, LogOut } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatusBadge from '../components/StatusBadge.jsx';
import { extractApiError, getLateCheckins } from '../api/attendanceApi.js';
import { formatDisplayTime, formatMinutes, MONTH_OPTIONS } from '../utils/attendanceUtils.js';

export default function LateCheckinPage() {
  const now = new Date();
  const [filterByMonth, setFilterByMonth] = useState(false);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const params = filterByMonth ? { month, year } : {};
      const res = await getLateCheckins(params);
      setData(res);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to load late check-in monitoring data.');
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  }, [filterByMonth, month, year]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Late Check-in &amp; Early Check-out Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Monitor late arrivals, early departures, per-employee late counts, and monthly summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={filterByMonth}
              onChange={(e) => setFilterByMonth(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Filter by Month
          </label>
          {filterByMonth && (
            <>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={2020}
                max={2035}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              />
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm">Loading late arrival &amp; early departure analytics...</p>
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 border-t-4 border-t-indigo-500 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Configured Office Timings
              </p>
              <p className="mt-2 flex items-center gap-2 text-xl font-bold text-slate-900">
                <Clock className="h-5 w-5 text-indigo-600" />
                {formatDisplayTime(data.officeStartTime)} – {formatDisplayTime(data.officeEndTime)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Configured in application.properties</p>
            </div>

            <div className="rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Late Check-ins
              </p>
              <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-amber-800">
                <AlarmClock className="h-6 w-6 text-amber-600" />
                {data.totalLateCheckins}
              </p>
              <p className="mt-1 text-xs text-slate-400">Check-in after {data.officeStartTime}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 border-t-4 border-t-orange-500 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Late Arrival Duration
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {formatMinutes(data.totalLateMinutes)}
              </p>
              <p className="mt-1 text-xs text-slate-400">{data.totalLateMinutes} cumulative minutes</p>
            </div>

            <div className="rounded-2xl border border-slate-200 border-t-4 border-t-pink-500 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Early Check-outs
              </p>
              <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-pink-800">
                <LogOut className="h-6 w-6 text-pink-600" />
                {data.totalEarlyCheckouts}
              </p>
              <p className="mt-1 text-xs text-slate-400">Check-out before {data.officeEndTime}</p>
            </div>
          </div>

          {/* Employee Stats & Monthly Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">
                Late Arrivals &amp; Duration per Employee
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Cumulative late arrival count and total minutes per employee
              </p>
              {data.employeeStats.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No late or early entries.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50">
                      <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                        <th className="px-3 py-2.5">Employee</th>
                        <th className="px-3 py-2.5">Late Count</th>
                        <th className="px-3 py-2.5">Late Duration</th>
                        <th className="px-3 py-2.5">Early Out</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.employeeStats.map((emp) => (
                        <tr key={emp.employeeId} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5">
                            <Link
                              to={`/employees/${encodeURIComponent(emp.employeeId)}`}
                              className="font-semibold text-indigo-700 hover:underline"
                            >
                              {emp.employeeName}
                            </Link>
                            <div className="text-xs text-slate-400">
                              {emp.employeeId} &bull; {emp.department}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-amber-700">
                            {emp.lateArrivalsCount}
                          </td>
                          <td className="px-3 py-2.5 text-slate-700">
                            {formatMinutes(emp.totalLateMinutes)}
                          </td>
                          <td className="px-3 py-2.5 text-pink-700">{emp.earlyCheckoutsCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Late Attendance Summary
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Monthly late check-in vs early check-out counts
              </p>
              {data.monthlySummaries.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No monthly data yet.</p>
              ) : (
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlySummaries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="lateCheckins" name="Late Check-ins" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="earlyCheckouts" name="Early Check-outs" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Late Check-in Records Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-base font-semibold text-slate-900">
                Late Check-in Employees ({data.lateRecords.length})
              </h3>
            </div>
            {data.lateRecords.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No late check-in records.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Check-in</th>
                      <th className="px-4 py-3">Late By</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.lateRecords.map((r) => (
                      <tr key={r.attendanceId} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-900">{r.employeeName}</span>{' '}
                          <span className="font-mono text-xs text-indigo-700">({r.employeeId})</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{r.attendanceDate}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDisplayTime(r.checkInTime)}</td>
                        <td className="px-4 py-3 font-semibold text-amber-700">
                          +{formatMinutes(r.lateMinutes)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.attendanceStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/attendance/${r.attendanceId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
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

          {/* Early Check-out Records Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-base font-semibold text-slate-900">
                Early Check-out Employees ({data.earlyCheckoutRecords.length})
              </h3>
            </div>
            {data.earlyCheckoutRecords.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No early check-out records.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Check-out</th>
                      <th className="px-4 py-3">Early By</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.earlyCheckoutRecords.map((r) => (
                      <tr key={r.attendanceId} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-900">{r.employeeName}</span>{' '}
                          <span className="font-mono text-xs text-indigo-700">({r.employeeId})</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{r.attendanceDate}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDisplayTime(r.checkOutTime)}</td>
                        <td className="px-4 py-3 font-semibold text-pink-700">
                          -{formatMinutes(r.earlyCheckoutMinutes)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.attendanceStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/attendance/${r.attendanceId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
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
      ) : null}
    </div>
  );
}
