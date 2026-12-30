import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Award,
  Users,
  UserCheck,
  AlertTriangle,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import { AttendanceRing, BarChart, SgpaTrendChart } from '../components/Charts';

export default function DashboardPage({ onNavigate }) {
  const { user, studentProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        if (user?.role === 'STUDENT') {
          let profile = studentProfile;
          if (!profile) {
            try { profile = await api.getMyStudentProfile(); } catch { profile = null; }
          }
          if (profile) {
            const [enrollments, attSummary, report] = await Promise.all([
              api.getStudentEnrollments(profile.id).catch(() => []),
              api.getStudentAttendanceSummary(profile.id).catch(() => null),
              api.getStudentReport(profile.id).catch(() => null),
            ]);
            if (active) setData({ profile, enrollments, attSummary, report });
          } else if (active) {
            setData({ profile: null, enrollments: [], attSummary: null, report: null });
          }
        } else {
          const [studentStats, facultyStats, courseStats, attStats, overview, lowAtt] = await Promise.all([
            api.getStudentStats().catch(() => ({ totalStudents: 0, byDepartment: {} })),
            api.getFacultyStats().catch(() => ({ totalFaculty: 0 })),
            api.getCourseStats().catch(() => ({ totalCourses: 0, totalDepartments: 0, totalEnrollments: 0 })),
            api.getAttendanceStats().catch(() => ({ averageAttendance: 0 })),
            api.getOverviewReport().catch(() => ({ passRate: 0, averageMarks: 0, gradeDistribution: {}, topPerformers: [] })),
            api.getLowAttendance(75).catch(() => []),
          ]);
          if (active) {
            setData({ studentStats, facultyStats, courseStats, attStats, overview, lowAtt });
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [user, studentProfile]);

  if (loading) {
    return (
      <div className="loading-box">
        <div className="spinner" />
        Loading dashboard overview...
      </div>
    );
  }

  if (user?.role === 'STUDENT') {
    const { enrollments = [], attSummary, report } = data;
    const totalCredits = enrollments.reduce((s, e) => s + (e.credits || 0), 0);
    const shortageCourses = attSummary?.courses?.filter((c) => c.belowThreshold) || [];

    return (
      <div className="stack" style={{ gap: 20 }}>
        <div className="page-header">
          <div>
            <h1>Welcome, {user.fullName}</h1>
            <p>
              {data.profile
                ? `${data.profile.rollNumber} · ${data.profile.departmentName} · Semester ${data.profile.semester}`
                : 'Your student academic overview'}
            </p>
          </div>
          <div className="header-actions">
            <button className="btn btn-secondary" onClick={() => onNavigate('reports')}>
              <Award size={15} /> View Transcript
            </button>
            <button className="btn btn-primary" onClick={() => onNavigate('enrollment')}>
              <BookOpen size={15} /> Register Courses
            </button>
          </div>
        </div>

        {shortageCourses.length > 0 && (
          <div className="alert alert-warning">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ flex: 1 }}>
              <strong>Attendance shortage notice:</strong> You are below the 75% threshold in{' '}
              {shortageCourses.map((c) => `${c.courseCode} (${c.percentage}%)`).join(', ')}.
              Please consult your course faculty to regularize your attendance.
            </div>
            <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('attendance')}>
              Inspect
            </button>
          </div>
        )}

        <div className="grid grid-4">
          <StatCard
            label="Enrolled Courses"
            value={enrollments.length}
            hint={`${totalCredits} credits registered`}
            icon={BookOpen}
            tone="primary"
          />
          <StatCard
            label="Overall Attendance"
            value={`${(attSummary?.overallPercentage ?? 0).toFixed(1)}%`}
            hint={`${attSummary?.attendedClasses ?? 0} / ${attSummary?.totalClasses ?? 0} classes attended`}
            icon={CalendarCheck}
            tone={(attSummary?.overallPercentage ?? 100) < 75 ? 'crimson' : 'teal'}
          />
          <StatCard
            label="Cumulative GPA"
            value={(report?.cgpa ?? 0).toFixed(2)}
            hint={report?.standing || 'Pending results'}
            icon={Award}
            tone="sky"
          />
          <StatCard
            label="Credits Earned"
            value={report?.earnedCredits ?? 0}
            hint={`${report?.passedSubjects ?? 0} subjects passed`}
            icon={Users}
            tone="amber"
          />
        </div>

        <div className="grid grid-main-side">
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Subject-wise Attendance</h3>
                <p>Minimum 75% required for semester examination eligibility</p>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('attendance')}>
                Details <ArrowRight size={14} />
              </button>
            </div>
            <div className="card-padded" style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
              <AttendanceRing percentage={attSummary?.overallPercentage ?? 0} />
              <div style={{ flex: 1, minWidth: 220 }} className="stack">
                {attSummary?.courses?.length ? (
                  attSummary.courses.map((c) => (
                    <div key={c.courseId}>
                      <div className="row-between" style={{ marginBottom: 5 }}>
                        <span style={{ fontSize: 13, fontWeight: 500 }}>
                          <span className="mono" style={{ color: 'var(--primary)', fontWeight: 600, marginRight: 6 }}>
                            {c.courseCode}
                          </span>
                          {c.courseTitle}
                        </span>
                        <span
                          className="mono"
                          style={{
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: c.belowThreshold ? 'var(--accent-crimson)' : 'var(--accent-teal)',
                          }}
                        >
                          {c.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${c.belowThreshold ? 'crimson' : c.percentage >= 85 ? 'teal' : ''}`}
                          style={{ width: `${Math.min(100, c.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p style={{ color: 'var(--ink-muted)', fontSize: 13 }}>No attendance sessions recorded yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3>SGPA Progression</h3>
                <p>Semester-by-semester grade point average</p>
              </div>
            </div>
            <div className="card-padded">
              <SgpaTrendChart semesters={report?.semesters || []} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Current Course Registrations</h3>
              <p>Active enrollments for Academic Year 2026–27</p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('enrollment')}>
              Manage Courses
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Title</th>
                  <th>Department</th>
                  <th className="num-col">Semester</th>
                  <th className="num-col">Credits</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.length ? (
                  enrollments.map((e) => (
                    <tr key={e.id}>
                      <td><span className="course-code-badge">{e.courseCode}</span></td>
                      <td style={{ fontWeight: 500 }}>{e.courseTitle}</td>
                      <td>{e.departmentCode}</td>
                      <td className="num-col mono">{e.semester}</td>
                      <td className="num-col mono">{e.credits}</td>
                      <td><span className="badge badge-success">Enrolled</span></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 28 }}>
                      You are not enrolled in any courses yet. Visit Course Registration to enroll.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Faculty & Admin Overview
  const { studentStats = {}, facultyStats = {}, courseStats = {}, attStats = {}, overview = {}, lowAtt = [] } = data;
  const gradeData = Object.entries(overview.gradeDistribution || {}).map(([label, value]) => ({
    label,
    value,
    color: label === 'F' ? '#b91c1c' : label === 'O' || label === 'A+' ? '#0f766e' : '#1b365d',
  }));
  const deptData = Object.entries(studentStats.byDepartment || {}).map(([label, value]) => ({
    label,
    value,
    color: '#1b365d',
  }));

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.fullName}</h1>
          <p>Institution-wide academic snapshot across all six microservices</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => onNavigate('attendance')}>
            <CalendarCheck size={15} /> Mark Attendance
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('results')}>
            <Award size={15} /> Enter Marks
          </button>
        </div>
      </div>

      <div className="grid grid-4">
        <StatCard
          label="Total Students"
          value={studentStats.totalStudents ?? 0}
          hint={`${studentStats.activeStudents ?? 0} active profiles`}
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="Faculty Members"
          value={facultyStats.totalFaculty ?? 0}
          hint={`Across ${courseStats.totalDepartments ?? 0} departments`}
          icon={UserCheck}
          tone="sky"
        />
        <StatCard
          label="Courses Offered"
          value={courseStats.totalCourses ?? 0}
          hint={`${courseStats.totalEnrollments ?? 0} total enrollments`}
          icon={Building2}
          tone="amber"
        />
        <StatCard
          label="Exam Pass Rate"
          value={`${(overview.passRate ?? 0).toFixed(1)}%`}
          hint={`Avg attendance ${(attStats.averageAttendance ?? 0).toFixed(1)}%`}
          icon={Award}
          tone="teal"
        />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Grade Distribution</h3>
              <p>Published examination results across all courses</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('reports')}>
              Full Reports <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-padded">
            <BarChart data={gradeData} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Students by Department</h3>
              <p>Enrollment distribution across academic wings</p>
            </div>
          </div>
          <div className="card-padded">
            <BarChart data={deptData} barColor="#0f766e" />
          </div>
        </div>
      </div>

      <div className="grid grid-main-side">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Top Performing Students</h3>
              <p>Ranked by cumulative GPA across published semesters</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No.</th>
                  <th>Dept</th>
                  <th className="num-col">Avg %</th>
                  <th className="num-col">CGPA</th>
                </tr>
              </thead>
              <tbody>
                {(overview.topPerformers || []).slice(0, 5).map((s) => (
                  <tr key={s.studentId}>
                    <td style={{ fontWeight: 500 }}>{s.studentName}</td>
                    <td className="mono">{s.studentRollNumber}</td>
                    <td><span className="badge badge-neutral">{s.departmentCode}</span></td>
                    <td className="num-col mono">{s.averagePercentage.toFixed(1)}%</td>
                    <td className="num-col mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {s.cgpa.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Attendance Alerts (&lt; 75%)</h3>
              <p>Students requiring attention before exams</p>
            </div>
          </div>
          <div className="card-padded stack" style={{ gap: 10 }}>
            {lowAtt.length ? (
              lowAtt.map((a, idx) => (
                <div
                  key={`${a.studentId}-${a.courseId}-${idx}`}
                  className="row-between"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    background: 'var(--accent-crimson-soft)',
                    border: '1px solid var(--accent-crimson-border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{a.studentName}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {a.courseCode} · {a.attendedClasses}/{a.totalClasses} classes
                    </div>
                  </div>
                  <span className="badge badge-danger mono">{a.percentage.toFixed(1)}%</span>
                </div>
              ))
            ) : (
              <div className="empty-state" style={{ padding: 24 }}>
                All students meet the 75% attendance requirement.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
