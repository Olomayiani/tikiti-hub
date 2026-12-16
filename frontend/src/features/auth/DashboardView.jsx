import { useState, useEffect } from 'react';
import StatsCard from '@/components/shared/StatsCard';
import CreateEventForm from './CreateEventForm';
import EditEventForm from './EditEventForm';
import MyEventsList from './MyEventsList';
import PaymentTracker from './PaymentTracker';
import BuyerList from './BuyerList';
import PropTypes from 'prop-types';
import { confirmPaybillPayment, createEvent, deleteEvent, getEventBuyers, getOrganizerEvents, getOrganizerPayments, getTenantStats, normalizeEvent, updateEvent } from '@/services/api';

const toDashboardEvent = (event) => {
  const normalized = normalizeEvent(event);
  return {
    ...normalized,
    name: normalized.title,
    tickets: normalized.totalTickets,
    price: normalized.price,
    status: event.status,
    isPublished: event.isPublished,
  };
};

const eventPayload = (event) => ({
  title: event.name || event.title,
  description: event.description,
  category: String(event.category || '').toUpperCase(),
  date: event.dateISO || event.date,
  endDate: event.endDate || undefined,
  endTime: event.endTime || undefined,
  time: event.time,
  location: event.location,
  city: String(event.location || '').split(',')[0].trim(),
  country: 'Kenya',
  imageUrl: event.imageUrl || undefined,
  ticketPrice: Number(event.price),
  totalTickets: Number(event.totalTickets ?? event.tickets),
  ticketTypes: event.ticketTypes,
  status: 'PUBLISHED',
  isPublished: true,
});

