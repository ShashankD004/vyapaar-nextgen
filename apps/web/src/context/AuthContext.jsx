import React, { createContext, useContext, useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

const AuthContext = createContext({
  token: null,
  user: null,
  organizations: [],
  activeOrgId: null,
  orgsLoaded: true,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  googleLogin: async () => {},
  getGoogleConfig: async () => ({ enabled: false, clientId: null }),
  forgotPassword: async () => ({}),
  resetPassword: async () => ({}),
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
  const [orgsLoaded, setOrgsLoaded] = useState(() => !localStorage.getItem('vyapaar_token'));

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
      if (res.status === 401) {
        logout();
        return [];
      }
      if (!res.ok) return [];
      const json = await res.json();
      const list = json?.data?.organizations || json?.data || [];
      const orgs = Array.isArray(list) ? list : [];
      setOrganizations(orgs);
      localStorage.setItem('vyapaar_orgs', JSON.stringify(orgs));
      const currentOrgId = localStorage.getItem('vyapaar_org_id');
      const stillValid = orgs.some((o) => o.id === currentOrgId);
      if (!stillValid) {
        setActiveOrgId(orgs.length > 0 ? orgs[0].id : null);
      }
      return orgs;
    } catch {
      return [];
    } finally {
      setOrgsLoaded(true);
    }
  };

  useEffect(() => {
    if (token) {
      setOrgsLoaded(false);
      fetchOrganizations(token);
    } else {
      setOrgsLoaded(true);
    }
  }, [token]);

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

  const createShop = async (
    { orgName, businessPhone, gstin, businessAddress, businessEmail },
    overrideToken
  ) => {
    const activeToken = overrideToken || token || localStorage.getItem('vyapaar_token');
    if (!activeToken) throw new Error('Authentication required to create a shop');
    const slug =
      orgName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 24) +
      '-' +
      Date.now().toString().slice(-4);
    const payload = {
      name: orgName.trim(),
      organization_code: slug,
      legal_name: orgName.trim(),
      currency: 'INR',
      country: 'IN'
    };
    if (businessEmail?.trim()) payload.business_email = businessEmail.trim();
    if (businessPhone?.trim()) payload.business_phone = businessPhone.trim();
    if (gstin?.trim()) payload.gstin = gstin.trim().toUpperCase();
    if (businessAddress && Object.values(businessAddress).some((v) => String(v || '').trim())) {
      payload.business_address = businessAddress;
    }

    const orgRes = await fetch(`${API_BASE}/organizations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`
      },
      body: JSON.stringify(payload)
    });
    const orgJson = await orgRes.json();
    if (!orgRes.ok) {
      throw new Error(orgJson?.error?.message || orgJson?.message || 'Failed to provision shop');
    }
    await fetchOrganizations(activeToken);
    return orgJson?.data;
  };

  const register = async ({
    email,
    password,
    firstName,
    lastName,
    orgName,
    businessPhone,
    gstin,
    businessAddress
  }) => {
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
      await createShop(
        {
          orgName,
          businessEmail: email,
          businessPhone,
          gstin,
          businessAddress
        },
        accessToken
      );
    }
  };

  const getGoogleConfig = async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/google/config`);
      if (!res.ok) return { enabled: false, clientId: null };
      const json = await res.json();
      return json?.data || { enabled: false, clientId: null };
    } catch {
      return { enabled: false, clientId: null };
    }
  };

  const googleLogin = async (idToken) => {
    const res = await fetch(`${API_BASE}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || 'Google Sign-In failed');
    }
    const accessToken = json?.data?.accessToken || json?.accessToken;
    const userData = json?.data?.user || {};
    setToken(accessToken);
    setUser(userData);
    localStorage.setItem('vyapaar_token', accessToken);
    localStorage.setItem('vyapaar_user', JSON.stringify(userData));
    await fetchOrganizations(accessToken);
    return userData;
  };

  const forgotPassword = async (email) => {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || 'Unable to process password reset request');
    }
    return json?.data || { message: json?.message };
  };

  const resetPassword = async (resetToken, newPassword) => {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: resetToken, newPassword })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || 'Password reset failed');
    }
    return json?.data || { message: json?.message };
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
        orgsLoaded,
        isAuthenticated: Boolean(token),
        login,
        register,
        createShop,
        refreshOrganizations: () => fetchOrganizations(token),
        googleLogin,
        getGoogleConfig,
        forgotPassword,
        resetPassword,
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
