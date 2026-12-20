import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2, Printer } from 'lucide-react';
import {
  downloadReportFile,
  extractApiError,
  fetchReport,
  getEmployees,
} from '../api/attendanceApi.js';
import { getTodayDateString, MONTH_OPTIONS, validateDateRange } from '../utils/attendanceUtils.js';

const REPORT_TYPES = [
  { id: 'daily', label: '1. Daily Attendance Report' },
  { id: 'weekly', label: '2. Weekly Attendance Report' },
  { id: 'monthly', label: '3. Monthly Attendance Report' },
  { id: 'employee-wise', label: '4. Employee-wise Attendance Report' },
  { id: 'department-wise', label: '5. Department-wise Attendance Report' },
  { id: 'late-checkins', label: '6. Late Check-in Report' },
  { id: 'early-checkouts', label: '7. Early Check-out Report' },
  { id: 'working-hours', label: '8. Monthly Working Hours Report' },
  { id: 'attendance-percentage', label: '9. Employee Attendance Percentage Report' },
];

export default function ReportsPage({ onShowAlert }) {
  const now = new Date();
  const today = getTodayDateString();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

  const [reportType, setReportType] = useState('monthly');
  const [date, setDate] = useState(today);
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(today);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [employeeId, setEmployeeId] = useState('ALL');
  const [leavePolicy, setLeavePolicy] = useState('EXCLUDE');

  const [employees, setEmployees] = useState([]);
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    getEmployees().then(setEmployees).catch(() => {});
  }, []);

  const buildQueryParams = useCallback(() => {
    const params = { leavePolicy };
    if (employeeId && employeeId !== 'ALL') {
      params.employeeId = employeeId;
    }
    if (reportType === 'daily') {
      params.date = date;
    } else if (reportType === 'weekly') {
      params.startDate = startDate;
    } else if (reportType === 'monthly') {
      params.month = month;
      params.year = year;
    } else {
      params.startDate = startDate;
      params.endDate = endDate;
    }
    return params;
  }, [reportType, date, startDate, endDate, month, year, employeeId, leavePolicy]);

  const loadReport = useCallback(async () => {
    if (!['daily', 'weekly', 'monthly'].includes(reportType)) {
      const rangeErr = validateDateRange(startDate, endDate);
      if (rangeErr) {
        setErrorMsg(rangeErr);
        return;
      }
    }
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchReport(reportType, buildQueryParams());
      setReport(data);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to generate report.');
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  }, [reportType, startDate, endDate, buildQueryParams]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async (format) => {
    try {
      await downloadReportFile(format, reportType, buildQueryParams());
      onShowAlert('success', `Downloaded ${reportType} report as ${format.toUpperCase()}.`);
    } catch (error) {
      const { message } = extractApiError(error, `Failed to export ${format.toUpperCase()}.`);
      onShowAlert('error', message);
    }
  };

  const usesSingleDate = reportType === 'daily';
  const usesWeekStart = reportType === 'weekly';
  const usesMonthYear = reportType === 'monthly';
  const usesDateRange = !usesSingleDate && !usesWeekStart && !usesMonthYear;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h2>
          <p className="mt-1 text-sm text-slate-500">
            Generate all 9 attendance reports from PostgreSQL and export as CSV, PDF, or print.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <FileText className="h-4 w-4" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-slate-600" />
            Print
          </button>
        </div>
      </div>

      {/* Report Parameters */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.label}
                </option>
              ))}
            </select>
          </div>

          {usesSingleDate && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
              />
            </div>
          )}

          {usesWeekStart && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Week Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
              />
            </div>
          )}

          {usesMonthYear && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Month</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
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
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
                />
              </div>
            </>
          )}

          {usesDateRange && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Employee</label>
            <select
              value={employeeId}
              disabled={reportType === 'department-wise'}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-100"
            >
              <option value="ALL">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeId} — {emp.employeeName}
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
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Report Output */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium">Generating report...</p>
          </div>
        ) : report ? (
          <>
            <div className="border-b border-slate-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{report.title}</h3>
                  <p className="text-xs text-slate-500">
                    Range: {report.startDate} to {report.endDate} &bull; Leave Policy:{' '}
                    {report.leavePolicy} &bull; {report.rows.length} row(s)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(report.summary || {}).map(([key, val]) => (
                    <span
                      key={key}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                    >
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>{' '}
                      <strong>{String(val)}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {report.rows.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No records found for this report criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      {report.columns.map((col) => (
                        <th key={col} className="whitespace-nowrap px-4 py-3">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {report.columns.map((col) => (
                          <td key={col} className="whitespace-nowrap px-4 py-3 text-slate-700">
                            {String(row[col] ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
