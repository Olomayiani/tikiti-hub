import { categories } from '@/data/categories';
import PropTypes from 'prop-types';
import { Search } from 'lucide-react';

export default function SearchBar({ query, setQuery, category, setCategory, onSearch }) {
  return (
    <section className="max-w-4xl mx-auto px-6 -mt-4 mb-16 relative z-10">
      <form className="glass rounded-2xl p-2 shadow-2xl shadow-emerald-900/20" onSubmit={(event) => { event.preventDefault(); onSearch(); }}>
        <div className="flex items-center gap-2 bg-white/5 rounded-xl p-2">
          <div className="pl-4 text-white/40">
            <Search className="w-6 h-6" />
          </div>

          <input
            type="text"
            aria-label="Search events"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events by name, city, or category..."
            className="flex-1 bg-transparent outline-none px-2 py-3 text-white placeholder-white/40 input-glow font-mono text-sm"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm font-mono outline-none cursor-pointer hover:border-emerald-500/40 transition"
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value} className="bg-[#050505]">
                {cat.label}
              </option>
            ))}
          </select>

          <button type="submit" className="btn-glow bg-emerald-400 hover:bg-emerald-300 text-black px-6 py-3 rounded-lg font-[family-name:var(--font-space)] font-bold text-sm transition-all shadow-md shadow-emerald-500/20">
            Search
          </button>
        </div>
      </form>
    </section>
  );
}

SearchBar.propTypes = {
  query: PropTypes.string.isRequired,
  setQuery: PropTypes.func.isRequired,
  category: PropTypes.string.isRequired,
  setCategory: PropTypes.func.isRequired,
  onSearch: PropTypes.func.isRequired,
};
