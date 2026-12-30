import React, { useEffect, useState, useCallback } from 'react';
import { CalendarCheck, AlertTriangle, CheckCheck, Save } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { AttendanceRing } from '../components/Charts';

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

export default function AttendancePage() {
  const { user, studentProfile } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';

  // Student state
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [filterCourse, setFilterCourse] = useState('');

  // Faculty/Admin state
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [roster, setRoster] = useState([]);
  const [marks, setMarks] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadStudent = useCallback(async () => {
    setLoading(true);
    try {
      let profile = studentProfile;
      if (!profile) {
        try { profile = await api.getMyStudentProfile(); } catch { profile = null; }
      }
      if (profile) {
        const [sum, rec] = await Promise.all([
          api.getStudentAttendanceSummary(profile.id),
          api.getStudentAttendance(profile.id, filterCourse || undefined),
        ]);
        setSummary(sum);
        setHistory(rec);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [studentProfile, filterCourse, toast]);

  const loadFacultyInit = useCallback(async () => {
    setLoading(true);
    try {
      const [cList, low] = await Promise.all([
        api.getCourses(),
        api.getLowAttendance(75).catch(() => []),
      ]);
      setCourses(cList);
      setAlerts(low);
      if (cList.length && !selectedCourseId) {
        setSelectedCourseId(String(cList[0].id));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId, toast]);

  useEffect(() => {
    if (isStudent) loadStudent();
    else loadFacultyInit();
  }, [isStudent, loadStudent, loadFacultyInit]);

  // Load enrolled roster + existing session records for selected course/date
  useEffect(() => {
    if (isStudent || !selectedCourseId) return;
    let active = true;
    Promise.all([
      api.getCourseEnrollments(selectedCourseId).catch(() => []),
      api.getCourseAttendance(selectedCourseId, date).catch(() => []),
    ]).then(([enr, existing]) => {
      if (!active) return;
      setRoster(enr);
      const map = {};
      enr.forEach((s) => { map[s.studentId] = 'PRESENT'; });
      existing.forEach((r) => { map[r.studentId] = r.status; });
      setMarks(map);
    });
    return () => { active = false; };
  }, [isStudent, selectedCourseId, date]);

  const markAllPresent = () => {
    const next = {};
    roster.forEach((s) => { next[s.studentId] = 'PRESENT'; });
    setMarks(next);
  };

  const handleSubmitBulk = async () => {
    const course = courses.find((c) => String(c.id) === String(selectedCourseId));
    if (!course || !roster.length) return;
    setSaving(true);
    try {
      await api.markAttendanceBulk({
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        markedByFacultyId: user?.id,
        date,
        records: roster.map((s) => ({
          studentId: s.studentId,
          studentName: s.studentName,
          studentRollNumber: s.studentRollNumber,
          status: marks[s.studentId] || 'PRESENT',
          remarks: '',
        })),
      });
      toast.success(`Attendance saved for ${course.code} (${date})`);
      setAlerts(await api.getLowAttendance(75).catch(() => []));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-box"><div className="spinner" />Loading attendance records...</div>;
  }

  if (isStudent) {
    return (
      <div className="stack" style={{ gap: 20 }}>
        <div className="page-header">
          <div>
            <h1>My Attendance Summary</h1>
            <p>Track your subject-wise attendance percentage and exam eligibility (75% minimum)</p>
          </div>
        </div>

        <div className="grid grid-main-side">
          <div className="card card-padded" style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
            <AttendanceRing percentage={summary?.overallPercentage ?? 0} size={146} />
            <div style={{ flex: 1, minWidth: 230 }} className="stack">
              <div>
                <h3 style={{ fontSize: 17 }}>Overall Semester Attendance</h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: 13.5, marginTop: 4 }}>
                  You have attended <strong>{summary?.attendedClasses ?? 0}</strong> out of{' '}
                  <strong>{summary?.totalClasses ?? 0}</strong> conducted classes across{' '}
                  {summary?.courses?.length ?? 0} subjects.
                </p>
              </div>
              {summary?.hasShortage ? (
                <div className="alert alert-warning">
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                  One or more subjects are below the 75% eligibility requirement.
                </div>
              ) : (
                <div className="alert alert-success">
                  <CheckCheck size={16} style={{ flexShrink: 0 }} />
                  Great job! You satisfy the 75% attendance requirement in all subjects.
                </div>
              )}
            </div>
          </div>

          <div className="card card-padded stack" style={{ gap: 14 }}>
            <h3 style={{ fontSize: 15 }}>Attendance Breakdown by Subject</h3>
            {(summary?.courses || []).map((c) => (
              <div key={c.courseId} style={{ paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
                <div className="row-between" style={{ marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>
                    <span className="course-code-badge" style={{ marginRight: 6 }}>{c.courseCode}</span>
                    {c.courseTitle}
                  </span>
                  <span className={`badge ${c.belowThreshold ? 'badge-danger' : 'badge-success'} mono`}>
                    {c.percentage.toFixed(1)}%
                  </span>
                </div>
                <div className="progress-track" style={{ marginBottom: 4 }}>
                  <div
                    className={`progress-fill ${c.belowThreshold ? 'crimson' : c.percentage >= 85 ? 'teal' : ''}`}
                    style={{ width: `${Math.min(100, c.percentage)}%` }}
                  />
                </div>
                <div className="row" style={{ gap: 12, fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  <span>Present/Attended: {c.attendedClasses}/{c.totalClasses}</span>
                  <span>Absent: {c.absentClasses}</span>
                  {c.lateClasses > 0 && <span>Late: {c.lateClasses}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="toolbar">
            <h3 style={{ fontSize: 15 }}>Session-by-Session Log</h3>
            <select className="select" style={{ width: 'auto' }} value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)}>
              <option value="">All Courses</option>
              {(summary?.courses || []).map((c) => (
                <option key={c.courseId} value={c.courseId}>{c.courseCode} — {c.courseTitle}</option>
              ))}
            </select>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {history.length ? history.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.attendanceDate}</td>
                    <td>
                      <span className="course-code-badge" style={{ marginRight: 8 }}>{r.courseCode}</span>
                      {r.courseTitle}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          r.status === 'PRESENT' ? 'badge-success' :
                          r.status === 'ABSENT' ? 'badge-danger' :
                          r.status === 'LATE' ? 'badge-warning' : 'badge-info'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--ink-muted)', fontSize: 12.5 }}>{r.remarks || '—'}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="empty-state">No attendance entries found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Faculty / Admin Attendance Sheet
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>Mark Daily Attendance</h1>
          <p>Record bulk session attendance per course and monitor low-attendance alerts</p>
        </div>
      </div>

      <div className="grid grid-main-side">
        <div className="card">
          <div className="toolbar">
            <div className="row" style={{ flex: 1 }}>
              <select
                className="select"
                style={{ width: 'auto', minWidth: 250 }}
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
              >
                {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
              </select>
              <input type="date" className="input" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="row">
              <button className="btn btn-secondary btn-sm" onClick={markAllPresent}>
                <CheckCheck size={14} /> Mark All Present
              </button>
              <button className="btn btn-primary btn-sm" disabled={saving || !roster.length} onClick={handleSubmitBulk}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Session'}
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Student</th>
                  <th className="num-col">Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {roster.length ? roster.map((s) => (
                  <tr key={s.studentId}>
                    <td><span className="course-code-badge">{s.studentRollNumber}</span></td>
                    <td style={{ fontWeight: 500 }}>{s.studentName}</td>
                    <td className="num-col">
                      <div className="status-toggle" role="group" aria-label={`Status for ${s.studentName}`}>
                        {STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            className={marks[s.studentId] === st ? `active-${st}` : ''}
                            onClick={() => setMarks((m) => ({ ...m, [s.studentId]: st }))}
                          >
                            {st[0] + st.slice(1).toLowerCase()}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className="empty-state">
                      <CalendarCheck size={28} style={{ opacity: 0.4 }} />
                      <h4>No enrolled students</h4>
                      <p>Enroll students in this course to mark attendance.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Low-Attendance Alerts</h3>
              <p>Students below 75% threshold</p>
            </div>
            <span className="badge badge-danger mono">{alerts.length}</span>
          </div>
          <div className="card-padded stack" style={{ gap: 10 }}>
            {alerts.length ? alerts.map((a, i) => (
              <div
                key={`${a.studentId}-${a.courseId}-${i}`}
                className="row-between"
                style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--accent-crimson-soft)', border: '1px solid var(--accent-crimson-border)' }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{a.studentName}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {a.studentRollNumber} · {a.courseCode} ({a.attendedClasses}/{a.totalClasses})
                  </div>
                </div>
                <span className="badge badge-danger mono">{a.percentage.toFixed(1)}%</span>
              </div>
            )) : (
              <div className="empty-state" style={{ padding: 24 }}>All students meet the 75% attendance target.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