export default function DashboardView({ onLogout, userName, token, currentTenant }) {
  const [myEvents, setMyEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [payments, setPayments] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingEvent, setEditingEvent] = useState(null);
  const [confirmingPaymentId, setConfirmingPaymentId] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(() => Boolean(localStorage.getItem('tikiti_event_draft')));

  useEffect(() => {
    if (!token) return;
    let active = true;
    Promise.all([getOrganizerEvents(token), getTenantStats(token), getOrganizerPayments(token)])
      .then(([eventsResponse, statsResponse, paymentsResponse]) => {
        if (!active) return;
        const events = Array.isArray(eventsResponse.data) ? eventsResponse.data.map(toDashboardEvent) : [];
        setMyEvents(events);
        setSelectedEventId((current) => current || events[0]?.id || '');
        setStats(statsResponse.data);
        setPayments((Array.isArray(paymentsResponse.data) ? paymentsResponse.data : []).map((payment) => ({
          id: payment.id,
          eventTitle: payment.event?.title || 'Event',
          quantity: payment.metadata?.quantity || 1,
          amount: Number(payment.amount || 0) / 100,
          method: String(payment.provider || '').toLowerCase(),
          transactionId: payment.transactionRef,
          accountReference: payment.provider === 'MPESA_PAYBILL' ? payment.transactionRef.slice(-12) : '',
          date: new Date(payment.createdAt).toLocaleDateString(),
          status: payment.status,
        })));
        setError('');
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!token || !selectedEventId) return undefined;
    let active = true;
    getEventBuyers(selectedEventId, token)
      .then((response) => {
        if (!active) return;
        const eventTitle = myEvents.find((event) => event.id === selectedEventId)?.name || 'Event';
        setBuyers((Array.isArray(response.data) ? response.data : []).map((buyer) => ({
          ...buyer,
          name: buyer.buyerName,
          email: buyer.buyerEmail,
          eventTitle,
          method: String(buyer.payment?.provider || '').toLowerCase(),
        })));
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [token, selectedEventId, myEvents]);

  const handleCreate = async (formData) => {
    try {
      const response = await createEvent(eventPayload(formData), token);
      setMyEvents((events) => [toDashboardEvent(response.data), ...events]);
      setStats((current) => current ? { ...current, totalEvents: current.totalEvents + 1 } : current);
      window.dispatchEvent(new Event('tikiti-events-changed'));
      setShowCreateForm(false);
      return true;
    } catch (error) {
      setError(error.message);
      return false;
    }
  };

  const handleEdit = async (updatedEvent) => {
    try {
      const response = await updateEvent(updatedEvent.id, eventPayload(updatedEvent), token);
      const savedEvent = toDashboardEvent(response.data);
      setMyEvents((events) => events.map((event) => event.id === updatedEvent.id ? savedEvent : event));
      try { localStorage.removeItem(`tikiti_event_draft:${updatedEvent.id}`); } catch { /* ignore storage errors */ }
      window.dispatchEvent(new Event('tikiti-events-changed'));
      setEditingEvent(null);
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDelete = async (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        await deleteEvent(eventId, token);
        setMyEvents((events) => events.filter((event) => event.id !== eventId));
        setStats((current) => current ? { ...current, totalEvents: Math.max(0, current.totalEvents - 1) } : current);
        window.dispatchEvent(new Event('tikiti-events-changed'));
      } catch (error) {
        setError(error.message);
      }
    }
  };

  const handleConfirmPaybill = async (paymentId) => {
    if (!window.confirm('Confirm that the Paybill deposit has been received before issuing tickets.')) return;
    setConfirmingPaymentId(paymentId);
    setError('');
    try {
      await confirmPaybillPayment(paymentId, token);
      setPayments((current) => current.map((payment) => (
        payment.id === paymentId ? { ...payment, status: 'COMPLETED' } : payment
      )));
    } catch (requestError) {
      setError(requestError.message || 'Unable to confirm this Paybill payment.');
    } finally {
      setConfirmingPaymentId('');
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <p className="terminal-label mb-2">DASHBOARD</p>
          <h1 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-space)]">
            Welcome back , <span className="gradient-text">{userName}</span> 
          </h1>
          <p className="text-white/60 mt-1 font-mono text-sm">Manage your events and track performance</p>
        </div>
        <button onClick={onLogout} className="px-4 py-2 rounded-lg glass hover:border-emerald-500/40 text-sm font-mono transition self-start">
          Logout
        </button>
      </div>

      {/* Tenant switcher */}
      {currentTenant && <p className="mb-6 text-sm text-white/50 font-mono">Organization: <span className="text-emerald-300">{currentTenant.name}</span></p>}

      {error && <p role="alert" className="mb-5 text-sm text-red-300 font-mono">{error}</p>}

      {loading ? <p className="py-8 text-center text-white/50 font-mono">Loading your organization data…</p> : <>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 mb-6">
        <StatsCard label="Total Events" value={String(stats?.totalEvents ?? myEvents.length)} />
        <StatsCard label="Tickets Sold" value={Number(stats?.totalTicketsSold || 0).toLocaleString()} />
        <StatsCard label="Revenue" value={`KES ${(Number(stats?.totalRevenue || 0) / 100).toLocaleString()}`} />
      </div>

      {/* Payment tracker */}
      <PaymentTracker payments={payments} onConfirmPaybill={handleConfirmPaybill} confirmingPaymentId={confirmingPaymentId} />
      <div className="mb-6">
        <label htmlFor="buyer-event" className="block text-xs font-mono mb-2 text-white/50">BUYERS FOR EVENT</label>
        <select id="buyer-event" value={selectedEventId} onChange={(event) => setSelectedEventId(event.target.value)} className="w-full sm:w-auto bg-white/5 border border-white/10 rounded-lg px-3 py-2 font-mono text-sm">
          {myEvents.length === 0 && <option value="">No events yet</option>}
          {myEvents.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
        </select>
      </div>
      {myEvents.length > 0 && selectedEventId && <div className="mb-6"><BuyerList buyers={buyers} /></div>}

      {/* Edit form (if editing) */}
      {editingEvent && (
        <EditEventForm
          key={editingEvent.id}
          event={editingEvent}
          onSave={handleEdit}
          onCancel={() => setEditingEvent(null)}
        />
      )}

      {/* Create form (if creating) */}
      {showCreateForm && (
        <div className="relative">
          <CreateEventForm onCreate={handleCreate} />
          <button
            onClick={() => setShowCreateForm(false)}
            className="absolute top-6 right-6 w-8 h-8 rounded-full glass hover:bg-white/10 flex items-center justify-center transition"
            aria-label="Close"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* My events */}
      <MyEventsList
        events={myEvents}
        onEdit={setEditingEvent}
        onDelete={handleDelete}
        onCreateNew={() => setShowCreateForm(true)}
      />
      </>}
    </div>
  );
}

DashboardView.propTypes = {
  onLogout: PropTypes.func.isRequired,
  userName: PropTypes.string.isRequired,
  token: PropTypes.string,
  currentTenant: PropTypes.object,
};
