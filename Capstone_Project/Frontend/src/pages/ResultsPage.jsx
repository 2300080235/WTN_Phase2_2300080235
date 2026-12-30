import React, { useEffect, useState, useCallback } from 'react';
import { Save, Award, FileSpreadsheet } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

function computePreview(internal, external) {
  const iVal = Math.max(0, Math.min(40, Number(internal) || 0));
  const eVal = Math.max(0, Math.min(60, Number(external) || 0));
  const total = Math.round((iVal + eVal) * 10) / 10;
  if (total < 40 || eVal < 21) return { total, grade: 'F', points: 0, status: 'FAIL' };
  if (total >= 90) return { total, grade: 'O', points: 10, status: 'PASS' };
  if (total >= 80) return { total, grade: 'A+', points: 9, status: 'PASS' };
  if (total >= 70) return { total, grade: 'A', points: 8, status: 'PASS' };
  if (total >= 60) return { total, grade: 'B+', points: 7, status: 'PASS' };
  if (total >= 50) return { total, grade: 'B', points: 6, status: 'PASS' };
  return { total, grade: 'C', points: 5, status: 'PASS' };
}

export default function ResultsPage() {
  const { user, studentProfile } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';

  const [results, setResults] = useState([]);
  const [semFilter, setSemFilter] = useState('');
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadStudent = useCallback(async () => {
    setLoading(true);
    try {
      let profile = studentProfile;
      if (!profile) {
        try { profile = await api.getMyStudentProfile(); } catch { profile = null; }
      }
      if (profile) {
        setResults(await api.getStudentResults(profile.id, semFilter || undefined));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [studentProfile, semFilter, toast]);

  useEffect(() => {
    if (isStudent) {
      loadStudent();
    } else {
      setLoading(true);
      api.getCourses()
        .then((c) => {
          setCourses(c);
          if (c.length) setSelectedCourseId(String(c[0].id));
        })
        .catch((err) => toast.error(err.message))
        .finally(() => setLoading(false));
    }
  }, [isStudent, loadStudent, toast]);

  useEffect(() => {
    if (isStudent || !selectedCourseId) return;
    const course = courses.find((c) => String(c.id) === String(selectedCourseId));
    if (!course) return;
    let active = true;
    Promise.all([
      api.getCourseEnrollments(selectedCourseId).catch(() => []),
      api.getCourseResults(selectedCourseId).catch(() => []),
    ]).then(([enr, existing]) => {
      if (!active) return;
      const resMap = new Map(existing.map((r) => [r.studentId, r]));
      const merged = enr.map((s) => {
        const ex = resMap.get(s.studentId);
        return {
          studentId: s.studentId,
          studentName: s.studentName,
          studentRollNumber: s.studentRollNumber,
          departmentCode: s.departmentCode || course.departmentCode,
          courseId: course.id,
          courseCode: course.code,
          courseTitle: course.title,
          credits: course.credits,
          semester: course.semester,
          academicYear: s.academicYear || '2026-27',
          internalMarks: ex ? ex.internalMarks : 0,
          externalMarks: ex ? ex.externalMarks : 0,
          remarks: ex ? ex.remarks || '' : '',
        };
      });
      setRows(merged);
    });
    return () => { active = false; };
  }, [isStudent, selectedCourseId, courses]);

  const updateRow = (studentId, field, value) => {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, [field]: value } : r)));
  };

  const handleSaveAll = async () => {
    if (!rows.length) return;
    setSaving(true);
    try {
      const payload = rows.map((r) => ({
        ...r,
        internalMarks: Math.max(0, Math.min(40, Number(r.internalMarks) || 0)),
        externalMarks: Math.max(0, Math.min(60, Number(r.externalMarks) || 0)),
      }));
      await api.saveResultsBulk(payload);
      toast.success('Internal & external marks saved and grades computed!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-box"><div className="spinner" />Loading examination results...</div>;
  }

  if (isStudent) {
    const semesters = [...new Set(results.map((r) => r.semester))].sort((a, b) => a - b);
    return (
      <div className="stack" style={{ gap: 18 }}>
        <div className="page-header">
          <div>
            <h1>Semester Examination Results</h1>
            <p>View internal assessment (40), external exam (60), total marks, and grades</p>
          </div>
          <select className="select" style={{ width: 'auto' }} value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
            <option value="">All Semesters</option>
            {[...new Set([3, 4, 5, ...semesters])].sort().map((s) => (
              <option key={s} value={s}>Semester {s}</option>
            ))}
          </select>
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sem</th>
                  <th>Code</th>
                  <th>Course Title</th>
                  <th className="num-col">Credits</th>
                  <th className="num-col">Internal / 40</th>
                  <th className="num-col">External / 60</th>
                  <th className="num-col">Total / 100</th>
                  <th className="num-col">Grade</th>
                  <th className="num-col">Points</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {results.length ? results.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">Sem {r.semester}</td>
                    <td><span className="course-code-badge">{r.courseCode}</span></td>
                    <td style={{ fontWeight: 500 }}>{r.courseTitle}</td>
                    <td className="num-col mono">{r.credits}</td>
                    <td className="num-col mono">{r.internalMarks.toFixed(1)}</td>
                    <td className="num-col mono">{r.externalMarks.toFixed(1)}</td>
                    <td className="num-col mono" style={{ fontWeight: 700 }}>{r.totalMarks.toFixed(1)}</td>
                    <td className="num-col">
                      <span className={`badge ${r.grade === 'F' ? 'badge-danger' : 'badge-primary'} mono`}>
                        {r.grade}
                      </span>
                    </td>
                    <td className="num-col mono">{r.gradePoints}</td>
                    <td>
                      <span className={`badge ${r.resultStatus === 'PASS' ? 'badge-success' : 'badge-danger'}`}>
                        {r.resultStatus}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={10} className="empty-state">
                      <Award size={28} style={{ opacity: 0.4 }} />
                      <h4>No results published yet</h4>
                      <p>Examination marks will appear here once published by faculty.</p>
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

  // Faculty / Admin Marks Entry Spreadsheet
  const activeCourse = courses.find((c) => String(c.id) === String(selectedCourseId));

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Internal &amp; External Marks Entry</h1>
          <p>Enter internal (0–40) and external (0–60) scores — grades and pass/fail compute automatically</p>
        </div>
        <div className="header-actions">
          <select
            className="select"
            style={{ width: 'auto', minWidth: 260 }}
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.code} — {c.title} (Sem {c.semester})</option>
            ))}
          </select>
          <button className="btn btn-primary" disabled={saving || !rows.length} onClick={handleSaveAll}>
            <Save size={15} /> {saving ? 'Publishing...' : 'Save & Publish Marks'}
          </button>
        </div>
      </div>

      <div className="alert alert-info">
        <FileSpreadsheet size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Grading Scale (10-point):</strong> O (≥90, 10) · A+ (≥80, 9) · A (≥70, 8) · B+ (≥60, 7) · B (≥50, 6) · C (≥40, 5) · F (&lt;40 or External &lt;21, 0).
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>{activeCourse ? `${activeCourse.code}: ${activeCourse.title}` : 'Select a course'}</h3>
            <p>{rows.length} enrolled students · Semester {activeCourse?.semester}</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Roll No.</th>
                <th>Student Name</th>
                <th style={{ width: 130 }}>Internal (0–40)</th>
                <th style={{ width: 130 }}>External (0–60)</th>
                <th className="num-col">Total / 100</th>
                <th className="num-col">Grade</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((r) => {
                const p = computePreview(r.internalMarks, r.externalMarks);
                return (
                  <tr key={r.studentId}>
                    <td><span className="course-code-badge">{r.studentRollNumber}</span></td>
                    <td style={{ fontWeight: 500 }}>{r.studentName}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="40"
                        step="0.5"
                        className="input input-sm mono"
                        value={r.internalMarks}
                        onChange={(e) => updateRow(r.studentId, 'internalMarks', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="60"
                        step="0.5"
                        className="input input-sm mono"
                        value={r.externalMarks}
                        onChange={(e) => updateRow(r.studentId, 'externalMarks', e.target.value)}
                      />
                    </td>
                    <td className="num-col mono" style={{ fontWeight: 700 }}>{p.total.toFixed(1)}</td>
                    <td className="num-col">
                      <span className={`badge ${p.grade === 'F' ? 'badge-danger' : 'badge-primary'} mono`}>
                        {p.grade}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${p.status === 'PASS' ? 'badge-success' : 'badge-danger'}`}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={7} className="empty-state">No students enrolled in this course yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
