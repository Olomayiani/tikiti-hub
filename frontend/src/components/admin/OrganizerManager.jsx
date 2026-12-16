import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { getAdminTenants, updateUserPermissions } from '@/services/api';

const AVAILABLE_PERMISSIONS = [
  { id: 'CREATE_EVENTS', label: 'Create Events' },
  { id: 'EDIT_EVENTS', label: 'Edit Events' },
  { id: 'VIEW_ANALYTICS', label: 'View Analytics' },
  { id: 'MANAGE_PAYMENTS', label: 'Manage Payments' },
  { id: 'PUBLISH_EVENTS', label: 'Publish Events' },
];

const parsePermissions = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return []; }
  }
  return [];
};

export default function OrganizerManager({ token }) {
  const [tenants, setTenants] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [savingUserId, setSavingUserId] = useState(null);
  const [error, setError] = useState('');

  const changePage = (nextPage) => {
    setLoading(true);
    setError('');
    setPage(nextPage);
  };

  useEffect(() => {
    let active = true;
    getAdminTenants(token, page)
      .then((response) => {
        if (!active) return;
        setTenants(Array.isArray(response.data) ? response.data : []);
        setPagination(response.pagination || { total: response.data?.length || 0, totalPages: 1 });
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, page]);

  const togglePermission = async (tenantId, user, permissionId) => {
    const permissions = parsePermissions(user.permissions);
    const nextPermissions = permissions.includes(permissionId)
      ? permissions.filter((permission) => permission !== permissionId)
      : [...permissions, permissionId];
    setSavingUserId(user.id);
    setError('');
    try {
      const response = await updateUserPermissions(user.id, nextPermissions, token);
      setTenants((current) => current.map((tenant) => tenant.id !== tenantId ? tenant : {
        ...tenant,
        users: tenant.users.map((tenantUser) => tenantUser.id === user.id
          ? { ...tenantUser, permissions: response.data.permissions }
          : tenantUser),
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingUserId(null);
    }
  };

  return (
    <section className="glass rounded-2xl p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="terminal-label">TENANTS & PERMISSIONS</p>
          <h2 className="text-xl md:text-2xl font-bold font-[family-name:var(--font-space)]">Organizations</h2>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-mono font-bold">{pagination.total} TENANTS</span>
      </div>

      {error && <p role="alert" className="text-sm text-red-300 font-mono mb-4">{error}</p>}
      {loading ? <p className="py-8 text-center text-white/50 font-mono">Loading tenant records…</p> : null}
      {!loading && tenants.length === 0 && !error ? <p className="py-8 text-center text-white/50 font-mono">No tenants have been created.</p> : null}

      <div className="space-y-3">
        {tenants.map((tenant) => (
          <article key={tenant.id} className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
            <button
              type="button"
              className="w-full flex items-center justify-between p-4 text-left hover:bg-white/10 transition"
              aria-expanded={expandedId === tenant.id}
              onClick={() => setExpandedId(expandedId === tenant.id ? null : tenant.id)}
            >
              <span className="flex items-center gap-4">
                <span className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm bg-emerald-500/20 text-emerald-400">{tenant.name?.charAt(0) || 'O'}</span>
                <span>
                  <span className="block font-semibold font-[family-name:var(--font-space)]">{tenant.name}</span>
                  <span className="block text-xs font-mono text-white/50">{tenant.contactEmail} · {tenant.slug || 'No slug'} · {tenant._count?.users ?? tenant.users?.length ?? 0} users · {tenant._count?.events ?? 0} events</span>
                  <span className="block text-[10px] font-mono text-white/40">Created {tenant.createdAt ? new Date(tenant.createdAt).toLocaleDateString() : '—'} · {tenant.isActive ? 'ACTIVE' : 'INACTIVE'}</span>
                </span>
              </span>
              <span className="text-xs font-mono text-white/50">{expandedId === tenant.id ? 'HIDE' : 'VIEW USERS'}</span>
            </button>

            {expandedId === tenant.id && (
              <div className="p-4 border-t border-white/10 space-y-4">
                {!tenant.users?.length ? <p className="text-sm text-white/50 font-mono">No user accounts in this organization.</p> : tenant.users.map((user) => {
                  const permissions = parsePermissions(user.permissions);
                  return (
                    <div key={user.id} className="rounded-lg border border-white/10 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div>
                          <p className="font-semibold">{`${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email}</p>
                          <p className="text-xs text-white/50 font-mono">{user.email} · {user.role} · {user.isActive ? 'ACTIVE' : 'INACTIVE'} · Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</p>
                        </div>
                        <span className="text-[10px] text-white/40 font-mono">USER PERMISSIONS</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {AVAILABLE_PERMISSIONS.map((permission) => {
                          const active = permissions.includes(permission.id);
                          return (
                            <button
                              key={permission.id}
                              type="button"
                              disabled={savingUserId === user.id}
                              aria-pressed={active}
                              onClick={() => togglePermission(tenant.id, user, permission.id)}
                              className={`p-2.5 rounded-lg text-xs font-mono border text-left transition disabled:opacity-50 ${active ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'}`}
                            >
                              {permission.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        ))}
      </div>
      {!loading && pagination.totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between gap-4 text-xs font-mono text-white/60">
          <span>Page {page} of {pagination.totalPages} · {pagination.total} organizations</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Previous</button>
            <button type="button" disabled={page >= pagination.totalPages} onClick={() => changePage(page + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </section>
  );
}

OrganizerManager.propTypes = { token: PropTypes.string.isRequired };
