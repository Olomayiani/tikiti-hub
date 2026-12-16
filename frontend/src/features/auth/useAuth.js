import { useState, useCallback } from 'react';
import { createTenant, login as loginRequest, register as registerRequest } from '@/services/api';
import { clearStoredSession, startSessionActivity, useSessionTimeout } from '@/hooks/useSessionTimeout';

export function useAuth() {
  const [token, setToken] = useState(() => localStorage.getItem('tikiti_token'));
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('tikiti_token')));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('tikiti_user') || 'null'));
  const [tenants, setTenants] = useState(() => {
    const storedUser = JSON.parse(localStorage.getItem('tikiti_user') || 'null');
    return storedUser?.tenant ? [storedUser.tenant] : [];
  });
  const [currentTenant, setCurrentTenant] = useState(() => {
    const storedUser = JSON.parse(localStorage.getItem('tikiti_user') || 'null');
    return storedUser?.tenant || null;
  });

  const login = useCallback(async (email, password, tenantName) => {
    const response = await loginRequest({ email, password, tenantName });
    const nextUser = { ...response.data.user, name: `${response.data.user.firstName} ${response.data.user.lastName}`.trim() };
    localStorage.setItem('tikiti_token', response.data.token);
    localStorage.setItem('tikiti_user', JSON.stringify(nextUser));
    startSessionActivity();
    setToken(response.data.token);
    setIsAuthenticated(true);
    setUser(nextUser);
    setTenants([nextUser.tenant]);
    setCurrentTenant(nextUser.tenant);
    window.dispatchEvent(new Event('tikiti-auth-change'));
  }, []);

  const createAccount = useCallback(async (fullName, email, orgName, password) => {
    const [firstName, ...lastNameParts] = fullName.trim().split(/\s+/);
    const lastName = lastNameParts.join(' ') || firstName;
    const tenantResponse = await createTenant({ name: orgName, contactEmail: email });
    const tenantId = tenantResponse.data.id;
    const response = await registerRequest({ tenantId, email, password, firstName, lastName });
    const nextUser = { ...response.data.user, name: `${response.data.user.firstName} ${response.data.user.lastName}`.trim() };
    localStorage.setItem('tikiti_token', response.data.token);
    localStorage.setItem('tikiti_user', JSON.stringify(nextUser));
    startSessionActivity();
    setToken(response.data.token); setIsAuthenticated(true); setUser(nextUser); setTenants([nextUser.tenant]); setCurrentTenant(nextUser.tenant);
    window.dispatchEvent(new Event('tikiti-auth-change'));
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    setToken(null);
    clearStoredSession();
    setTenants([]);
    setCurrentTenant(null);
    window.dispatchEvent(new Event('tikiti-auth-change'));
  }, []);

  const timeoutLogout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    setToken(null);
    setTenants([]);
    setCurrentTenant(null);
    clearStoredSession();
  }, []);

  useSessionTimeout(Boolean(token), timeoutLogout);

  const switchTenant = useCallback((tenant) => {
    setCurrentTenant(tenant);
  }, []);

  return {
    isAuthenticated,
    user,
    tenants,
    currentTenant,
    token,
    login,
    createAccount,
    logout,
    switchTenant,
  };
}
