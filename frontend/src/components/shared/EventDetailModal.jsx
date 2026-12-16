import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { addToAppleCalendar, addToGoogleCalendar } from '@/utils/calendar';
import { Apple, Calendar, CalendarPlus, Image as ImageIcon, MapPin, Minus, Plus, Ticket, X } from 'lucide-react';

export default function EventDetailModal({ event, onClose }) {
  const navigate = useNavigate();
  const [showFullPoster, setShowFullPoster] = useState(false);

  const extractTicketTypes = () => {
    if (Array.isArray(event.ticketTypes) && event.ticketTypes.length > 0) return event.ticketTypes;
    return [{
      id: 'regular',
      name: 'Regular Ticket',
      description: 'General admission',
      price: Number(event.price || 0),
      tickets: Number(event.totalTickets || 0),
    }];
  };

  const ticketTypes = extractTicketTypes();
  const [ticketQuantities, setTicketQuantities] = useState(() => ({ regular: 0, vip: 0, vvip: 0 }));
  const formatDate = (dateString) => dateString ? new Date(dateString).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '';

  const selectedTickets = ticketTypes.reduce((sum, ticket) => sum + (ticketQuantities[ticket.id] || 0), 0);
  const ticketTotal = ticketTypes.reduce((sum, ticket) => sum + ticket.price * (ticketQuantities[ticket.id] || 0), 0);

  const changeTicketQuantity = (ticketId, change) => {
    setTicketQuantities((current) => ({
      ...current,
      [ticketId]: Math.max(0, Math.min(10, (current[ticketId] || 0) + change)),
    }));
  };

  // NAVIGATE to the buy tickets page, passing event and quantities in state
  const openBuyTickets = () => {
    onClose();
    navigate(`/buy-tickets/${event.id}`, { state: { event, ticketQuantities } });
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="modal-content glass rounded-2xl w-full max-w-5xl my-8 overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col lg:flex-row">
          <div className="lg:w-[42%] relative bg-neutral-900">
            <div className={`relative h-64 lg:h-full min-h-[420px] bg-gradient-to-br ${event.gradient || 'from-emerald-700 to-teal-950'}`}>
              {event.imageUrl || event.image ? (
                <img src={event.imageUrl || event.image} alt={event.title} className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 hover:scale-105" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Ticket className="w-40 h-40 opacity-70" aria-hidden="true" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <button type="button" onClick={onClose} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur hover:bg-black/60 flex items-center justify-center transition z-10" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-0 left-0 right-0 p-4 space-y-3">
                <button type="button" onClick={() => setShowFullPoster(true)} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 backdrop-blur hover:bg-white/20 text-sm font-mono transition">
                  <ImageIcon className="w-4 h-4" />View full poster
                </button>
              </div>
            </div>
          </div>
          
          <div className="lg:w-[58%] p-6 md:p-8 bg-[#0a0e1a]">
            <div className="mb-5">
              <h2 className="text-3xl md:text-4xl font-extrabold font-[family-name:var(--font-space)] text-white leading-tight mb-1">{event.title}</h2>
              <p className="text-white/60 font-mono text-sm flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{event.venue || event.city}</p>
            </div>
            <div className="flex flex-wrap gap-2 mb-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80"><Ticket className="w-3.5 h-3.5" />{event.category}</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80"><MapPin className="w-3.5 h-3.5" />{event.city}</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80"><Calendar className="w-3.5 h-3.5" />{formatDate(event.date)}</span>
            </div>
            <p className="text-white/70 leading-relaxed mb-6">{event.description}</p>
            
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs text-white/40 font-mono uppercase">From</div>
                <div className="text-2xl font-bold font-[family-name:var(--font-space)] text-emerald-400">KES {Number(event.price || 0).toLocaleString()}</div>
              </div>
              <div className="text-xs font-mono text-white/50">{ticketTypes.length} TICKET TYPE{ticketTypes.length > 1 ? 'S' : ''}</div>
            </div>

            <div className="space-y-3 mb-5">
              {ticketTypes.map((ticket) => (
                <div key={ticket.id} className="flex items-center justify-between gap-3 py-3 border-b border-white/5 last:border-0">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">{ticket.name}</div>
                    <div className="text-xs text-white/50">{ticket.description} · KES {ticket.price.toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => changeTicketQuantity(ticket.id, -1)} disabled={(ticketQuantities[ticket.id] || 0) <= 0} className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:border-white/30 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition" aria-label={`Decrease ${ticket.name}`}>
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-mono font-bold text-white text-sm">{ticketQuantities[ticket.id] || 0}</span>
                    <button type="button" onClick={() => changeTicketQuantity(ticket.id, 1)} disabled={(ticketQuantities[ticket.id] || 0) >= 10} className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:border-white/30 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition" aria-label={`Increase ${ticket.name}`}>
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mb-6 p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-xs font-mono text-white/50">{selectedTickets} ticket{selectedTickets !== 1 ? 's' : ''} selected</span>
              <span className="font-bold text-white">Total: KES {ticketTotal.toLocaleString()}</span>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              <button type="button" onClick={() => addToGoogleCalendar(event)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:border-emerald-500/40 text-xs font-mono transition">
                <CalendarPlus className="w-4 h-4 text-emerald-400" />Add to Google Calendar
              </button>
              <button type="button" onClick={() => addToAppleCalendar(event)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:border-emerald-500/40 text-xs font-mono transition">
                <Apple className="w-4 h-4" />Add to Apple Calendar
              </button>
            </div>

            <button type="button" onClick={openBuyTickets} className="w-full px-8 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-[family-name:var(--font-space)] font-bold transition-all shadow-lg shadow-amber-500/20">
              BUY TICKETS
            </button>
          </div>
        </div>
      </div>

      {showFullPoster && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={() => setShowFullPoster(false)}>
          <div className="relative max-w-2xl w-full">
            <button type="button" onClick={() => setShowFullPoster(false)} className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition" aria-label="Close poster">
              <X className="w-5 h-5" />
            </button>
            {event.imageUrl || event.image ? (
              <img src={event.imageUrl || event.image} alt={event.title} className="w-full h-auto max-h-[85vh] object-contain rounded-2xl shadow-2xl" />
            ) : (
              <div className={`aspect-[3/4] rounded-2xl bg-gradient-to-br ${event.gradient || 'from-emerald-700 to-teal-950'} flex items-center justify-center opacity-80`}>
                <Ticket className="w-48 h-48" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

EventDetailModal.propTypes = {
  event: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    category: PropTypes.string,
    city: PropTypes.string,
    venue: PropTypes.string,
    date: PropTypes.string,
    price: PropTypes.number,
    gradient: PropTypes.string,
    imageUrl: PropTypes.string,
    image: PropTypes.string,
    description: PropTypes.string,
    ticketTypes: PropTypes.arrayOf(PropTypes.shape({ 
      id: PropTypes.string, name: PropTypes.string, description: PropTypes.string, price: PropTypes.number, tickets: PropTypes.number 
    })),
    vipPrice: PropTypes.number, vipTickets: PropTypes.number, vipDescription: PropTypes.string,
    vvipPrice: PropTypes.number, vvipTickets: PropTypes.number, vvipDescription: PropTypes.string,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
};