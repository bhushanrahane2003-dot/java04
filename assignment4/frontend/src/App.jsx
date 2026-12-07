import React, { useCallback, useEffect, useState } from 'react';
import {
  createAttendance,
  deleteAttendance,
  extractApiError,
  getAllAttendance,
  getAttendanceById,
  updateAttendance,
} from './api/attendanceApi.js';
import AttendanceFormView from './components/AttendanceFormView.jsx';
import AttendanceManagementView from './components/AttendanceManagementView.jsx';
import ConfirmDeleteModal from './components/ConfirmDeleteModal.jsx';
import DashboardView from './components/DashboardView.jsx';
import Navbar from './components/Navbar.jsx';
import ToastAlert from './components/ToastAlert.jsx';

export default function App() {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [editingRecord, setEditingRecord] = useState(null);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const [recordToDelete, setRecordToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [alert, setAlert] = useState(null);

  const showAlert = useCallback((type, message) => {
    setAlert({ type, message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!alert || alert.type !== 'success') return undefined;
    const timer = setTimeout(() => {
      setAlert(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [alert]);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await getAllAttendance();
      setRecords(data);
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to fetch attendance records.');
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleStartCreate = () => {
    setEditingRecord(null);
    setServerFieldErrors({});
    setIsLoadingEdit(false);
    setActiveTab('form');
  };

  const handleStartEdit = async (attendanceId) => {
    setActiveTab('form');
    setIsLoadingEdit(true);
    setServerFieldErrors({});
    try {
      const freshRecord = await getAttendanceById(attendanceId);
      setEditingRecord(freshRecord);
    } catch (error) {
      const { message } = extractApiError(
        error,
        `Failed to load attendance record #${attendanceId}.`
      );
      showAlert('error', message);
      setActiveTab('attendance');
    } finally {
      setIsLoadingEdit(false);
    }
  };

  const handleSubmitForm = async (payload) => {
    setIsSubmitting(true);
    setServerFieldErrors({});
    try {
      if (editingRecord) {
        const updated = await updateAttendance(editingRecord.attendanceId, payload);
        await fetchRecords();
        setEditingRecord(null);
        setActiveTab('attendance');
        showAlert(
          'success',
          `Attendance record #${updated.attendanceId} for ${updated.employeeName} updated successfully.`
        );
      } else {
        const created = await createAttendance(payload);
        await fetchRecords();
        setActiveTab('attendance');
        showAlert(
          'success',
          `Attendance record #${created.attendanceId} for ${created.employeeName} added successfully.`
        );
      }
    } catch (error) {
      const { message, fieldErrors } = extractApiError(
        error,
        editingRecord
          ? 'Failed to update attendance record.'
          : 'Failed to create attendance record.'
      );
      setServerFieldErrors(fieldErrors);
      showAlert('error', message);
    } finally {
      setIsSubmitting(false);
    }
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
      showAlert(
        'success',
        `Attendance record #${deletedId} (${deletedName}) deleted successfully.`
      );
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to delete attendance record.');
      showAlert('error', message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelForm = () => {
    setEditingRecord(null);
    setServerFieldErrors({});
    setActiveTab('attendance');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onStartCreate={handleStartCreate}
        onRefresh={fetchRecords}
        isLoading={isLoading}
        totalRecords={records.length}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <ToastAlert alert={alert} onClose={() => setAlert(null)} />

        {activeTab === 'dashboard' && (
          <DashboardView
            records={records}
            isLoading={isLoading}
            loadError={loadError}
            onRetry={fetchRecords}
            onNavigateAttendance={() => setActiveTab('attendance')}
            onStartCreate={handleStartCreate}
            onEditRecord={handleStartEdit}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceManagementView
            records={records}
            isLoading={isLoading}
            loadError={loadError}
            onRetry={fetchRecords}
            onStartCreate={handleStartCreate}
            onEditRecord={handleStartEdit}
            onRequestDelete={setRecordToDelete}
          />
        )}

        {activeTab === 'form' && (
          <AttendanceFormView
            editingRecord={editingRecord}
            isLoadingRecord={isLoadingEdit}
            isSubmitting={isSubmitting}
            serverFieldErrors={serverFieldErrors}
            onSubmit={handleSubmitForm}
            onCancel={handleCancelForm}
          />
        )}
      </main>

      <ConfirmDeleteModal
        record={recordToDelete}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setRecordToDelete(null)}
      />
    </div>
  );
}
