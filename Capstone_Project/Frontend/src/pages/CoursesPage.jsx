import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Building2, BookOpen, Clock, Users, Pencil, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Modal } from '../components/Modal';

const EMPTY_COURSE = {
  code: '', title: '', description: '', departmentCode: 'CSE', semester: 5,
  credits: 4, facultyId: '', facultyName: '', maxCapacity: 60, schedule: '',
};
const EMPTY_DEPT = {
  code: '', name: '', description: '', hodName: '', building: '', totalSeats: 120,
};

export default function CoursesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManage = user?.role === 'ADMIN' || user?.role === 'FACULTY';
  const isAdmin = user?.role === 'ADMIN';

  const [tab, setTab] = useState('courses');
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);

  const [deptModal, setDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState(EMPTY_DEPT);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, d, f] = await Promise.all([
        api.getCourses({ department: deptFilter, semester: semFilter, q }),
        api.getDepartments(),
        api.getFaculty().catch(() => []),
      ]);
      setCourses(c);
      setDepartments(d);
      setFaculty(f);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [deptFilter, semFilter, q, toast]);

  useEffect(() => { load(); }, [load]);

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fac = faculty.find((f) => String(f.id) === String(courseForm.facultyId));
      const payload = {
        ...courseForm,
        semester: Number(courseForm.semester),
        credits: Number(courseForm.credits),
        maxCapacity: Number(courseForm.maxCapacity),
        facultyId: fac ? fac.id : null,
        facultyName: fac ? `${fac.firstName} ${fac.lastName}` : courseForm.facultyName,
      };
      if (editingCourse) {
        await api.updateCourse(editingCourse.id, payload);
        toast.success('Course updated.');
      } else {
        await api.createCourse(payload);
        toast.success('Course created.');
      }
      setCourseModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (c) => {
    if (!window.confirm(`Delete course ${c.code} — ${c.title}?`)) return;
    try {
      await api.deleteCourse(c.id);
      toast.success('Course deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...deptForm, totalSeats: Number(deptForm.totalSeats) || 120 };
      if (editingDept) {
        await api.updateDepartment(editingDept.id, payload);
        toast.success('Department updated.');
      } else {
        await api.createDepartment(payload);
        toast.success('Department created.');
      }
      setDeptModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDept = async (d) => {
    if (!window.confirm(`Delete department ${d.code}?`)) return;
    try {
      await api.deleteDepartment(d.id);
      toast.success('Department removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Departments &amp; Courses</h1>
          <p>Browse academic departments, credit structures, and course schedules</p>
        </div>
        <div className="header-actions">
          <div className="tabs">
            <button className={`tab-btn ${tab === 'courses' ? 'active' : ''}`} onClick={() => setTab('courses')}>
              Courses ({courses.length})
            </button>
            <button className={`tab-btn ${tab === 'departments' ? 'active' : ''}`} onClick={() => setTab('departments')}>
              Departments ({departments.length})
            </button>
          </div>
          {tab === 'courses' && canManage && (
            <button className="btn btn-primary" onClick={() => { setEditingCourse(null); setCourseForm(EMPTY_COURSE); setCourseModal(true); }}>
              <Plus size={16} /> Add Course
            </button>
          )}
          {tab === 'departments' && isAdmin && (
            <button className="btn btn-primary" onClick={() => { setEditingDept(null); setDeptForm(EMPTY_DEPT); setDeptModal(true); }}>
              <Plus size={16} /> Add Department
            </button>
          )}
        </div>
      </div>

      {tab === 'courses' ? (
        <div className="stack">
          <div className="card">
            <div className="toolbar" style={{ borderBottom: 0 }}>
              <div className="search-bar">
                <Search size={15} />
                <input className="input" placeholder="Search course code or title..." value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="row">
                <select className="select" style={{ width: 'auto' }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                  <option value="">All Departments</option>
                  {departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
                <select className="select" style={{ width: 'auto' }} value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
                  <option value="">All Semesters</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-box"><div className="spinner" />Loading courses...</div>
          ) : (
            <div className="grid grid-3">
              {courses.map((c) => {
                const fillPct = c.maxCapacity ? Math.min(100, Math.round((c.enrolledCount / c.maxCapacity) * 100)) : 0;
                return (
                  <div key={c.id} className="course-card">
                    <div className="row-between">
                      <span className="course-code-badge">{c.code}</span>
                      <div className="row" style={{ gap: 4 }}>
                        <span className="badge badge-neutral">{c.departmentCode} · Sem {c.semester}</span>
                        <span className="badge badge-primary">{c.credits} Cr</span>
                      </div>
                    </div>
                    <div>
                      <h3 style={{ fontSize: 15.5, fontWeight: 600 }}>{c.title}</h3>
                      <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                        {c.description || 'Core departmental course.'}
                      </p>
                    </div>
                    <div className="course-meta">
                      <span><Users size={13} /> {c.facultyName || 'TBD'}</span>
                      {c.schedule && <span><Clock size={13} /> {c.schedule}</span>}
                    </div>
                    <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                      <div className="row-between" style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
                        <span>Seat capacity</span>
                        <span className="mono">{c.enrolledCount} / {c.maxCapacity}</span>
                      </div>
                      <div className="progress-track">
                        <div className={`progress-fill ${fillPct >= 90 ? 'amber' : 'teal'}`} style={{ width: `${fillPct}%` }} />
                      </div>
                    </div>
                    {canManage && (
                      <div className="row" style={{ justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => { setEditingCourse(c); setCourseForm({ ...EMPTY_COURSE, ...c }); setCourseModal(true); }}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        {isAdmin && (
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-crimson)' }} onClick={() => handleDeleteCourse(c)}>
                            <Trash2 size={13} /> Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-2">
          {departments.map((d) => (
            <div key={d.id} className="card card-padded stack" style={{ gap: 12 }}>
              <div className="row-between">
                <div className="row" style={{ gap: 12 }}>
                  <div className="stat-icon"><Building2 size={18} /></div>
                  <div>
                    <h3 style={{ fontSize: 16 }}>{d.name}</h3>
                    <span className="course-code-badge">{d.code}</span>
                  </div>
                </div>
                {isAdmin && (
                  <div className="row" style={{ gap: 4 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setEditingDept(d); setDeptForm({ ...EMPTY_DEPT, ...d }); setDeptModal(true); }}>
                      <Pencil size={14} />
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-crimson)' }} onClick={() => handleDeleteDept(d)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{d.description}</p>
              <div className="course-meta" style={{ borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                <span><strong>HOD:</strong> {d.hodName || 'TBD'}</span>
                <span><strong>Wing:</strong> {d.building || 'Main Campus'}</span>
                <span className="mono"><strong>Intake:</strong> {d.totalSeats} seats</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={courseModal}
        onClose={() => setCourseModal(false)}
        title={editingCourse ? 'Edit Course' : 'Add New Course'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setCourseModal(false)}>Cancel</button>
            <button className="btn btn-primary" form="course-form" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Course'}
            </button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSaveCourse} className="form-grid">
          <div className="field">
            <label>Course Code</label>
            <input className="input mono" required placeholder="CS505" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} />
          </div>
          <div className="field">
            <label>Department</label>
            <select className="select" value={courseForm.departmentCode} onChange={(e) => setCourseForm({ ...courseForm, departmentCode: e.target.value })}>
              {departments.map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
            </select>
          </div>
          <div className="field form-full">
            <label>Course Title</label>
            <input className="input" required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} />
          </div>
          <div className="field">
            <label>Semester</label>
            <select className="select" value={courseForm.semester} onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Credits</label>
            <input type="number" min="1" max="6" className="input" required value={courseForm.credits} onChange={(e) => setCourseForm({ ...courseForm, credits: e.target.value })} />
          </div>
          <div className="field">
            <label>Assigned Faculty</label>
            <select className="select" value={courseForm.facultyId || ''} onChange={(e) => setCourseForm({ ...courseForm, facultyId: e.target.value })}>
              <option value="">Select faculty...</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.firstName} {f.lastName} ({f.departmentCode})</option>)}
            </select>
          </div>
          <div className="field">
            <label>Max Capacity</label>
            <input type="number" min="5" max="200" className="input" required value={courseForm.maxCapacity} onChange={(e) => setCourseForm({ ...courseForm, maxCapacity: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Class Schedule</label>
            <input className="input" placeholder="Mon, Wed · 10:00 AM" value={courseForm.schedule || ''} onChange={(e) => setCourseForm({ ...courseForm, schedule: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Description</label>
            <textarea className="textarea" rows={2} value={courseForm.description || ''} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} />
          </div>
        </form>
      </Modal>

      <Modal
        open={deptModal}
        onClose={() => setDeptModal(false)}
        title={editingDept ? 'Edit Department' : 'Add Department'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeptModal(false)}>Cancel</button>
            <button className="btn btn-primary" form="dept-form" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Department'}
            </button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleSaveDept} className="form-grid">
          <div className="field">
            <label>Code</label>
            <input className="input mono" required placeholder="AI" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} />
          </div>
          <div className="field">
            <label>Total Seats</label>
            <input type="number" className="input" value={deptForm.totalSeats} onChange={(e) => setDeptForm({ ...deptForm, totalSeats: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Department Name</label>
            <input className="input" required value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
          </div>
          <div className="field">
            <label>Head of Department</label>
            <input className="input" value={deptForm.hodName || ''} onChange={(e) => setDeptForm({ ...deptForm, hodName: e.target.value })} />
          </div>
          <div className="field">
            <label>Building / Wing</label>
            <input className="input" value={deptForm.building || ''} onChange={(e) => setDeptForm({ ...deptForm, building: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Description</label>
            <textarea className="textarea" rows={2} value={deptForm.description || ''} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
