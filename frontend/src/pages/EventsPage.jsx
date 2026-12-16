import { useState } from 'react';
import HeroCarousel from '@/features/carousel/HeroCarousel';
import SearchBar from '@/features/events/SearchBar';
import EventsGrid from '@/features/events/EventsGrid';
import { useEvents } from '@/features/events/useEvents';
import EventDetailModal from '@/components/shared/EventDetailModal';

export default function EventsPage() {
  const { query, setQuery, category, setCategory, period, setPeriod, events, filteredEvents, loading, error } = useEvents();
  const [selectedEvent, setSelectedEvent] = useState(null);

  return (
    <main className="pt-20">
      <HeroCarousel events={events} onEventClick={setSelectedEvent} />
      <SearchBar
        query={query}
        setQuery={setQuery}
        category={category}
        setCategory={setCategory}
        onSearch={() => document.getElementById('upcoming-events')?.scrollIntoView({ behavior: 'smooth' })}
      />
      <section id="upcoming-events" className="max-w-7xl mx-auto px-4 sm:px-6 pb-24 scroll-mt-24">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="terminal-label mb-2">Upcoming Events</p>
            <h2 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-space)]">
              Trending <span className="gradient-text">Events</span>
            </h2>
            <p className="text-white/50 mt-2 font-mono text-sm">
              Browse published events from TikitiHub organizers
            </p>
          </div>
          <div className="hidden md:flex gap-2">
            <button aria-pressed={period === 'week'} onClick={() => setPeriod('week')} className={`px-4 py-2 rounded-lg text-xs font-mono glass hover:border-emerald-500/40 transition ${period === 'week' ? 'border-emerald-500/60 text-emerald-400' : ''}`}>This Week</button>
            <button aria-pressed={period === 'month'} onClick={() => setPeriod('month')} className={`px-4 py-2 rounded-lg text-xs font-mono glass hover:border-emerald-500/40 transition ${period === 'month' ? 'border-emerald-500/60 text-emerald-400' : ''}`}>This Month</button>
            <button aria-pressed={period === 'all'} onClick={() => setPeriod('all')} className={`px-4 py-2 rounded-lg text-xs font-mono glass hover:border-emerald-500/40 transition ${period === 'all' ? 'border-emerald-500/60 text-emerald-400' : ''}`}>All</button>
          </div>
        </div>
        {loading ? <p className="text-center py-12 text-white/60 font-mono">Loading published events…</p> : null}
        {error ? <p role="alert" className="text-center py-8 text-red-300 font-mono">{error}</p> : null}
        {!loading && !error && <EventsGrid events={filteredEvents} onEventClick={setSelectedEvent} />}
      </section>
      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </main>
  );
}