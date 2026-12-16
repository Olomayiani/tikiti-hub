import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

function formatRemaining(target) {
  const difference = new Date(target).getTime() - Date.now();
  if (!Number.isFinite(difference) || difference <= 0) return 'Happening now';
  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);
  const minutes = Math.floor((difference % 3600000) / 60000);
  return days > 0 ? `${days}d ${hours}h to go` : `${hours}h ${minutes}m to go`;
}

export default function EventCountdown({ date, time }) {
  const target = `${date || ''}T${time || '00:00'}`;
  const [label, setLabel] = useState(() => formatRemaining(target));
  useEffect(() => {
    const update = () => setLabel(formatRemaining(target));
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, [target]);
  return <span className="text-emerald-300">{label}</span>;
}

EventCountdown.propTypes = { date: PropTypes.string, time: PropTypes.string };
