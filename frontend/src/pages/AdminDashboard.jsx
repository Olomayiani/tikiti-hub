import { useState, useEffect, useCallback } from 'react';
import AdminStats from '@/components/admin/AdminStats';
import OrganizerManager from '@/components/admin/OrganizerManager';
import AdminLoginPage from '@/pages/AdminLoginPage';
import { getAdminStats } from '@/services/api';
import { clearStoredSession, useSessionTimeout } from '@/hooks/useSessionTimeout';

export default function AdminDashboard() {
  const [token, setToken] = useState(() => localStorage.getItem('tikiti_token'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('tikiti_user') || 'null'));
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const timeoutLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    clearStoredSession();
  }, []);

  useSessionTimeout(Boolean(token), timeoutLogout);

  useEffect(() => {
    const refreshAuth = () => {
      setToken(localStorage.getItem('tikiti_token'));
      setUser(JSON.parse(localStorage.getItem('tikiti_user') || 'null'));
    };
    window.addEventListener('tikiti-auth-change', refreshAuth);
    return () => window.removeEventListener('tikiti-auth-change', refreshAuth);
  }, []);

  useEffect(() => {
    if (!token || user?.role !== 'SUPER_ADMIN') {
      return undefined;
    }
    let active = true;
    getAdminStats(token)
      .then((response) => { if (active) setStats(response.data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, user?.role]);

  if (!token || user?.role !== 'SUPER_ADMIN') {
    return <AdminLoginPage />;
  }

  return (
    <main className="pt-24 pb-20 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-8">
          <p className="terminal-label mb-2">SYSTEM OWNER DASHBOARD</p>
          <h1 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-space)]">
            Super Admin <span className="gradient-text">Overview</span> 
          </h1>
          <p className="text-white/60 mt-1 font-mono text-sm">
            Global system metrics, revenue tracking, and organizer management.
          </p>
          <button
            type="button"
            onClick={timeoutLogout}
            className="mt-4 px-4 py-2 rounded-lg glass hover:border-emerald-500/40 text-sm font-mono transition"
          >
            Logout
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : error ? (
          <p role="alert" className="text-center py-10 text-red-300 font-mono">{error}</p>
        ) : stats ? (
          <>
            {/* Global Stats */}
            <AdminStats stats={stats} />
            
            {/* Organizer & Permission Management */}
            <OrganizerManager token={token} />
          </>
        ) : null}
      </div>
    </main>
  );
}
