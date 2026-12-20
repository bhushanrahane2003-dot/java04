import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ToastAlert from './components/ToastAlert.jsx';
import AttendanceCalendarPage from './pages/AttendanceCalendarPage.jsx';
import AttendanceDetailsPage from './pages/AttendanceDetailsPage.jsx';
import AttendanceFormPage from './pages/AttendanceFormPage.jsx';
import AttendanceManagementPage from './pages/AttendanceManagementPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import EmployeeHistoryPage from './pages/EmployeeHistoryPage.jsx';
import LateCheckinPage from './pages/LateCheckinPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';

export default function App() {
  const [alert, setAlert] = useState(null);

  const showAlert = useCallback((type, message) => {
    setAlert({ type, message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!alert || alert.type !== 'success') return undefined;
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  }, [alert]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <ToastAlert alert={alert} onClose={() => setAlert(null)} />
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route
              path="/attendance"
              element={<AttendanceManagementPage onShowAlert={showAlert} />}
            />
            <Route
              path="/attendance/new"
              element={<AttendanceFormPage onShowAlert={showAlert} />}
            />
            <Route
              path="/attendance/:id/edit"
              element={<AttendanceFormPage onShowAlert={showAlert} />}
            />
            <Route
              path="/attendance/:id"
              element={<AttendanceDetailsPage onShowAlert={showAlert} />}
            />
            <Route path="/employees" element={<EmployeeHistoryPage />} />
            <Route path="/employees/:employeeId" element={<EmployeeHistoryPage />} />
            <Route path="/calendar" element={<AttendanceCalendarPage />} />
            <Route path="/reports" element={<ReportsPage onShowAlert={showAlert} />} />
            <Route path="/late-checkins" element={<LateCheckinPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
