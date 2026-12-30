import React, { useEffect, useState } from 'react';
import { Printer, Download, GraduationCap, Award, TrendingUp, Users } from 'lucide-react';
import { api, downloadCsv } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { StatCard } from '../components/StatCard';
import { BarChart, SgpaTrendChart } from '../components/Charts';

export default function ReportsPage() {
  const { user, studentProfile } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';

  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [report, setReport] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      try {
        if (isStudent) {
          let p = studentProfile;
          if (!p) {
            try { p = await api.getMyStudentProfile(); } catch { p = null; }
          }
          if (p && active) {
            const rep = await api.getStudentReport(p.id);
            setReport(rep);
          }
        } else {
          const [sList, ov] = await Promise.all([
            api.getStudents().catch(() => []),
            api.getOverviewReport().catch(() => null),
          ]);
          if (active) {
            setStudents(sList);
            setOverview(ov);
            if (sList.length) {
              setSelectedStudentId(String(sList[0].id));
              setReport(await api.getStudentReport(sList[0].id).catch(() => null));
            }
          }
        }
      } catch (err) {
        toast.error(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => { active = false; };
  }, [isStudent, studentProfile, toast]);

  const handleSelectStudent = async (id) => {
    setSelectedStudentId(id);
    if (!id) return;
    try {
      setReport(await api.getStudentReport(id));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const exportTranscriptCsv = () => {
    if (!report?.semesters?.length) return;
    const rows = [];
    report.semesters.forEach((sem) => {
      sem.results.forEach((r) => {
        rows.push([
          report.studentRollNumber, report.studentName, sem.semester,
          r.courseCode, r.courseTitle, r.credits, r.internalMarks,
          r.externalMarks, r.totalMarks, r.grade, r.gradePoints, r.resultStatus,
        ]);
      });
    });
    downloadCsv(
      `transcript_${report.studentRollNumber || report.studentId}.csv`,
      ['Roll Number', 'Student Name', 'Semester', 'Course Code', 'Course Title', 'Credits', 'Internal', 'External', 'Total', 'Grade', 'Grade Points', 'Status'],
      rows
    );
    toast.success('Transcript CSV downloaded.');
  };

  if (loading) {
    return <div className="loading-box"><div className="spinner" />Generating performance reports...</div>;
  }

  const gradeChart = overview
    ? Object.entries(overview.gradeDistribution || {}).map(([label, value]) => ({
        label,
        value,
        color: label === 'F' ? '#b91c1c' : label === 'O' || label === 'A+' ? '#0f766e' : '#1b365d',
      }))
    : [];

  const deptChart = overview
    ? Object.entries(overview.departmentAverages || {}).map(([label, value]) => ({
        label,
        value: Number(value.toFixed(1)),
        color: '#0369a1',
      }))
    : [];

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header no-print">
        <div>
          <h1>Academic Performance Reports</h1>
          <p>Official semester transcripts, SGPA/CGPA analytics, and exportable records</p>
        </div>
        <div className="header-actions">
          {!isStudent && (
            <select
              className="select"
              style={{ width: 'auto', minWidth: 230 }}
              value={selectedStudentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.rollNumber} — {s.firstName} {s.lastName}</option>
              ))}
            </select>
          )}
          <button className="btn btn-secondary" onClick={exportTranscriptCsv} disabled={!report?.semesters?.length}>
            <Download size={15} /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Transcript
          </button>
        </div>
      </div>

      {!isStudent && overview && (
        <div className="stack no-print" style={{ gap: 16 }}>
          <div className="grid grid-4">
            <StatCard label="Results Published" value={overview.totalResultsPublished} icon={Award} tone="primary" />
            <StatCard label="Pass Rate" value={`${overview.passRate.toFixed(1)}%`} icon={TrendingUp} tone="teal" />
            <StatCard label="Average Score" value={`${overview.averageMarks.toFixed(1)}%`} icon={Award} tone="sky" />
            <StatCard label="Ranked Students" value={overview.topPerformers?.length || 0} icon={Users} tone="amber" />
          </div>
          <div className="grid grid-2">
            <div className="card">
              <div className="card-header"><h3>Overall Grade Distribution</h3></div>
              <div className="card-padded"><BarChart data={gradeChart} /></div>
            </div>
            <div className="card">
              <div className="card-header"><h3>Department Average Marks (%)</h3></div>
              <div className="card-padded"><BarChart data={deptChart} maxValue={100} unit="%" /></div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Official Student Transcript */}
      <div className="transcript-sheet">
        <div className="transcript-header">
          <div className="row" style={{ gap: 14 }}>
            <div className="brand-mark" style={{ background: 'var(--primary)', color: '#fff', width: 44, height: 44 }}>
              <GraduationCap size={24} />
            </div>
            <div>
              <h2 className="serif-display" style={{ fontSize: 30, lineHeight: 1.05 }}>
                EduCore Institute of Technology
              </h2>
              <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                Official Academic Performance Transcript · Generated via ResultService
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Cumulative GPA
            </div>
            <div className="mono" style={{ fontSize: 30, fontWeight: 700, color: 'var(--primary)', lineHeight: 1.1 }}>
              {(report?.cgpa ?? 0).toFixed(2)}
            </div>
            <span className={`badge ${report?.failedSubjects > 0 ? 'badge-warning' : 'badge-success'}`}>
              {report?.standing || 'Pending'}
            </span>
          </div>
        </div>

        <div className="grid grid-4" style={{ marginBottom: 22, background: 'var(--bg-subtle)', padding: 14, borderRadius: 10 }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Student Name</div>
            <div style={{ fontWeight: 600 }}>{report?.studentName || user?.fullName}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Roll Number</div>
            <div className="mono" style={{ fontWeight: 600 }}>{report?.studentRollNumber || studentProfile?.rollNumber || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Department</div>
            <div style={{ fontWeight: 600 }}>{report?.departmentCode || studentProfile?.departmentCode || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Credits Earned</div>
            <div className="mono" style={{ fontWeight: 600 }}>
              {report?.earnedCredits ?? 0} / {report?.totalCredits ?? 0}
            </div>
          </div>
        </div>

        {report?.semesters?.length ? (
          <div className="stack" style={{ gap: 22 }}>
            <div className="card" style={{ boxShadow: 'none' }}>
              <div className="card-header" style={{ padding: '12px 16px' }}>
                <h3 style={{ fontSize: 14 }}>SGPA Progression Trend</h3>
              </div>
              <div style={{ padding: '10px 16px' }}>
                <SgpaTrendChart semesters={report.semesters} />
              </div>
            </div>

            {report.semesters.map((sem) => (
              <div key={sem.semester} className="card" style={{ boxShadow: 'none' }}>
                <div className="card-header" style={{ padding: '12px 16px', background: 'var(--bg-subtle)' }}>
                  <h3 style={{ fontSize: 14.5 }}>Semester {sem.semester}</h3>
                  <div className="row" style={{ gap: 12 }}>
                    <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      Avg: <strong>{sem.averagePercentage.toFixed(1)}%</strong>
                    </span>
                    <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      Credits: <strong>{sem.earnedCredits}/{sem.totalCredits}</strong>
                    </span>
                    <span className="badge badge-primary mono">SGPA {sem.sgpa.toFixed(2)}</span>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Course Title</th>
                        <th className="num-col">Credits</th>
                        <th className="num-col">Internal</th>
                        <th className="num-col">External</th>
                        <th className="num-col">Total</th>
                        <th className="num-col">Grade</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sem.results.map((r) => (
                        <tr key={r.id}>
                          <td className="mono" style={{ fontWeight: 600, color: 'var(--primary)' }}>{r.courseCode}</td>
                          <td>{r.courseTitle}</td>
                          <td className="num-col mono">{r.credits}</td>
                          <td className="num-col mono">{r.internalMarks.toFixed(1)}</td>
                          <td className="num-col mono">{r.externalMarks.toFixed(1)}</td>
                          <td className="num-col mono" style={{ fontWeight: 600 }}>{r.totalMarks.toFixed(1)}</td>
                          <td className="num-col mono" style={{ fontWeight: 700 }}>{r.grade}</td>
                          <td>
                            <span className={`badge ${r.resultStatus === 'PASS' ? 'badge-success' : 'badge-danger'}`}>
                              {r.resultStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h4>No examination results available yet</h4>
            <p>Once faculty publish marks, the full semester transcript will render here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
