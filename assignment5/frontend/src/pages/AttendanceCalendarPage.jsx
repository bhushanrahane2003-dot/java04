import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Eye, Loader2 } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  extractApiError,
  getAttendanceByDateRange,
  getAttendanceByEmployee,
  getEmployees,
} from '../api/attendanceApi.js';
import {
  ATTENDANCE_STATUSES,
  buildMonthCalendarCells,
  formatDisplayTime,
  formatHours,
  MONTH_OPTIONS,
  STATUS_COLORS,
} from '../utils/attendanceUtils.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AttendanceCalendarPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [selectedEmpId, setSelectedEmpId] = useState('ALL');
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    getEmployees().then(setEmployees).catch(() => {});
  }, []);

  const loadCalendar = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const daysInMonth = new Date(year, month, 0).getDate();
      const endDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

      const data =
        selectedEmpId === 'ALL'
          ? await getAttendanceByDateRange(startDate, endDate)
          : await getAttendanceByEmployee(selectedEmpId, { month, year });

      setRecords(data);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to load calendar attendance records.');
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  }, [month, year, selectedEmpId]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const recordsByDate = useMemo(() => {
    const map = {};
    for (const r of records) {
      if (!map[r.attendanceDate]) map[r.attendanceDate] = [];
      map[r.attendanceDate].push(r);
    }
    return map;
  }, [records]);

  const cells = useMemo(() => buildMonthCalendarCells(year, month), [year, month]);

  const handlePrevMonth = () => {
    setSelectedDate('');
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setSelectedDate('');
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthLabel = `${MONTH_OPTIONS.find((m) => m.value === month)?.label || month} ${year}`;
  const selectedDayRecords = selectedDate ? recordsByDate[selectedDate] || [] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Calendar View
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Monthly visual overview color-coded by attendance status. Click any date to inspect details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            aria-label="Filter calendar by employee"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="ALL">All Employees</option>
            {employees.map((emp) => (
              <option key={emp.employeeId} value={emp.employeeId}>
                {emp.employeeId} — {emp.employeeName}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-sm font-semibold text-slate-900">{monthLabel}</span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <span className="font-semibold text-slate-600">Legend:</span>
        {ATTENDANCE_STATUSES.map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              <p className="mt-2 text-sm">Loading monthly calendar...</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-2 pb-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
                {WEEKDAYS.map((day) => (
                  <div key={day}>{day}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {cells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`empty-${idx}`} className="h-24 rounded-xl bg-slate-50/60" />;
                  }
                  const dayRecords = recordsByDate[cell.dateStr] || [];
                  const isSelected = selectedDate === cell.dateStr;
                  const primaryStatus = dayRecords[0]?.attendanceStatus;
                  const singleStyle =
                    dayRecords.length === 1 && primaryStatus
                      ? STATUS_COLORS[primaryStatus]?.calendarCell
                      : '';

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className={`flex h-24 flex-col justify-between rounded-xl border p-2 text-left transition-all hover:shadow-sm ${
                        isSelected
                          ? 'ring-2 ring-indigo-600 border-indigo-500 bg-indigo-50/40'
                          : singleStyle ||
                            (cell.isSunday
                              ? 'border-slate-200 bg-slate-100/70'
                              : 'border-slate-200 bg-white hover:border-slate-300')
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold ${
                            cell.isSunday ? 'text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {cell.day}
                        </span>
                        {dayRecords.length > 0 && (
                          <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                            {dayRecords.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 overflow-hidden">
                        {dayRecords.slice(0, 2).map((r) => (
                          <div key={r.attendanceId} className="flex items-center gap-1 truncate text-[10px]">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                STATUS_COLORS[r.attendanceStatus]?.dot || 'bg-slate-400'
                              }`}
                            />
                            <span className="truncate font-medium text-slate-800">
                              {selectedEmpId === 'ALL' ? r.employeeId : r.attendanceStatus}
                            </span>
                          </div>
                        ))}
                        {dayRecords.length > 2 && (
                          <p className="text-[10px] font-semibold text-indigo-700">
                            +{dayRecords.length - 2} more
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Selected Date Details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            {selectedDate ? `Details for ${selectedDate}` : 'Select a Date'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {selectedDate
              ? `${selectedDayRecords.length} attendance record(s) found`
              : 'Click any day cell on the calendar to inspect its attendance records.'}
          </p>

          <div className="mt-4 space-y-3">
            {selectedDate && selectedDayRecords.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No attendance records on {selectedDate}.
              </div>
            )}

            {selectedDayRecords.map((r) => (
              <div
                key={r.attendanceId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{r.employeeName}</p>
                    <p className="font-mono text-[11px] text-indigo-700">
                      {r.employeeId} &bull; {r.department}
                    </p>
                  </div>
                  <StatusBadge status={r.attendanceStatus} />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-slate-600">
                  <span>
                    {formatDisplayTime(r.checkInTime)} – {formatDisplayTime(r.checkOutTime)}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatHours(r.totalWorkingHours)}
                  </span>
                </div>
                <div className="mt-2 flex justify-end">
                  <Link
                    to={`/attendance/${r.attendanceId}`}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Full Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
