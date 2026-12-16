const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const pointsToLocalApi = configuredApiUrl && /^(https?:\/\/)?(localhost|127\.0\.0\.1)(:\d+)?\//i.test(configuredApiUrl);
const useLocalDevProxy = import.meta.env.DEV && (!configuredApiUrl || pointsToLocalApi);
const API_BASE_URL = (useLocalDevProxy ? '/api/v1' : configuredApiUrl || '/api/v1').replace(/\/$/, '');

async function request(path, options = {}) {
  const { token, ...fetchOptions } = options;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...fetchOptions.headers,
    },
    });
  } catch {
    if (import.meta.env.DEV) {
      throw new Error('Could not reach the local TikitiHub API. Start it with `cd server && npm run dev` and make sure PostgreSQL is running.');
    }
    throw new Error('Could not reach the TikitiHub API. Check VITE_API_URL in the frontend build environment.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (import.meta.env.DEV && response.status >= 500 && !payload.error?.message && !payload.message) {
      throw new Error('Could not reach the local TikitiHub API. Start it with `cd server && npm run dev` and make sure PostgreSQL is running.');
    }
    throw new Error(payload.error?.message || payload.message || 'Request failed');
  }
  return payload;
}

export const login = (credentials) => request('/auth/login', {
  method: 'POST',
  body: JSON.stringify(credentials),
});

export const requestPasswordReset = (payload) => request('/auth/password-reset/request', {
  method: 'POST', body: JSON.stringify(payload),
});

export const resetPassword = (payload) => request('/auth/password-reset/confirm', {
  method: 'POST', body: JSON.stringify(payload),
});

export const createTenant = (tenant) => request('/tenants', {
  method: 'POST',
  body: JSON.stringify(tenant),
});

export const register = (user) => request('/auth/register', {
  method: 'POST',
  body: JSON.stringify(user),
});

export const getPublicEvents = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/events/public${query ? `?${query}` : ''}`);
};

export const getOrganizerEvents = (token) => request('/events?limit=100', { token });

export const getTenantStats = (token) => request('/tenants/stats', { token });

export const getOrganizerPayments = (token) => request('/payments?limit=100', { token });

export const getEventBuyers = (eventId, token) => request(`/tickets/event/${eventId}`, { token });

export const getAdminStats = (token) => request('/admin/stats', { token });

export const getAdminTenants = (token, page = 1) => request(`/admin/tenants?page=${page}&limit=100`, { token });

export const updateUserPermissions = (userId, permissions, token) => request(`/admin/users/${userId}/permissions`, {
  method: 'PATCH',
  token,
  body: JSON.stringify({ permissions }),
});

export const initiateMpesaPayment = (payment) => request('/payments/mpesa', {
  method: 'POST',
  body: JSON.stringify(payment),
});

export const initiateBankPayment = (payment) => request('/payments/bank', {
  method: 'POST',
  body: JSON.stringify(payment),
});

export const initiatePaybillPayment = (payment) => request('/payments/paybill', {
  method: 'POST',
  body: JSON.stringify(payment),
});

export const initiateCardPayment = (payment) => request('/payments/card', {
  method: 'POST',
  body: JSON.stringify(payment),
});

export const getCardPaymentStatus = (transactionRef) => request(`/payments/card/status/${encodeURIComponent(transactionRef)}`);

export const confirmPaybillPayment = (paymentId, token) => request(`/payments/${paymentId}/confirm`, {
  method: 'POST',
  token,
});

export const createEvent = (event, token) => request('/events', {
  method: 'POST',
  token,
  body: JSON.stringify(event),
});

export const updateEvent = (id, event, token) => request(`/events/${id}`, {
  method: 'PUT',
  token,
  body: JSON.stringify(event),
});

export const deleteEvent = (id, token) => request(`/events/${id}`, {
  method: 'DELETE',
  token,
});

export function normalizeEvent(event) {
  const category = String(event.category || 'other').toLowerCase();
  const organizer = event.organizer;
  const organizerName = organizer
    ? `${organizer.firstName || ''} ${organizer.lastName || ''}`.trim()
    : '';

  return {
    ...event,
    title: event.title || event.name,
    date: event.date ? new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
    dateISO: event.date ? String(event.date).slice(0, 10) : '',
    endDateISO: event.endDate ? String(event.endDate).slice(0, 10) : '',
    endTime: event.endTime || '',
    city: event.city || event.location,
    category,
    price: Math.round(Number(event.ticketPrice || event.price || 0) / (event.ticketPrice ? 100 : 1)),
    ticketTypes: Array.isArray(event.ticketTypes) ? event.ticketTypes.map((ticket) => ({
      ...ticket,
      price: Math.round(Number(ticket.price || 0) / 100),
    })) : [],
    soldTickets: Number(event.soldTickets || event.sold || 0),
    totalTickets: Number(event.totalTickets || event.tickets || 0),
    organizerName,
    emoji: event.emoji || '',
    gradient: event.gradient || 'from-emerald-600 to-teal-500',
  };
}
