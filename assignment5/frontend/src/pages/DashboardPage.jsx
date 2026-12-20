import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlarmClock,
  ArrowRight,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Home,
  LogOut,
  PlusCircle,
  RefreshCw,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  extractApiError,
  getAttendanceTrends,
  getDashboardStatistics,
} from '../api/attendanceApi.js';
import { formatHours, STATUS_COLORS } from '../utils/attendanceUtils.js';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [trendDays, setTrendDays] = useState(7);
  const [leavePolicy, setLeavePolicy] = useState('EXCLUDE');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [statsData, trendsData] = await Promise.all([
        getDashboardStatistics(leavePolicy),
        getAttendanceTrends(trendDays),
      ]);
      setStats(statsData);
      setTrends(trendsData);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to load dashboard statistics.');
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, [leavePolicy, trendDays]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpiCards = stats
    ? [
        {
          label: 'Total Employees',
          value: stats.totalEmployees,
          subtitle: 'Registered employees',
          icon: Users,
          iconBg: 'bg-indigo-50 text-indigo-600',
          border: 'border-t-indigo-500',
        },
        {
          label: 'Total Attendance Records',
          value: stats.totalRecords,
          subtitle: `Avg ${formatHours(stats.averageWorkingHours)}/day`,
          icon: ClipboardList,
          iconBg: 'bg-slate-100 text-slate-700',
          border: 'border-t-slate-600',
        },
        {
          label: 'Present Employees',
          value: stats.presentCount,
          subtitle: 'Full-day on-site attendance',
          icon: CheckCircle2,
          iconBg: 'bg-emerald-50 text-emerald-600',
          border: 'border-t-emerald-500',
        },
        {
          label: 'Absent Employees',
          value: stats.absentCount,
          subtitle: 'Unplanned absences',
          icon: XCircle,
          iconBg: 'bg-rose-50 text-rose-600',
          border: 'border-t-rose-500',
        },
        {
          label: 'Half-Day Employees',
          value: stats.halfDayCount,
          subtitle: '0.5 attendance credit',
          icon: Clock3,
          iconBg: 'bg-orange-50 text-orange-600',
          border: 'border-t-orange-500',
        },
        {
          label: 'Employees on Leave',
          value: stats.leaveCount,
          subtitle: 'Approved leave records',
          icon: CalendarOff,
          iconBg: 'bg-blue-50 text-blue-600',
          border: 'border-t-blue-500',
        },
        {
          label: 'Working From Home',
          value: stats.wfhCount,
          subtitle: 'Remote work records',
          icon: Home,
          iconBg: 'bg-purple-50 text-purple-600',
          border: 'border-t-purple-500',
        },
        {
          label: 'Late Check-in Employees',
          value: stats.lateCheckinCount,
          subtitle: `After ${stats.rules?.officeStartTime || '09:30'}`,
          icon: AlarmClock,
          iconBg: 'bg-amber-50 text-amber-700',
          border: 'border-t-amber-500',
        },
        {
          label: 'Early Check-out Employees',
          value: stats.earlyCheckoutCount,
          subtitle: `Before ${stats.rules?.officeEndTime || '18:00'}`,
          icon: LogOut,
          iconBg: 'bg-pink-50 text-pink-600',
          border: 'border-t-pink-500',
        },
      ]
    : [];

  const statusPieData = stats
    ? [
        { name: 'Present', value: stats.presentCount, color: STATUS_COLORS.Present.hex },
        { name: 'Absent', value: stats.absentCount, color: STATUS_COLORS.Absent.hex },
        { name: 'Half-Day', value: stats.halfDayCount, color: STATUS_COLORS['Half-Day'].hex },
        { name: 'Leave', value: stats.leaveCount, color: STATUS_COLORS.Leave.hex },
        { name: 'Work From Home', value: stats.wfhCount, color: STATUS_COLORS['Work From Home'].hex },
        { name: 'Holiday', value: stats.holidayCount, color: STATUS_COLORS.Holiday.hex },
      ].filter((item) => item.value > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Analytics Dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Live workforce attendance metrics, trends, and department summaries from PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={leavePolicy}
            onChange={(e) => setLeavePolicy(e.target.value)}
            aria-label="Leave reporting policy"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="EXCLUDE">Leave Policy: Excused (Exclude)</option>
            <option value="COUNT_AS_ABSENT">Leave Policy: Count as Absent</option>
          </select>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <Link
            to="/attendance/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add Attendance
          </Link>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex items-center justify-between gap-3">
            <p>{loadError}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* 9 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading && !stats
          ? Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`rounded-2xl border border-slate-200 border-t-4 ${card.border} bg-white p-5 shadow-sm transition-shadow hover:shadow-md`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500">{card.label}</p>
                      <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">
                        {card.value}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">{card.subtitle}</p>
                    </div>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              );
            })}
      </section>

      {/* Today's Overview & Monthly Summary */}
      {stats && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Today&apos;s Attendance Overview
                </h3>
                <p className="text-xs text-slate-500">
                  {stats.todayOverview.date} ({stats.todayOverview.dayOfWeek})
                </p>
              </div>
              <Link
                to="/attendance"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View table <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs font-medium text-emerald-700">Today Present %</p>
                <p className="mt-1 text-2xl font-bold text-emerald-900">
                  {stats.todayOverview.presentPercentage}%
                </p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-xs font-medium text-rose-700">Today Absent %</p>
                <p className="mt-1 text-2xl font-bold text-rose-900">
                  {stats.todayOverview.absentPercentage}%
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-600">Records Today</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {stats.todayOverview.totalRecords}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs font-medium text-amber-700">Late Today</p>
                <p className="mt-1 text-2xl font-bold text-amber-900">
                  {stats.todayOverview.lateCheckinCount}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Monthly Attendance Summary ({stats.monthlySummary.monthLabel})
                </h3>
                <p className="text-xs text-slate-500">
                  Working days: {stats.monthlySummary.workingDaysInMonth} (Sundays &amp; public
                  holidays excluded)
                </p>
              </div>
              <Link
                to="/reports"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Full reports <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-indigo-50 p-3">
                <p className="text-xs font-medium text-indigo-700">Monthly Rate</p>
                <p className="mt-1 text-2xl font-bold text-indigo-900">
                  {stats.monthlySummary.attendancePercentage}%
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-600">Total Hours</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {stats.monthlySummary.totalWorkingHours}h
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-600">Avg Hours/Day</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {stats.monthlySummary.averageWorkingHours}h
                </p>
              </div>
              <div className="rounded-xl bg-orange-50 p-3">
                <p className="text-xs font-medium text-orange-700">Underworked</p>
                <p className="mt-1 text-xl font-bold text-orange-900">
                  {stats.monthlySummary.underworkedCount}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recharts: 7-day / 30-day Trends + Status Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Attendance Trends (Last {trendDays} Days)
              </h3>
              <p className="text-xs text-slate-500">
                Daily counts by status and late check-ins
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {[7, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTrendDays(d)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    trendDays === d
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d} Days
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="present" name="Present" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="wfh" name="WFH" stroke="#8b5cf6" strokeWidth={2} />
                <Line type="monotone" dataKey="halfDay" name="Half-Day" stroke="#f97316" strokeWidth={2} />
                <Line type="monotone" dataKey="absent" name="Absent" stroke="#ef4444" strokeWidth={2} />
                <Line type="monotone" dataKey="lateCheckins" name="Late Check-ins" stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Status Distribution</h3>
          <p className="text-xs text-slate-500">Breakdown across all attendance records</p>

          {statusPieData.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-slate-400">
              No attendance records yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {statusPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Department-wise Summary Chart & Table */}
      {stats && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Department-wise Attendance Summary
              </h3>
              <p className="text-xs text-slate-500">
                Present, WFH, Half-Day, Leave, Absent, and Average Working Hours per department
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Underworked records total: <strong className="text-slate-900">{stats.underworkedCount}</strong>
            </span>
          </div>

          {stats.departmentSummaries.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No department data available yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.departmentSummaries} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="presentCount" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="wfhCount" name="WFH" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="absentCount" name="Absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-2 pr-3">Department</th>
                      <th className="px-2 py-2">Emps</th>
                      <th className="px-2 py-2">Records</th>
                      <th className="px-2 py-2">Avg Hrs</th>
                      <th className="px-2 py-2">Late</th>
                      <th className="py-2 pl-2 text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.departmentSummaries.map((dept) => (
                      <tr key={dept.department} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-medium text-slate-900">{dept.department}</td>
                        <td className="px-2 py-2.5 text-slate-600">{dept.totalEmployees}</td>
                        <td className="px-2 py-2.5 text-slate-600">{dept.totalRecords}</td>
                        <td className="px-2 py-2.5 text-slate-600">{dept.averageWorkingHours}h</td>
                        <td className="px-2 py-2.5 text-amber-700">{dept.lateCheckinCount}</td>
                        <td className="py-2.5 pl-2 text-right font-semibold text-indigo-700">
                          {dept.attendancePercentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
