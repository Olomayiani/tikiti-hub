import PropTypes from 'prop-types';
import { Calendar, ChevronLeft, ChevronRight, MapPin, Ticket } from 'lucide-react';
import { useCarousel } from './useCarousel';
import EventCountdown from '@/components/shared/EventCountdown';

export default function HeroCarousel({ events, onEventClick }) {
  const slides = events.length ? events : [];
  const {
    currentIndex,
    next,
    prev,
    handleTouchStart,
    handleTouchEnd,
    handleMouseEnter,
    handleMouseLeave,
  } = useCarousel(slides.length);
  const event = slides[currentIndex];

  const handleGetTickets = () => {
    if (onEventClick && event) {
      onEventClick(event);
    } else {
      const target = document.querySelector('#upcoming-events');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative overflow-hidden" aria-label="Featured events">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-20">
        <div className="text-center mb-8 md:mb-10">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4 font-[family-name:var(--font-space)]">
            Unforgettable <span className="gradient-text">Events</span><br />One Ticket Away
          </h1>
        </div>

        {event ? (
          <div
            className="relative group/carousel rounded-3xl overflow-hidden border border-white/10 hover:border-emerald-500/50 transition-colors duration-300 h-[440px] md:h-[500px] touch-pan-y select-none"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div key={event.id || currentIndex} className="slide-enter absolute inset-0">
              {/* Corner-to-corner image with smart cropping */}
              {event.imageUrl || event.image ? (
                <img
                  src={event.imageUrl || event.image}
                  alt={event.title}
                  className="absolute inset-0 w-full h-full object-cover object-top group-hover/carousel:scale-[1.02] transition-transform duration-700"
                />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${event.gradient || 'from-emerald-700 to-teal-950'} flex items-center justify-center`}>
                  <Ticket className="w-32 h-32 md:w-48 md:h-48 opacity-25" aria-hidden="true" />
                </div>
              )}

              {/* Gradient overlays for text readability */}
              <div className={`absolute inset-0 bg-gradient-to-r ${event.gradient || 'from-emerald-600 to-teal-500'} opacity-40 mix-blend-multiply`} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent" />

              <div className="relative h-full flex items-end p-6 sm:p-8 md:p-14">
                <div className="max-w-3xl pb-7 md:pb-0">
                  <span className="inline-flex px-3 py-1 mb-4 bg-emerald-500/20 border border-emerald-500/30 rounded-full text-xs font-mono text-emerald-300 uppercase tracking-wider backdrop-blur-md">
                    {event.category || 'Event'}
                  </span>
                  <h2 className="text-3xl md:text-5xl font-bold mb-3 tracking-tight font-[family-name:var(--font-space)] text-white drop-shadow-lg">
                    {event.title}
                  </h2>
                  <p className="text-white/90 line-clamp-2 max-w-2xl mb-5 drop-shadow-md">
                    {event.description || `Join ${event.organizerName || 'the event team'} for an unforgettable experience.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 md:gap-5 text-white/90 mb-6 font-mono text-xs sm:text-sm drop-shadow-md">
                    <span className="flex items-center gap-2"><Calendar className="w-4 h-4 text-emerald-400" />{event.date}</span>
                    <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-400" />{event.city || event.location}</span>
                    <span className="flex items-center gap-2 text-emerald-300 font-bold"><Ticket className="w-4 h-4" />From KES {Number(event.price || 0).toLocaleString()}</span>
                    <span className="flex items-center gap-2 text-emerald-300 font-bold"><EventCountdown date={event.dateISO} time={event.time} /></span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGetTickets}
                    className="inline-flex btn-glow bg-emerald-400 text-black hover:bg-emerald-300 px-7 py-3 rounded-xl font-[family-name:var(--font-space)] font-bold transition-all shadow-lg shadow-emerald-500/30"
                  >
                    Get Tickets
                  </button>
                </div>
              </div>
            </div>

            {slides.length > 1 && (
              <>
                <button
                  onClick={prev}
                  className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-all z-20"
                  aria-label="Previous event"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={next}
                  className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-all z-20"
                  aria-label="Next event"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>

                {/* Slide indicators for better UX */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                  {slides.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === currentIndex ? 'w-8 bg-emerald-400' : 'w-1.5 bg-white/40'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="h-64 rounded-3xl border border-white/10 flex items-center justify-center text-white/60 bg-[#0A0A0A]">
            No upcoming events to feature yet.
          </div>
        )}
      </div>
    </section>
  );
}

HeroCarousel.propTypes = {
  events: PropTypes.arrayOf(PropTypes.object).isRequired,
  onEventClick: PropTypes.func,
};