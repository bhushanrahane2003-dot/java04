# Employee Attendance Management System - Frontend

React JS + Vite + Tailwind CSS frontend integrated with the Spring Boot REST API (`http://localhost:8080/api/attendance`) and PostgreSQL database.

## Folder Structure

```
assignment4/frontend/
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── api/
    │   └── attendanceApi.js
    ├── components/
    │   ├── AttendanceFormView.jsx
    │   ├── AttendanceManagementView.jsx
    │   ├── ConfirmDeleteModal.jsx
    │   ├── DashboardView.jsx
    │   ├── Navbar.jsx
    │   ├── StatusBadge.jsx
    │   └── ToastAlert.jsx
    └── utils/
        ├── attendanceUtils.js
        └── attendanceUtils.test.js
```

## Running Locally

1. Ensure PostgreSQL and the Spring Boot backend (`CrudApplication` on port `8080`) are running.
2. Install dependencies and start the Vite dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173/` in your browser.

## Scripts

- `npm run dev` — Start Vite development server on port `5173`
- `npm run build` — Build production bundle into `dist/`
- `npm test` — Run unit tests for dashboard stats, validation, and time helpers
