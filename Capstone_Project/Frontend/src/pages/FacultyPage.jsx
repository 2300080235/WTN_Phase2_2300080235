import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Mail, Phone, MapPin, Award, Pencil, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Modal } from '../components/Modal';

const EMPTY_FAC = {
  employeeId: '', firstName: '', lastName: '', email: '', phone: '',
  designation: 'Assistant Professor', qualification: '', specialization: '',
  departmentCode: 'CSE', officeLocation: '', status: 'ACTIVE',
};

export default function FacultyPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'ADMIN';

  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FAC);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setFaculty(await api.getFaculty({ department: dept, q }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [dept, q, toast]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.updateFaculty(editing.id, form);
        toast.success('Faculty record updated.');
      } else {
        await api.createFaculty(form);
        toast.success('Faculty member added.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (f) => {
    if (!window.confirm(`Remove ${f.firstName} ${f.lastName}?`)) return;
    try {
      await api.deleteFaculty(f.id);
      toast.success('Faculty member removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Faculty Directory</h1>
          <p>View faculty specializations, qualifications, and office hours</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY_FAC); setModalOpen(true); }}>
            <Plus size={16} /> Add Faculty
          </button>
        )}
      </div>

      <div className="card">
        <div className="toolbar" style={{ borderBottom: 0 }}>
          <div className="search-bar">
            <Search size={15} />
            <input className="input" placeholder="Search name, ID, specialization..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="select" style={{ width: 'auto' }} value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">All Departments</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="IT">IT</option>
            <option value="ME">ME</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-box"><div className="spinner" />Loading faculty directory...</div>
      ) : (
        <div className="grid grid-3">
          {faculty.map((f) => {
            const initials = `${f.firstName?.[0] || ''}${f.lastName?.[0] || ''}`.toUpperCase();
            return (
              <div key={f.id} className="card card-padded stack" style={{ gap: 12 }}>
                <div className="row-between" style={{ alignItems: 'flex-start' }}>
                  <div className="row" style={{ gap: 12 }}>
                    <div className="avatar avatar-light" style={{ width: 44, height: 44, fontSize: 15 }}>{initials}</div>
                    <div>
                      <h3 style={{ fontSize: 15.5 }}>{f.firstName} {f.lastName}</h3>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{f.designation}</div>
                    </div>
                  </div>
                  <span className="course-code-badge">{f.departmentCode}</span>
                </div>

                <div className="stack" style={{ gap: 6, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                  {f.qualification && (
                    <div className="row" style={{ gap: 7 }}><Award size={14} color="var(--primary)" /> {f.qualification}</div>
                  )}
                  <div className="row" style={{ gap: 7 }}><Mail size={14} color="var(--primary)" /> {f.email}</div>
                  {f.phone && <div className="row" style={{ gap: 7 }}><Phone size={14} color="var(--primary)" /> {f.phone}</div>}
                  {f.officeLocation && <div className="row" style={{ gap: 7 }}><MapPin size={14} color="var(--primary)" /> {f.officeLocation}</div>}
                </div>

                {f.specialization && (
                  <div style={{ background: 'var(--bg-subtle)', borderRadius: 8, padding: '8px 10px', fontSize: 12, color: 'var(--ink-secondary)' }}>
                    <strong>Specialization:</strong> {f.specialization}
                  </div>
                )}

                <div className="row-between" style={{ marginTop: 'auto', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{f.employeeId}</span>
                  {isAdmin ? (
                    <div className="row" style={{ gap: 4 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(f); setForm({ ...EMPTY_FAC, ...f }); setModalOpen(true); }}>
                        <Pencil size={13} />
                      </button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-crimson)' }} onClick={() => handleDelete(f)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ) : (
                    <span className={`badge ${f.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>{f.status}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Faculty Profile' : 'Add Faculty Member'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" form="fac-form" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Faculty'}
            </button>
          </>
        }
      >
        <form id="fac-form" onSubmit={handleSave} className="form-grid">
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
            <label>Employee ID (optional)</label>
            <input className="input mono" value={form.employeeId || ''} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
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
            <label>Designation</label>
            <input className="input" required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          </div>
          <div className="field">
            <label>Qualification</label>
            <input className="input" placeholder="Ph.D. (IIT Bombay)" value={form.qualification || ''} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
          </div>
          <div className="field">
            <label>Phone</label>
            <input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Specialization</label>
            <input className="input" value={form.specialization || ''} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <div className="field form-full">
            <label>Office Location</label>
            <input className="input" placeholder="Block A · Room 304" value={form.officeLocation || ''} onChange={(e) => setForm({ ...form, officeLocation: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
