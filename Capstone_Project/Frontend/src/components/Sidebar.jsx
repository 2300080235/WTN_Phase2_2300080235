import React from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserCheck,
  ClipboardList,
  CalendarCheck,
  FileSpreadsheet,
  BarChart3,
  Activity,
  GraduationCap,
  LogOut,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function getNavItems(role) {
  const isStudent = role === 'STUDENT';
  return [
    { section: 'Overview' },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { section: 'Academic Modules' },
    {
      id: 'students',
      label: isStudent ? 'My Profile' : 'Students',
      icon: isStudent ? UserCircle : Users,
    },
    { id: 'courses', label: 'Departments & Courses', icon: BookOpen },
    { id: 'faculty', label: 'Faculty Directory', icon: UserCheck },
    { id: 'enrollment', label: isStudent ? 'Course Registration' : 'Enrollments', icon: ClipboardList },
    { section: 'Tracking & Grading' },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'results', label: isStudent ? 'Exam Results' : 'Marks Entry', icon: FileSpreadsheet },
    { id: 'reports', label: 'Performance Reports', icon: BarChart3 },
    { section: 'Platform' },
    { id: 'system', label: 'Microservices Health', icon: Activity },
  ];
}

export function Sidebar({ activePage, onNavigate, open, onClose }) {
  const { user, logout } = useAuth();
  const items = getNavItems(user?.role);

  const initials = (user?.fullName || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <GraduationCap size={20} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-title">EduCore</div>
            <div className="brand-subtitle">Student Management Portal</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {items.map((item, idx) => {
            if (item.section) {
              return (
                <div key={`sec-${idx}`} className="nav-section-label">
                  {item.section}
                </div>
              );
            }
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{initials}</div>
            <div className="user-chip-info">
              <div className="user-chip-name">{user?.fullName}</div>
              <div className="user-chip-role">{user?.role}</div>
            </div>
          </div>
          <button id="logout-btn" className="btn btn-ghost-dark btn-sm" onClick={logout} style={{ width: '100%' }}>
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
