import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Mail, Phone, MapPin, Shield, Save } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Modal } from '../components/Modal';

const EMPTY_STUDENT = {
  rollNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: 'Male',
  address: '',
  guardianName: '',
  guardianPhone: '',
  departmentCode: 'CSE',
  semester: 1,
  batchYear: '2026-2030',
  status: 'ACTIVE',
};

export default function StudentsPage() {
  const { user, studentProfile, refreshStudentProfile } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';
  const isAdmin = user?.role === 'ADMIN';

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [sem, setSem] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [saving, setSaving] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      if (isStudent) {
        const p = await api.getMyStudentProfile().catch(() => null);
        if (p) setForm({ ...EMPTY_STUDENT, ...p });
        await refreshStudentProfile();
      } else {
        const rows = await api.getStudents({ department: dept, semester: sem, q });
        setStudents(rows);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isStudent, dept, sem, q, toast, refreshStudentProfile]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_STUDENT);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({ ...EMPTY_STUDENT, ...s });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, semester: Number(form.semester) || 1 };
      if (isStudent && studentProfile?.id) {
        await api.updateStudent(studentProfile.id, payload);
        toast.success('Profile updated successfully.');
        await refreshStudentProfile();
      } else if (isStudent) {
        await api.createStudent({ ...payload, userId: user.id, email: user.email });
        toast.success('Student profile created.');
        await refreshStudentProfile();
      } else if (editing) {
        await api.updateStudent(editing.id, payload);
        toast.success('Student record updated.');
        setModalOpen(false);
      } else {
        await api.createStudent(payload);
        toast.success('New student added.');
        setModalOpen(false);
      }
      loadList();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Remove student profile for ${s.firstName} ${s.lastName}?`)) return;
    try {
      await api.deleteStudent(s.id);
      toast.success('Student removed.');
      loadList();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Student self-service Profile view
  if (isStudent) {
    const initials = `${form.firstName?.[0] || user?.fullName?.[0] || 'S'}${form.lastName?.[0] || ''}`.toUpperCase();
    return (
      <div className="stack" style={{ gap: 20 }}>
        <div className="page-header">
          <div>
            <h1>My Student Profile</h1>
            <p>View and update your personal contact and guardian information</p>
          </div>
        </div>

        <div className="grid grid-main-side">
          <div className="card card-padded">
            <form onSubmit={handleSave} className="stack" style={{ gap: 16 }}>
              <div className="form-grid">
                <div className="field">
                  <label>First Name</label>
                  <input className="input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                </div>
                <div className="field">
                  <label>Last Name</label>
                  <input className="input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="field">
                  <label>Date of Birth</label>
                  <input type="date" className="input" value={form.dateOfBirth || ''} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
                </div>
                <div className="field">
                  <label>Gender</label>
                  <select className="select" value={form.gender || 'Male'} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="field">
                  <label>University Email (read-only)</label>
                  <input className="input" value={form.email || user.email} disabled style={{ background: 'var(--bg-subtle)' }} />
                </div>
                <div className="field form-full">
                  <label>Residential Address</label>
                  <input className="input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="field">
                  <label>Guardian Name</label>
                  <input className="input" value={form.guardianName || ''} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
                </div>
                <div className="field">
                  <label>Guardian Phone</label>
                  <input className="input" value={form.guardianPhone || ''} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={15} /> {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>

          <div className="card card-padded stack" style={{ gap: 18 }}>
            <div className="row" style={{ gap: 14 }}>
              <div className="avatar avatar-light avatar-lg">{initials}</div>
              <div>
                <h3 style={{ fontSize: 18 }}>{form.firstName} {form.lastName}</h3>
                <div className="mono" style={{ fontSize: 12.5, color: 'var(--primary)', fontWeight: 600 }}>
                  {form.rollNumber || 'Pending ID'}
                </div>
                <span className="badge badge-success" style={{ marginTop: 6 }}>Active Student</span>
              </div>
            </div>
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }} className="stack">
              <div className="row" style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                <Shield size={15} color="var(--primary)" />
                <span><strong>Department:</strong> {form.departmentName || form.departmentCode}</span>
              </div>
              <div className="row" style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                <Mail size={15} color="var(--primary)" />
                <span>{form.email || user.email}</span>
              </div>
              {form.phone && (
                <div className="row" style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                  <Phone size={15} color="var(--primary)" />
                  <span>{form.phone}</span>
                </div>
              )}
              {form.address && (
                <div className="row" style={{ fontSize: 13, color: 'var(--ink-secondary)', alignItems: 'flex-start' }}>
                  <MapPin size={15} color="var(--primary)" style={{ marginTop: 2, flexShrink: 0 }} />
                  <span>{form.address}</span>
                </div>
              )}
            </div>
            <div style={{ background: 'var(--bg-subtle)', borderRadius: 10, padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Semester</div>
                <div className="mono" style={{ fontSize: 16, fontWeight: 700 }}>Sem {form.semester}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Batch</div>
                <div className="mono" style={{ fontSize: 15, fontWeight: 600 }}>{form.batchYear || '2024-2028'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Faculty / Admin Student Directory view
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Student Directory</h1>
          <p>Manage student profiles, academic cohorts, and contact records</p>
        </div>
        <button id="add-student-btn" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Student
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-bar">
            <Search size={15} />
            <input
              className="input"
              placeholder="Search name, roll number, email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="row">
            <select className="select" style={{ width: 'auto' }} value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">All Departments</option>
              <option value="CSE">CSE</option>
              <option value="ECE">ECE</option>
              <option value="IT">IT</option>
              <option value="ME">ME</option>
            </select>
            <select className="select" style={{ width: 'auto' }} value={sem} onChange={(e) => setSem(e.target.value)}>
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-box"><div className="spinner" />Loading student profiles...</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Department</th>
                  <th className="num-col">Semester</th>
                  <th>Batch</th>
                  <th>Status</th>
                  <th className="num-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.length ? (
                  students.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="row" style={{ gap: 10 }}>
                          <div className="avatar avatar-light">
                            {`${s.firstName?.[0] || ''}${s.lastName?.[0] || ''}`.toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{s.firstName} {s.lastName}</div>
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{s.email}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className="course-code-badge">{s.rollNumber}</span></td>
                      <td>{s.departmentCode}</td>
                      <td className="num-col mono">{s.semester}</td>
                      <td className="mono">{s.batchYear}</td>
                      <td>
                        <span className={`badge ${s.status === 'ACTIVE' ? 'badge-success' : 'badge-neutral'}`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="num-col">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} aria-label="Edit student">
                            <Pencil size={14} />
                          </button>
                          {isAdmin && (
                            <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(s)} aria-label="Delete student" style={{ color: 'var(--accent-crimson)' }}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="empty-state">No students match your filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Student Profile' : 'Add New Student'}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" form="student-form" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Update Student' : 'Create Student'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} className="form-grid">
          <div className="field">
            <label>First Name</label>
            <input className="input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div className="field">
            <label>Last Name</label>
            <input className="input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label>Roll Number (optional)</label>
            <input className="input mono" placeholder="Auto-generated if blank" value={form.rollNumber || ''} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} />
          </div>
          <div className="field">
            <label>Department</label>
            <select className="select" value={form.departmentCode} onChange={(e) => setForm({ ...form, departmentCode: e.target.value })}>
              <option value="CSE">CSE</option>
              <option value="ECE">ECE</option>
              <option value="IT">IT</option>
              <option value="ME">ME</option>
            </select>
          </div>
          <div className="field">
            <label>Semester</label>
            <select className="select" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Phone</label>
            <input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field">
            <label>Batch Year</label>
            <input className="input mono" value={form.batchYear || ''} onChange={(e) => setForm({ ...form, batchYear: e.target.value })} />
          </div>
          <div className="field">
            <label>Guardian Name</label>
            <input className="input" value={form.guardianName || ''} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
          </div>
          <div className="field">
            <label>Guardian Phone</label>
            <input className="input" value={form.guardianPhone || ''} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Address</label>
            <input className="input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
