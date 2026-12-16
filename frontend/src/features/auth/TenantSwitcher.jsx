import PropTypes from 'prop-types';

export default function TenantSwitcher({ tenants, currentTenant, onSwitch }) {
  return (
    <div className="glass rounded-xl p-3 mb-6">
      <div className="flex items-center gap-2 mb-2">
        <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
        <span className="text-xs font-mono text-white/50 tracking-wider">ACTIVE ORGANIZATION</span>
      </div>
      <select
        value={currentTenant?.id || ''}
        onChange={(e) => {
          const tenant = tenants.find(t => t.id === e.target.value);
          if (tenant) onSwitch(tenant);
        }}
        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 outline-none input-glow transition cursor-pointer font-mono text-sm"
      >
        {tenants.map((tenant) => (
          <option key={tenant.id} value={tenant.id} className="bg-[#050505]">
            {tenant.name}
          </option>
        ))}
      </select>
    </div>
  );
}

TenantSwitcher.propTypes = {
  tenants: PropTypes.array.isRequired,
  currentTenant: PropTypes.object,
  onSwitch: PropTypes.func.isRequired,
};
