import EventCard from '@/components/shared/EventCard';
import PropTypes from 'prop-types';
import { Ticket } from 'lucide-react';

export default function EventsGrid({ events, onEventClick }) {
  if (events.length === 0) {
    return (
      <div className="text-center py-16">
        <Ticket className="w-16 h-16 mx-auto mb-4 text-emerald-400" aria-hidden="true" />
        <h3 className="text-xl font-semibold mb-2">No events found</h3>
        <p className="text-white/50">Try adjusting your search or filters</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 tablet-grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {events.map((event, index) => (
          <EventCard
            key={event.id || `${event.title}-${index}`}
            event={event}
            onClick={onEventClick}
          />
        ))}
      </div>
    </>
  );
}

EventsGrid.propTypes = {
  events: PropTypes.array.isRequired,
  onEventClick: PropTypes.func.isRequired,
};
