import React from 'react';
import {
  ArrowRight,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PlusCircle,
  Users,
  XCircle,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { computeDashboardStats, formatDisplayTime } from '../utils/attendanceUtils.js';

export default function DashboardView({
  records,
  isLoading,
  loadError,
  onRetry,
  onNavigateAttendance,
  onStartCreate,
  onEditRecord,
}) {
  const stats = computeDashboardStats(records);

  const cards = [
    {
      label: 'Total Employees',
      value: stats.totalEmployees,
      subtitle: 'Unique employees recorded',
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600',
      borderAccent: 'border-t-indigo-500',
    },
    {
      label: 'Total Attendance Records',
      value: stats.totalRecords,
      subtitle: 'Entries stored in database',
      icon: ClipboardList,
      iconBg: 'bg-slate-100 text-slate-700',
      borderAccent: 'border-t-slate-600',
    },
    {
      label: 'Present Employees',
      value: stats.presentCount,
      subtitle: 'Marked as Present',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
      borderAccent: 'border-t-emerald-500',
    },
    {
      label: 'Absent Employees',
      value: stats.absentCount,
      subtitle: 'Marked as Absent',
      icon: XCircle,
      iconBg: 'bg-rose-50 text-rose-600',
      borderAccent: 'border-t-rose-500',
    },
    {
      label: 'Half-Day Employees',
      value: stats.halfDayCount,
      subtitle: 'Marked as Half-Day',
      icon: Clock3,
      iconBg: 'bg-amber-50 text-amber-600',
      borderAccent: 'border-t-amber-500',
    },
    {
      label: 'Employees on Leave',
      value: stats.leaveCount,
      subtitle: 'Marked as Leave',
      icon: CalendarOff,
      iconBg: 'bg-sky-50 text-sky-600',
      borderAccent: 'border-t-sky-500',
    },
  ];

  const recentRecords = records.slice(0, 5);

  const breakdownItems = [
    { label: 'Present', count: stats.presentCount, barColor: 'bg-emerald-500' },
    { label: 'Absent', count: stats.absentCount, barColor: 'bg-rose-500' },
    { label: 'Half-Day', count: stats.halfDayCount, barColor: 'bg-amber-500' },
    { label: 'Leave', count: stats.leaveCount, barColor: 'bg-sky-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Real-time overview of employee attendance fetched from PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNavigateAttendance}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            View All Records
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onStartCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add Attendance
          </button>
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
              Retry Connection
            </button>
          </div>
        </div>
      )}

      {/* 6 KPI Summary Cards */}
      <section aria-label="Dashboard statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border border-slate-200 border-t-4 ${card.borderAccent} bg-white p-5 shadow-sm transition-shadow hover:shadow-md`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">{card.label}</p>
                  {isLoading ? (
                    <div className="mt-2 h-8 w-16 animate-pulse rounded-md bg-slate-200" />
                  ) : (
                    <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">
                      {card.value}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-400">{card.subtitle}</p>
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Status Breakdown + Recent Records */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            Status Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribution across {stats.totalRecords} total record{stats.totalRecords === 1 ? '' : 's'}
          </p>

          <div className="mt-5 space-y-4">
            {breakdownItems.map((item) => {
              const percentage =
                stats.totalRecords > 0
                  ? Math.round((item.count / stats.totalRecords) * 100)
                  : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="text-xs font-semibold text-slate-600">
                      {item.count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.barColor}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Recent Attendance Records
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Latest entries loaded directly from the Spring Boot API
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateAttendance}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage all &rarr;
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentRecords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No attendance records in the database yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add your first attendance record to populate the dashboard.
              </p>
              <button
                type="button"
                onClick={onStartCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <PlusCircle className="h-4 w-4" />
                Add First Record
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4">Employee</th>
                    <th className="px-3 py-2.5">Department</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Check-in / Out</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentRecords.map((record) => (
                    <tr key={record.attendanceId} className="hover:bg-slate-50/75">
                      <td className="whitespace-nowrap py-3 pr-4">
                        <div className="font-medium text-slate-900">{record.employeeName}</div>
                        <div className="font-mono text-xs text-slate-500">{record.employeeId}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                        {record.department}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                        {record.attendanceDate}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                        {formatDisplayTime(record.checkInTime)} – {formatDisplayTime(record.checkOutTime)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <StatusBadge status={record.attendanceStatus} />
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onEditRecord(record.attendanceId)}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
