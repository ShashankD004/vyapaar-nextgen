import React, { createContext, useContext, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

const AuthContext = createContext({
  token: null,
  user: null,
  organizations: [],
  activeOrgId: null,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  setActiveOrgId: () => {}
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('vyapaar_token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('vyapaar_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [organizations, setOrganizations] = useState(() => {
    try {
      const raw = localStorage.getItem('vyapaar_orgs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeOrgId, setActiveOrgIdState] = useState(() => localStorage.getItem('vyapaar_org_id'));

  const setActiveOrgId = (orgId) => {
    setActiveOrgIdState(orgId);
    if (orgId) {
      localStorage.setItem('vyapaar_org_id', orgId);
    } else {
      localStorage.removeItem('vyapaar_org_id');
    }
  };

  const fetchOrganizations = async (accessToken) => {
    try {
      const res = await fetch(`${API_BASE}/organizations`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json?.data?.organizations || json?.data || [];
      const orgs = Array.isArray(list) ? list : [];
      setOrganizations(orgs);
      localStorage.setItem('vyapaar_orgs', JSON.stringify(orgs));
      if (orgs.length > 0) {
        setActiveOrgId(orgs[0].id);
      }
      return orgs;
    } catch {
      return [];
    }
  };

  const login = async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || 'Invalid email or password');
    }
    const accessToken = json?.data?.accessToken || json?.accessToken;
    const userData = json?.data?.user || { email };
    setToken(accessToken);
    setUser(userData);
    localStorage.setItem('vyapaar_token', accessToken);
    localStorage.setItem('vyapaar_user', JSON.stringify(userData));
    await fetchOrganizations(accessToken);
    return userData;
  };

  const register = async ({ email, password, firstName, lastName, orgName }) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, firstName, lastName })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || 'Registration failed');
    }
    await login(email, password);
    if (orgName) {
      const accessToken = localStorage.getItem('vyapaar_token');
      const slug = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Date.now().toString().slice(-4);
      const orgRes = await fetch(`${API_BASE}/organizations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          name: orgName,
          organization_code: slug,
          legal_name: orgName,
          currency: 'INR'
        })
      });
      if (orgRes.ok) {
        await fetchOrganizations(accessToken);
      }
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setOrganizations([]);
    setActiveOrgIdState(null);
    localStorage.removeItem('vyapaar_token');
    localStorage.removeItem('vyapaar_user');
    localStorage.removeItem('vyapaar_orgs');
    localStorage.removeItem('vyapaar_org_id');
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        organizations,
        activeOrgId,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout,
        setActiveOrgId
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
