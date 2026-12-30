const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

function getToken() {
  return localStorage.getItem('sms_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const message = data?.message || data?.error || `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // AuthService
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),

  // StudentService
  getStudents: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
    return request(`/api/students${qs ? `?${qs}` : ''}`);
  },
  getStudentById: (id) => request(`/api/students/${id}`),
  getMyStudentProfile: () => request('/api/students/me'),
  createStudent: (payload) => request('/api/students', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudent: (id, payload) => request(`/api/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStudent: (id) => request(`/api/students/${id}`, { method: 'DELETE' }),
  getStudentStats: () => request('/api/students/stats'),

  // FacultyService
  getFaculty: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
    return request(`/api/faculty${qs ? `?${qs}` : ''}`);
  },
  createFaculty: (payload) => request('/api/faculty', { method: 'POST', body: JSON.stringify(payload) }),
  updateFaculty: (id, payload) => request(`/api/faculty/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteFaculty: (id) => request(`/api/faculty/${id}`, { method: 'DELETE' }),
  getFacultyStats: () => request('/api/faculty/stats'),

  // CourseService (Departments, Courses, Enrollments)
  getDepartments: () => request('/api/departments'),
  createDepartment: (payload) => request('/api/departments', { method: 'POST', body: JSON.stringify(payload) }),
  updateDepartment: (id, payload) => request(`/api/departments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteDepartment: (id) => request(`/api/departments/${id}`, { method: 'DELETE' }),

  getCourses: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
    return request(`/api/courses${qs ? `?${qs}` : ''}`);
  },
  createCourse: (payload) => request('/api/courses', { method: 'POST', body: JSON.stringify(payload) }),
  updateCourse: (id, payload) => request(`/api/courses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCourse: (id) => request(`/api/courses/${id}`, { method: 'DELETE' }),
  getCourseStats: () => request('/api/courses/stats'),

  getStudentEnrollments: (studentId) => request(`/api/enrollments/student/${studentId}`),
  getCourseEnrollments: (courseId) => request(`/api/enrollments/course/${courseId}`),
  enrollCourse: (payload) => request('/api/enrollments', { method: 'POST', body: JSON.stringify(payload) }),
  dropEnrollment: (id) => request(`/api/enrollments/${id}`, { method: 'DELETE' }),

  // AttendanceService
  getStudentAttendance: (studentId, courseId) =>
    request(`/api/attendance/student/${studentId}${courseId ? `?courseId=${courseId}` : ''}`),
  getStudentAttendanceSummary: (studentId) => request(`/api/attendance/student/${studentId}/summary`),
  getCourseAttendance: (courseId, date) =>
    request(`/api/attendance/course/${courseId}${date ? `?date=${date}` : ''}`),
  markAttendanceBulk: (payload) => request('/api/attendance/mark-bulk', { method: 'POST', body: JSON.stringify(payload) }),
  getLowAttendance: (threshold = 75) => request(`/api/attendance/low-attendance?threshold=${threshold}`),
  getAttendanceStats: () => request('/api/attendance/stats'),

  // ResultService & Reports
  getAllResults: () => request('/api/results'),
  getStudentResults: (studentId, semester) =>
    request(`/api/results/student/${studentId}${semester ? `?semester=${semester}` : ''}`),
  getCourseResults: (courseId, semester) =>
    request(`/api/results/course/${courseId}${semester ? `?semester=${semester}` : ''}`),
  saveResult: (payload) => request('/api/results', { method: 'POST', body: JSON.stringify(payload) }),
  saveResultsBulk: (payload) => request('/api/results/bulk', { method: 'POST', body: JSON.stringify(payload) }),
  deleteResult: (id) => request(`/api/results/${id}`, { method: 'DELETE' }),

  getStudentReport: (studentId) => request(`/api/reports/student/${studentId}`),
  getCourseReport: (courseId) => request(`/api/reports/course/${courseId}`),
  getOverviewReport: () => request('/api/reports/overview'),

  // Microservice Health Checks via API Gateway
  checkHealth: async (serviceKey) => {
    const start = performance.now();
    try {
      const res = await fetch(`${API_BASE}/health/${serviceKey}`);
      const latencyMs = Math.round(performance.now() - start);
      const body = await res.json().catch(() => ({}));
      return {
        status: res.ok && body.status === 'UP' ? 'UP' : 'DOWN',
        latencyMs,
      };
    } catch {
      return { status: 'DOWN', latencyMs: Math.round(performance.now() - start) };
    }
  },
};

export function downloadCsv(filename, headers, rows) {
  const esc = (val) => {
    const s = val == null ? '' : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
