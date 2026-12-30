import React, { useState } from 'react';
import { GraduationCap, ShieldCheck, Users, BookOpen, CalendarCheck, Award, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export default function AuthPage() {
  const { login, register } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'STUDENT',
    departmentCode: 'CSE',
    semester: 1,
    phone: '',
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        toast.success(`Welcome back, ${u.fullName}`);
      } else {
        const u = await register({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          role: form.role,
          departmentCode: form.departmentCode,
          semester: Number(form.semester) || 1,
          phone: form.phone,
        });
        toast.success(`Account created! Welcome, ${u.fullName}`);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (email, password, label) => {
    setForm((f) => ({ ...f, email, password }));
    setError('');
    setSubmitting(true);
    try {
      const u = await login(email, password);
      toast.success(`Signed in as ${label} (${u.fullName})`);
    } catch (err) {
      setError(err.message || 'Could not reach AuthService API.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="row" style={{ gap: 12 }}>
          <div className="brand-mark">
            <GraduationCap size={20} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-title">EduCore</div>
            <div className="brand-subtitle" style={{ color: '#cbd5e1' }}>
              University Student Management System
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1 className="auth-hero-title">
            Academic operations, unified on one portal.
          </h1>
          <p className="auth-hero-lead">
            Manage student profiles, department curricula, course enrollment, daily attendance,
            internal &amp; external examination marks, and semester transcripts across six
            independent Spring Boot microservices.
          </p>

          <div className="auth-service-list">
            <div className="auth-service-chip"><ShieldCheck size={15} color="#7dd3fc" /> AuthService · JWT</div>
            <div className="auth-service-chip"><Users size={15} color="#7dd3fc" /> StudentService</div>
            <div className="auth-service-chip"><Users size={15} color="#7dd3fc" /> FacultyService</div>
            <div className="auth-service-chip"><BookOpen size={15} color="#7dd3fc" /> CourseService</div>
            <div className="auth-service-chip"><CalendarCheck size={15} color="#7dd3fc" /> AttendanceService</div>
            <div className="auth-service-chip"><Award size={15} color="#7dd3fc" /> ResultService</div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#94a3b8' }}>
          React + Vite · Spring Boot 3.3 · Spring Cloud Gateway · MySQL 8
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 22 }}>
            <div className="tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', marginBottom: 20 }}>
              <button
                id="tab-login"
                type="button"
                className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => { setMode('login'); setError(''); }}
              >
                Sign In
              </button>
              <button
                id="tab-register"
                type="button"
                className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => { setMode('register'); setError(''); }}
              >
                Register Account
              </button>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {mode === 'login' ? 'Welcome back' : 'Create your portal account'}
            </h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: 13.5, marginTop: 4 }}>
              {mode === 'login'
                ? 'Sign in with your university email to access your portal.'
                : 'Register as a student or faculty member to get started.'}
            </p>
          </div>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack" style={{ gap: 14 }}>
            {mode === 'register' && (
              <>
                <div className="field">
                  <label htmlFor="auth-fullname">Full Name</label>
                  <input
                    id="auth-fullname"
                    className="input"
                    required
                    placeholder="e.g. Aarav Kumar"
                    value={form.fullName}
                    onChange={(e) => set('fullName', e.target.value)}
                  />
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="auth-role">Account Role</label>
                    <select
                      id="auth-role"
                      className="select"
                      value={form.role}
                      onChange={(e) => set('role', e.target.value)}
                    >
                      <option value="STUDENT">Student</option>
                      <option value="FACULTY">Faculty</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="auth-dept">Department</label>
                    <select
                      id="auth-dept"
                      className="select"
                      value={form.departmentCode}
                      onChange={(e) => set('departmentCode', e.target.value)}
                    >
                      <option value="CSE">CSE</option>
                      <option value="ECE">ECE</option>
                      <option value="IT">IT</option>
                      <option value="ME">ME</option>
                    </select>
                  </div>
                </div>
                {form.role === 'STUDENT' && (
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="auth-semester">Current Semester</label>
                      <select
                        id="auth-semester"
                        className="select"
                        value={form.semester}
                        onChange={(e) => set('semester', e.target.value)}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                          <option key={s} value={s}>Semester {s}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="auth-phone">Phone Number</label>
                      <input
                        id="auth-phone"
                        className="input"
                        placeholder="+91 98765 00000"
                        value={form.phone}
                        onChange={(e) => set('phone', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="field">
              <label htmlFor="auth-email">University Email</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                required
                placeholder="name@sms.edu"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                required
                minLength={6}
                placeholder="Enter password"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
              />
            </div>

            <button
              id="auth-submit-btn"
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%', padding: '10.5px 16px', marginTop: 4 }}
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In to Portal' : 'Create Account'}
              <ArrowRight size={15} />
            </button>
          </form>

          {mode === 'login' && (
            <div className="demo-accounts">
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-secondary)', textAlign: 'center' }}>
                Quick demo sign-in
              </div>
              <div className="demo-grid">
                <button
                  id="demo-student-btn"
                  type="button"
                  className="demo-btn"
                  disabled={submitting}
                  onClick={() => quickLogin('aarav.kumar@sms.edu', 'Student@123', 'Student')}
                >
                  Student
                  <span>Aarav · CSE</span>
                </button>
                <button
                  id="demo-faculty-btn"
                  type="button"
                  className="demo-btn"
                  disabled={submitting}
                  onClick={() => quickLogin('dr.sharma@sms.edu', 'Faculty@123', 'Faculty')}
                >
                  Faculty
                  <span>Dr. Sharma</span>
                </button>
                <button
                  id="demo-admin-btn"
                  type="button"
                  className="demo-btn"
                  disabled={submitting}
                  onClick={() => quickLogin('admin@sms.edu', 'Admin@123', 'Admin')}
                >
                  Admin
                  <span>Dr. Verma</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
