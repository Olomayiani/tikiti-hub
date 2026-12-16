import PropTypes from 'prop-types';

export default function StatsCard({ label, value, trend, icon }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="text-xs font-mono text-white/50 mb-1 tracking-wider">{label.toUpperCase()}</div>
      <div className="text-3xl font-bold font-[family-name:var(--font-space)] text-emerald-400">
        {value}
      </div>
      {trend && (
        <div className="text-xs font-mono text-emerald-400/80 mt-1">↑ {trend}</div>
      )}
      {icon && <div className="text-xs font-mono text-white/40 mt-1">{icon}</div>}
    </div>
  );
}

StatsCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  trend: PropTypes.string,
  icon: PropTypes.string,
};
