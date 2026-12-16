import { useState, useMemo, useEffect } from 'react';
import { getPublicEvents, normalizeEvent } from '@/services/api';

export function useEvents() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [period, setPeriod] = useState('all');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    const syncNow = () => setNow(new Date());
    const loadEvents = async () => {
      setLoading(true);
      try {
        const response = await getPublicEvents({ limit: 100 });
        if (active) {
          setEvents(Array.isArray(response.data) ? response.data.map(normalizeEvent) : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load events.');
      } finally {
        if (active) setLoading(false);
      }
    };

    syncNow();
    loadEvents();
    const refreshEvents = () => {
      syncNow();
      loadEvents();
    };
    const refreshTimer = window.setInterval(refreshEvents, 30000);
    const nowTimer = window.setInterval(syncNow, 60000);
    window.addEventListener('focus', refreshEvents);
    window.addEventListener('tikiti-events-changed', refreshEvents);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.clearInterval(nowTimer);
      window.removeEventListener('focus', refreshEvents);
      window.removeEventListener('tikiti-events-changed', refreshEvents);
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysUntilNextMonday = (7 - now.getDay()) % 7 + 1;
    const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilNextMonday);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return events.filter((e) => {
      const matchQuery =
        !query ||
        String(e.title || '').toLowerCase().includes(query.toLowerCase()) ||
        String(e.city || '').toLowerCase().includes(query.toLowerCase()) ||
        String(e.category || '').toLowerCase().includes(query.toLowerCase());
      const matchCategory = category === 'all' || e.category === category;
      const eventDate = new Date(e.dateISO);
      const matchPeriod = period === 'all'
        || (period === 'week' && eventDate >= startOfToday && eventDate < endOfWeek)
        || (period === 'month' && eventDate >= startOfToday && eventDate < endOfMonth);
      return matchQuery && matchCategory && matchPeriod;
    });
  }, [events, query, category, period, now]);

  return {
    query,
    setQuery,
    category,
    setCategory,
    period,
    setPeriod,
    events,
    filteredEvents,
    loading,
    error,
  };
}
