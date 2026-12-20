import axios from 'axios';

const API_ROOT = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: API_ROOT,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

export function extractApiError(error, fallbackMessage = 'An unexpected error occurred.') {
  if (!error) {
    return { message: fallbackMessage, fieldErrors: {} };
  }

  if (!error.response) {
    return {
      message: `Unable to reach the Spring Boot backend at ${API_ROOT}. Please verify the server is running on port 8080.`,
      fieldErrors: {},
    };
  }

  const { data, status } = error.response;
  const fieldErrors =
    data && typeof data.details === 'object' && data.details !== null ? data.details : {};

  let message = fallbackMessage;
  if (data?.message) {
    message = data.message;
    const detailValues = Object.values(fieldErrors);
    if (detailValues.length > 0 && message === 'Invalid request payload') {
      message = detailValues.join('. ');
    }
  } else if (status === 404) {
    message = 'Attendance record not found.';
  } else if (status === 409) {
    message = 'Duplicate attendance record for this employee and date.';
  } else if (status >= 500) {
    message = 'Server error occurred while processing the request.';
  }

  return { message, fieldErrors };
}

// CRUD & Filtering (/api/attendance)
export async function getAllAttendance(params = {}) {
  const response = await apiClient.get('/attendance', { params });
  return response.data;
}

export async function getAttendanceById(id) {
  const response = await apiClient.get(`/attendance/${id}`);
  return response.data;
}

export async function createAttendance(payload) {
  const response = await apiClient.post('/attendance', payload);
  return response.data;
}

export async function updateAttendance(id, payload) {
  const response = await apiClient.put(`/attendance/${id}`, payload);
  return response.data;
}

export async function deleteAttendance(id) {
  const response = await apiClient.delete(`/attendance/${id}`);
  return response.data;
}

export async function searchAttendance(employeeName) {
  const response = await apiClient.get('/attendance/search', {
    params: { employeeName },
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function filterAttendance({ status, department }) {
  const response = await apiClient.get('/attendance/filter', {
    params: { status, department },
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAttendanceByDateRange(startDate, endDate) {
  const response = await apiClient.get('/attendance/date-range', {
    params: { startDate, endDate },
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAttendanceByEmployee(employeeId, params = {}) {
  const response = await apiClient.get(`/attendance/employee/${encodeURIComponent(employeeId)}`, {
    params,
  });
  return Array.isArray(response.data) ? response.data : [];
}

// Summaries (/api/attendance/summary)
export async function getDailySummary(date) {
  const response = await apiClient.get('/attendance/summary/daily', {
    params: date ? { date } : {},
  });
  return response.data;
}

export async function getMonthlySummary({ month, year, leavePolicy = 'EXCLUDE' } = {}) {
  const response = await apiClient.get('/attendance/summary/monthly', {
    params: { month, year, leavePolicy },
  });
  return response.data;
}

export async function getEmployeeSummary(employeeId, params = {}) {
  const response = await apiClient.get(
    `/attendance/summary/employee/${encodeURIComponent(employeeId)}`,
    { params }
  );
  return response.data;
}

// Dashboard (/api/dashboard)
export async function getDashboardStatistics(leavePolicy = 'EXCLUDE') {
  const response = await apiClient.get('/dashboard/statistics', {
    params: { leavePolicy },
  });
  return response.data;
}

export async function getAttendanceTrends(days = 7) {
  const response = await apiClient.get('/dashboard/attendance-trends', {
    params: { days },
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getLateCheckins(params = {}) {
  const response = await apiClient.get('/dashboard/late-checkins', { params });
  return response.data;
}

// Employees & Config
export async function getEmployees() {
  const response = await apiClient.get('/employees');
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAttendanceRules() {
  const response = await apiClient.get('/config/attendance-rules');
  return response.data;
}

// Reports (/api/reports)
export async function fetchReport(reportType, params = {}) {
  const response = await apiClient.get(`/reports/${reportType}`, { params });
  return response.data;
}

export function buildReportExportUrl(format, type, params = {}) {
  const searchParams = new URLSearchParams({ type });
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  return `${API_ROOT}/reports/export/${format}?${searchParams.toString()}`;
}

export async function downloadReportFile(format, type, params = {}) {
  const url = buildReportExportUrl(format, type, params);
  const response = await axios.get(url, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', `attendance-report-${type}.${format}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
