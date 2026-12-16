import PropTypes from 'prop-types';
import { Apple, Calendar, CalendarPlus, MapPin, Ticket, Users } from 'lucide-react';
import { addToAppleCalendar, addToGoogleCalendar } from '@/utils/calendar';
import EventCountdown from './EventCountdown';

export default function EventCard({ event, onClick }) {
  const {
    title,
    date,
    city,
    venue,
    category,
    price,
    gradient,
    soldTickets,
    totalTickets,
    organizerName,
    ticketTypes,
  } = event;

  // Use lowest ticketType price when available, fallback to base price
  const ticketTypesArray = ticketTypes && ticketTypes.length > 0 ? ticketTypes : [];
  const lowestPrice =
    ticketTypesArray.length > 0
      ? Math.min(...ticketTypesArray.map((t) => t.price))
      : price;
  const ticketTypeCount = ticketTypesArray.length;

  const isSoldOut = totalTickets > 0 && soldTickets >= totalTickets;

  // Handler for the entire card
  const handleCardClick = () => {
    if (!isSoldOut) {
      onClick?.(event);
    }
  };

  const handleCalendarClick = (e, addFn) => {
    e.stopPropagation(); // Prevent card click when clicking calendar buttons
    addFn(event);
  };

  return (
    <article
      onClick={handleCardClick}
      className={`event-card group flex flex-col bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden hover:border-emerald-500/50 transition-colors duration-300 h-full cursor-pointer ${
        isSoldOut ? 'opacity-70 grayscale-[50%] cursor-not-allowed' : ''
      }`}
    >
      <div className={`relative w-full aspect-[4/3] bg-gradient-to-br ${gradient} overflow-hidden`}>
        {event.imageUrl || event.image ? (
          <img
            src={event.imageUrl || event.image}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-7xl opacity-80">
              <Ticket className="w-20 h-20" aria-hidden="true" />
          </div>
        )}
        
        {/* Gradient overlay to ensure text readability and smooth blend into the card */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent" />
        
        <div className="absolute top-4 left-4 px-2 py-1 bg-black/60 backdrop-blur-md border border-white/10 rounded text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
          {category?.toUpperCase() || 'EVENT'}
        </div>
        
        {isSoldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
            <span className="px-4 py-2 rounded-full bg-red-500 text-white font-bold font-mono text-lg tracking-wider">
              SOLD OUT
            </span>
          </div>
        )}
      </div>

      <div className="p-6 flex flex-col flex-grow">
        <div className="flex gap-2 flex-wrap mb-3">
          {(event.tags || []).map((tag) => (
            <span key={tag} className="text-xs font-mono text-white/40">
              #{tag}
            </span>
          ))}
        </div>

        <h3 className="text-xl font-bold mb-2 group-hover:text-emerald-400 transition-colors font-[family-name:var(--font-space)]">
          {title}
        </h3>

        <p className="text-sm text-white/60 line-clamp-2 flex-grow mb-6">
          {event.description}
        </p>

        <div className="space-y-2 mb-6 text-sm font-mono text-white/70">
          <p className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500 shrink-0" />
            {date}
          </p>
          <p className="text-xs font-mono">
            <EventCountdown date={event.dateISO} time={event.time} />
          </p>
          <p className="flex items-center gap-2 truncate">
            <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
            {venue || city}
          </p>
          {organizerName && <p className="flex items-center gap-2 truncate">
            <Users className="w-4 h-4 text-emerald-500 shrink-0" />
            By {organizerName}
          </p>}
        </div>

        {/* Pricing & Ticket Types Section */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-full">
            <div className="text-xs text-white/40 font-mono uppercase mb-1">Starting From</div>
            <div className="text-xl font-bold font-[family-name:var(--font-space)] text-emerald-400 flex items-center gap-1 mb-2">
              <Ticket className="w-4 h-4" />
              KES {lowestPrice?.toLocaleString()}
            </div>
            
            {/* Ticket Types List */}
            {ticketTypeCount > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-white/5">
                {ticketTypesArray.map((ticket) => {
                  const isVip = ticket.id === 'vip';
                  const isVvip = ticket.id === 'vvip';
                  
                  return (
                    <div key={ticket.id} className="flex justify-between items-center text-xs font-mono">
                      <span className={`${
                        isVvip ? 'text-amber-400/80' : 
                        isVip ? 'text-purple-400/80' : 
                        'text-white/60'
                      }`}>
                        {ticket.name}
                      </span>
                      <span className="text-white/80">
                        KES {ticket.price.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-[10px] font-mono text-white/40 uppercase">Add to calendar</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Add to Google Calendar"
              onClick={(e) => handleCalendarClick(e, addToGoogleCalendar)}
              className="p-2 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 transition"
            >
              <CalendarPlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Add to Apple Calendar"
              onClick={(e) => handleCalendarClick(e, addToAppleCalendar)}
              className="p-2 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 transition"
            >
              <Apple className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          disabled={isSoldOut}
          aria-disabled={isSoldOut}
          onClick={(e) => {
            e.stopPropagation();
            handleCardClick();
          }}
          className={`btn-glow w-full py-2.5 rounded-xl font-mono font-medium text-sm transition-all mt-4 ${
            isSoldOut
              ? 'bg-white/5 text-white/30 cursor-not-allowed border border-white/5'
              : 'bg-white/5 border border-white/10 hover:border-emerald-500/40 hover:bg-emerald-500/10 text-white/80 hover:text-emerald-400'
          }`}
        >
          {isSoldOut ? 'Sold Out' : 'Buy Tickets →'}
        </button>
      </div>
    </article>
  );
}

EventCard.propTypes = {
  event: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    category: PropTypes.string,
    city: PropTypes.string,
    venue: PropTypes.string,
    date: PropTypes.string,
    dateISO: PropTypes.string,
    time: PropTypes.string,
    price: PropTypes.number,
    gradient: PropTypes.string,
    imageUrl: PropTypes.string,
    image: PropTypes.string,
    description: PropTypes.string,
    tags: PropTypes.arrayOf(PropTypes.string),
    organizerName: PropTypes.string,
    soldTickets: PropTypes.number,
    totalTickets: PropTypes.number,
    ticketTypes: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        description: PropTypes.string,
        price: PropTypes.number.isRequired,
      })
    ),
  }).isRequired,
  onClick: PropTypes.func,
};