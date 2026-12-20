import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  AlarmClockCheck,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  PlusCircle,
  UserCheck,
} from 'lucide-react';

const NAV_LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/attendance', label: 'Attendance', icon: ClipboardList },
  { to: '/attendance/new', label: 'Add Record', icon: PlusCircle },
  { to: '/employees', label: 'Employee History', icon: UserCheck },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/late-checkins', label: 'Late Check-ins', icon: AlarmClockCheck },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];

export default function Navbar() {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Advanced Attendance System
              </h1>
              <p className="text-xs text-slate-500">
                Spring Boot Analytics &amp; PostgreSQL Portal
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
