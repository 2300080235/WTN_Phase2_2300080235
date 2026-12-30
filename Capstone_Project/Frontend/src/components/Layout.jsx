import React from 'react';
import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from './Sidebar';

const PAGE_LABELS = {
  dashboard: 'Dashboard Overview',
  students: 'Student Profile Management',
  courses: 'Departments & Course Catalog',
  faculty: 'Faculty Management',
  enrollment: 'Student Course Enrollment',
  attendance: 'Attendance Management',
  results: 'Examination Results & Marks',
  reports: 'Academic Performance Reports',
  system: 'Microservices Architecture Health',
};

export function Layout({ activePage, onNavigate, sidebarOpen, setSidebarOpen, children }) {
  const { user, studentProfile } = useAuth();
  const title = PAGE_LABELS[activePage] || 'EduCore';

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              aria-label="Toggle navigation menu"
              onClick={() => setSidebarOpen((o) => !o)}
            >
              <Menu size={18} />
            </button>
            <div>
              <div className="topbar-title">{title}</div>
              <div className="topbar-crumb">
                Academic Year 2026–27
                {studentProfile?.rollNumber ? ` · ${studentProfile.rollNumber} · Sem ${studentProfile.semester}` : ''}
              </div>
            </div>
          </div>
          <div className="topbar-right">
            <span
              className={`badge ${
                user?.role === 'ADMIN'
                  ? 'badge-primary'
                  : user?.role === 'FACULTY'
                  ? 'badge-info'
                  : 'badge-success'
              }`}
            >
              <span className="dot" />
              {user?.role}
            </span>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
