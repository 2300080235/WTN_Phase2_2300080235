import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Plus, Trash2, BookOpen, Users, Clock } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export default function EnrollmentPage() {
  const { user, studentProfile } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';

  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [roster, setRoster] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadStudentData = useCallback(async () => {
    setLoading(true);
    try {
      let profile = studentProfile;
      if (!profile && isStudent) {
        try { profile = await api.getMyStudentProfile(); } catch { profile = null; }
      }
      const [allCourses, myEnrollments] = await Promise.all([
        api.getCourses({ department: deptFilter }),
        profile ? api.getStudentEnrollments(profile.id) : Promise.resolve([]),
      ]);
      setCourses(allCourses);
      setEnrollments(myEnrollments);
      if (!isStudent && allCourses.length && !selectedCourseId) {
        setSelectedCourseId(String(allCourses[0].id));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isStudent, studentProfile, deptFilter, selectedCourseId, toast]);

  useEffect(() => { loadStudentData(); }, [loadStudentData]);

  useEffect(() => {
    if (!isStudent && selectedCourseId) {
      api.getCourseEnrollments(selectedCourseId).then(setRoster).catch(() => setRoster([]));
    }
  }, [isStudent, selectedCourseId]);

  const handleEnroll = async (course) => {
    if (!studentProfile) {
      toast.error('Please complete your student profile first.');
      return;
    }
    setBusyId(course.id);
    try {
      await api.enrollCourse({
        studentId: studentProfile.id,
        studentName: `${studentProfile.firstName} ${studentProfile.lastName}`,
        studentRollNumber: studentProfile.rollNumber,
        courseId: course.id,
        academicYear: '2026-27',
      });
      toast.success(`Enrolled in ${course.code} — ${course.title}`);
      loadStudentData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDrop = async (enrollment) => {
    if (!window.confirm(`Drop course ${enrollment.courseCode}?`)) return;
    setBusyId(enrollment.id);
    try {
      await api.dropEnrollment(enrollment.id);
      toast.info(`Dropped ${enrollment.courseCode}`);
      loadStudentData();
      if (!isStudent && selectedCourseId) {
        setRoster(await api.getCourseEnrollments(selectedCourseId));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <div className="loading-box"><div className="spinner" />Loading enrollments...</div>;
  }

  if (isStudent) {
    const enrolledMap = new Map(enrollments.map((e) => [e.courseId, e]));
    const totalCredits = enrollments.reduce((s, e) => s + (e.credits || 0), 0);

    return (
      <div className="stack" style={{ gap: 20 }}>
        <div className="page-header">
          <div>
            <h1>Course Registration</h1>
            <p>Browse available subjects, enroll in open courses, or manage your registered credits</p>
          </div>
          <div className="row">
            <span className="badge badge-primary" style={{ padding: '7px 14px', fontSize: 13 }}>
              <BookOpen size={14} /> {enrollments.length} Enrolled · {totalCredits} Credits
            </span>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>My Registered Courses</h3>
              <p>Academic Year 2026–27 active enrollments</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Course Title</th>
                  <th>Department</th>
                  <th className="num-col">Semester</th>
                  <th className="num-col">Credits</th>
                  <th className="num-col">Action</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.length ? enrollments.map((e) => (
                  <tr key={e.id}>
                    <td><span className="course-code-badge">{e.courseCode}</span></td>
                    <td style={{ fontWeight: 500 }}>{e.courseTitle}</td>
                    <td>{e.departmentCode}</td>
                    <td className="num-col mono">{e.semester}</td>
                    <td className="num-col mono">{e.credits}</td>
                    <td className="num-col">
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={busyId === e.id}
                        onClick={() => handleDrop(e)}
                      >
                        <Trash2 size={13} /> Drop
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 26 }}>
                      No courses registered yet. Choose from the catalog below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="row-between">
          <h3 style={{ fontSize: 17 }}>Available Course Catalog</h3>
          <select className="select" style={{ width: 'auto' }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="IT">IT</option>
            <option value="ME">ME</option>
          </select>
        </div>

        <div className="grid grid-3">
          {courses.map((c) => {
            const enrollment = enrolledMap.get(c.id);
            const full = c.enrolledCount >= c.maxCapacity;
            return (
              <div key={c.id} className="course-card">
                <div className="row-between">
                  <span className="course-code-badge">{c.code}</span>
                  <span className="badge badge-neutral">{c.departmentCode} · Sem {c.semester} · {c.credits} Cr</span>
                </div>
                <div>
                  <h3 style={{ fontSize: 15.5 }}>{c.title}</h3>
                  <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>{c.description}</p>
                </div>
                <div className="course-meta">
                  <span><Users size={13} /> {c.facultyName || 'Faculty TBD'}</span>
                  {c.schedule && <span><Clock size={13} /> {c.schedule}</span>}
                </div>
                <div className="row-between" style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {c.maxCapacity - c.enrolledCount} seats left
                  </span>
                  {enrollment ? (
                    <span className="badge badge-success">
                      <CheckCircle2 size={13} /> Enrolled
                    </span>
                  ) : (
                    <button
                      id={`enroll-${c.code}`}
                      className="btn btn-primary btn-sm"
                      disabled={full || busyId === c.id}
                      onClick={() => handleEnroll(c)}
                    >
                      <Plus size={14} /> {full ? 'Full' : busyId === c.id ? 'Enrolling...' : 'Enroll'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Faculty / Admin Roster View
  const activeCourse = courses.find((c) => String(c.id) === String(selectedCourseId));

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Course Enrollments &amp; Rosters</h1>
          <p>Inspect enrolled students across courses and manage registrations</p>
        </div>
        <select
          className="select"
          style={{ width: 'auto', minWidth: 280 }}
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title} ({c.enrolledCount}/{c.maxCapacity})
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>{activeCourse ? `${activeCourse.code}: ${activeCourse.title}` : 'Select a course'}</h3>
            <p>{activeCourse ? `${activeCourse.facultyName} · ${roster.length} enrolled students` : ''}</p>
          </div>
          {activeCourse && (
            <span className="badge badge-primary mono">
              {activeCourse.enrolledCount} / {activeCourse.maxCapacity} Seats Filled
            </span>
          )}
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Roll Number</th>
                <th>Student Name</th>
                <th>Department</th>
                <th className="num-col">Semester</th>
                <th>Academic Year</th>
                <th>Status</th>
                <th className="num-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {roster.length ? roster.map((r) => (
                <tr key={r.id}>
                  <td><span className="course-code-badge">{r.studentRollNumber}</span></td>
                  <td style={{ fontWeight: 500 }}>{r.studentName}</td>
                  <td>{r.departmentCode}</td>
                  <td className="num-col mono">{r.semester}</td>
                  <td className="mono">{r.academicYear}</td>
                  <td><span className="badge badge-success">{r.status}</span></td>
                  <td className="num-col">
                    <button className="btn btn-danger btn-sm" onClick={() => handleDrop(r)}>
                      Remove
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="empty-state">No students currently enrolled in this course.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
