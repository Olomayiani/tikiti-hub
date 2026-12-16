import PropTypes from 'prop-types';
import { Calendar, Edit3, Plus, Ticket, Trash2 } from 'lucide-react';

const gradientMap = {
  music: 'from-emerald-500 to-teal-500',
  tech: 'from-teal-500 to-cyan-500',
  sports: 'from-cyan-500 to-sky-500',
  arts: 'from-lime-500 to-emerald-500',
  food: 'from-green-500 to-emerald-600',
};

export default function MyEventsList({ events, onEdit, onDelete, onCreateNew }) {
  return (
    <div className="glass rounded-2xl p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <p className="terminal-label">MY EVENTS</p>
          <h2 className="text-xl md:text-2xl font-bold font-[family-name:var(--font-space)]">My Events</h2>
        </div>
        <button
          onClick={onCreateNew}
          className="btn-glow bg-emerald-400 hover:bg-emerald-300 text-black px-4 py-2.5 rounded-xl font-[family-name:var(--font-space)] font-bold text-sm transition-all shadow-md shadow-emerald-500/30 flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          New Event
        </button>
      </div>

      <div className="space-y-3">
        {events.map((event) => (
          <div
            key={event.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 hover:border-emerald-500/20 border border-transparent transition gap-3"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradientMap[event.category] || 'from-emerald-500 to-teal-500'} flex items-center justify-center text-xl shadow-md shadow-emerald-500/20 shrink-0`}>
                <Ticket className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold font-[family-name:var(--font-space)] truncate">
                  {event.name}
                </div>
                <div className="text-sm text-white/50 font-mono truncate flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                  {event.date} • {event.location} • KES {event.price?.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider ${event.isPublished ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'}`}>
                {event.status || (event.isPublished ? 'PUBLISHED' : 'DRAFT')}
              </span>
              <button
                onClick={() => onEdit(event)}
                className="w-9 h-9 rounded-lg glass hover:border-emerald-500/40 flex items-center justify-center transition"
                aria-label="Edit"
                title="Edit event"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDelete(event.id)}
                className="w-9 h-9 rounded-lg glass hover:border-red-500/40 hover:bg-red-500/10 flex items-center justify-center transition"
                aria-label="Delete"
                title="Delete event"
              >
                <Trash2 className="w-4 h-4 text-red-400" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

MyEventsList.propTypes = {
  events: PropTypes.array.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onCreateNew: PropTypes.func.isRequired,
};
