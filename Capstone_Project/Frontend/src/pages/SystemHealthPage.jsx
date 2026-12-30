import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Server, Database, CheckCircle2, XCircle, Shield } from 'lucide-react';
import { api } from '../services/api';

const SERVICES = [
  { key: 'auth', name: 'AuthService', port: 8081, db: 'sms_auth_db', desc: 'Registration, Login, BCrypt hashing, JWT issuance & validation' },
  { key: 'student', name: 'StudentService', port: 8082, db: 'sms_student_db', desc: 'Student profiles, search, academic cohorts & contact info' },
  { key: 'faculty', name: 'FacultyService', port: 8083, db: 'sms_faculty_db', desc: 'Faculty directory, designations, qualifications & departments' },
  { key: 'course', name: 'CourseService', port: 8084, db: 'sms_course_db', desc: 'Departments, course catalog, seat capacity & enrollments' },
  { key: 'attendance', name: 'AttendanceService', port: 8085, db: 'sms_attendance_db', desc: 'Bulk daily attendance, percentage calc & <75% alerts' },
  { key: 'result', name: 'ResultService', port: 8086, db: 'sms_result_db', desc: 'Internal/external marks, auto-grading, SGPA/CGPA reports' },
];

export default function SystemHealthPage() {
  const [statuses, setStatuses] = useState({});
  const [checking, setChecking] = useState(false);

  const runChecks = useCallback(async () => {
    setChecking(true);
    const results = await Promise.all(
      SERVICES.map(async (svc) => [svc.key, await api.checkHealth(svc.key)])
    );
    setStatuses(Object.fromEntries(results));
    setChecking(false);
  }, []);

  useEffect(() => { runChecks(); }, [runChecks]);

  const upCount = Object.values(statuses).filter((s) => s.status === 'UP').length;

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>Microservices Architecture Health</h1>
          <p>Live Spring Boot Actuator health probes routed through Spring Cloud API Gateway (:8080)</p>
        </div>
        <button className="btn btn-primary" disabled={checking} onClick={runChecks}>
          <RefreshCw size={15} className={checking ? 'spin-icon' : ''} />
          {checking ? 'Checking...' : 'Refresh Probes'}
        </button>
      </div>

      <div className="card card-padded row-between">
        <div className="row" style={{ gap: 12 }}>
          <div className="stat-icon sky"><Shield size={18} /></div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>API Gateway (Port 8080)</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Central routing &amp; CORS gateway for React client → 6 backend microservices
            </div>
          </div>
        </div>
        <span className={`badge ${upCount === SERVICES.length ? 'badge-success' : upCount > 0 ? 'badge-warning' : 'badge-neutral'} mono`}>
          {upCount} / {SERVICES.length} Services UP
        </span>
      </div>

      <div className="grid grid-3">
        {SERVICES.map((svc) => {
          const st = statuses[svc.key];
          const isUp = st?.status === 'UP';
          return (
            <div key={svc.key} className="card card-padded stack" style={{ gap: 12 }}>
              <div className="row-between">
                <div className="row" style={{ gap: 10 }}>
                  <div className={`stat-icon ${isUp ? 'teal' : 'crimson'}`}>
                    <Server size={17} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15 }}>{svc.name}</h3>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      Port :{svc.port}
                    </span>
                  </div>
                </div>
                {st ? (
                  <span className={`badge ${isUp ? 'badge-success' : 'badge-danger'}`}>
                    {isUp ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {st.status}
                  </span>
                ) : (
                  <span className="badge badge-neutral">Checking</span>
                )}
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                {svc.desc}
              </p>
              <div className="row-between" style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid #f1f5f9', fontSize: 12, color: 'var(--ink-muted)' }}>
                <span className="row" style={{ gap: 5 }}><Database size={13} /> <span className="mono">{svc.db}</span></span>
                {st && <span className="mono">{st.latencyMs} ms</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
