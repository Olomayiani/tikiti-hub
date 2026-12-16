import PropTypes from 'prop-types';

export default function AdminStats({ stats }) {
  const cards = [
    { label: 'GLOBAL REVENUE', value: `KES ${(stats.totalRevenue / 100).toLocaleString()}`, color: 'text-emerald-400' },
    { label: 'TOTAL EVENTS', value: stats.totalEvents, color: 'text-blue-400' },
    { label: 'TICKETS SOLD', value: stats.totalTicketsSold.toLocaleString(), color: 'text-purple-400' },
    { label: 'ACTIVE TENANTS', value: stats.totalTenants, color: 'text-amber-400' },
    { label: 'ORGANIZERS', value: Number(stats.totalOrganizers || 0).toLocaleString(), color: 'text-cyan-400' },
    { label: 'TOTAL USERS', value: stats.totalUsers, color: 'text-pink-400' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4 mb-8">
      {cards.map((card, i) => (
        <div key={i} className="glass rounded-2xl p-4 md:p-5 border border-white/5 hover:border-emerald-500/20 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono text-white/50 tracking-wider">{card.label}</span>
            <span className="text-xl">{card.icon}</span>
          </div>
          <div className={`text-2xl md:text-3xl font-bold font-[family-name:var(--font-space)] ${card.color}`}>
            {card.value}
          </div>
        </div>
      ))}
      {Array.isArray(stats.payments) && (
        <section className="glass rounded-2xl p-4 md:p-5 border border-white/5 col-span-2 md:col-span-3 lg:col-span-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="terminal-label">PAYMENT ANALYTICS</p>
              <h2 className="text-lg font-bold font-[family-name:var(--font-space)]">Transactions by status</h2>
            </div>
            <span className="text-xs font-mono text-white/40">ALL TIME</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {stats.payments.map((payment) => (
              <div key={payment.status} className="rounded-xl bg-white/5 border border-white/10 p-3">
                <p className="text-xs font-mono text-white/50">{payment.status}</p>
                <p className="text-xl font-bold text-white">{Number(payment.count).toLocaleString()} <span className="text-xs font-normal text-white/40">transactions</span></p>
                <p className="text-xs font-mono text-emerald-400">KES {(Number(payment.amount || 0) / 100).toLocaleString()}</p>
              </div>
            ))}
            {stats.payments.length === 0 && <p className="text-sm text-white/50 font-mono">No payment activity yet.</p>}
          </div>
        </section>
      )}
    </div>
  );
}

AdminStats.propTypes = { stats: PropTypes.object.isRequired };
