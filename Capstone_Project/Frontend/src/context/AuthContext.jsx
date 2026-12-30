import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [studentProfile, setStudentProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStudentProfile = useCallback(async (currentUser) => {
    if (!currentUser || currentUser.role !== 'STUDENT') {
      setStudentProfile(null);
      return null;
    }
    try {
      const profile = await api.getMyStudentProfile();
      setStudentProfile(profile);
      return profile;
    } catch {
      setStudentProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('sms_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then(async (u) => {
        setUser(u);
        localStorage.setItem('sms_user', JSON.stringify(u));
        await loadStudentProfile(u);
      })
      .catch(() => {
        localStorage.removeItem('sms_token');
        localStorage.removeItem('sms_user');
        setUser(null);
        setStudentProfile(null);
      })
      .finally(() => setLoading(false));
  }, [loadStudentProfile]);

  const login = async (email, password) => {
    const resp = await api.login({ email, password });
    localStorage.setItem('sms_token', resp.token);
    localStorage.setItem('sms_user', JSON.stringify(resp.user));
    setUser(resp.user);
    await loadStudentProfile(resp.user);
    return resp.user;
  };

  const register = async (payload) => {
    const resp = await api.register(payload);
    localStorage.setItem('sms_token', resp.token);
    localStorage.setItem('sms_user', JSON.stringify(resp.user));
    setUser(resp.user);
    await loadStudentProfile(resp.user);
    return resp.user;
  };

  const logout = () => {
    localStorage.removeItem('sms_token');
    localStorage.removeItem('sms_user');
    setUser(null);
    setStudentProfile(null);
  };

  const refreshStudentProfile = async () => {
    return loadStudentProfile(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        setStudentProfile,
        refreshStudentProfile,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
