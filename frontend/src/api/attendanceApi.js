import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/attendance';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

/**
 * Extracts a user-friendly error message and optional field-level validation errors
 * from an Axios error response returned by the Spring Boot GlobalExceptionHandler.
 */
export function extractApiError(error, fallbackMessage = 'An unexpected error occurred.') {
  if (!error) {
    return { message: fallbackMessage, fieldErrors: {} };
  }

  if (!error.response) {
    return {
      message:
        'Unable to reach the Spring Boot backend at ' +
        API_BASE_URL +
        '. Please verify the server is running on port 8080.',
      fieldErrors: {},
    };
  }

  const { data, status } = error.response;
  const fieldErrors = data && typeof data.details === 'object' && data.details !== null ? data.details : {};

  let message = fallbackMessage;
  if (data?.message) {
    message = data.message;
    const detailValues = Object.values(fieldErrors);
    if (detailValues.length > 0 && message === 'Invalid request payload') {
      message = detailValues.join('. ');
    }
  } else if (status === 404) {
    message = 'Attendance record not found.';
  } else if (status >= 500) {
    message = 'Server error occurred while processing the request.';
  }

  return { message, fieldErrors };
}

/**
 * Fetch all attendance records (GET /api/attendance).
 */
export async function getAllAttendance() {
  const response = await apiClient.get('');
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Fetch a single attendance record by its ID (GET /api/attendance/{id}).
 */
export async function getAttendanceById(attendanceId) {
  const response = await apiClient.get(`/${attendanceId}`);
  return response.data;
}

/**
 * Create a new attendance record (POST /api/attendance).
 */
export async function createAttendance(payload) {
  const response = await apiClient.post('', payload);
  return response.data;
}

/**
 * Update an existing attendance record (PUT /api/attendance/{id}).
 */
export async function updateAttendance(attendanceId, payload) {
  const response = await apiClient.put(`/${attendanceId}`, payload);
  return response.data;
}

/**
 * Delete an attendance record by ID (DELETE /api/attendance/{id}).
 */
export async function deleteAttendance(attendanceId) {
  const response = await apiClient.delete(`/${attendanceId}`);
  return response.data;
}
