import { useEffect, useState } from 'react';
import { categories } from '@/data/categories';
import PropTypes from 'prop-types';
import { Ticket } from 'lucide-react';

const emptyForm = {
  name: '', category: '', location: '', date: '', endDate: '', time: '', endTime: '', price: '', tickets: '',
  description: '', imageUrl: '',
  vipPrice: '', vipTickets: '', vipDescription: '',
  vvipPrice: '', vvipTickets: '', vvipDescription: '',
};

export default function CreateEventForm({ onCreate }) {
  const [form, setForm] = useState(() => {
    try { return { ...emptyForm, ...JSON.parse(localStorage.getItem('tikiti_event_draft') || '{}') }; } catch { return emptyForm; }
  });
  const [imagePreview, setImagePreview] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tikiti_event_draft') || '{}').imageUrl || ''; } catch { return ''; }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try { localStorage.setItem('tikiti_event_draft', JSON.stringify(form)); } catch { /* storage may be unavailable or full */ }
  }, [form]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleUrlChange = (e) => {
    setForm({ ...form, imageUrl: e.target.value });
    setImagePreview(e.target.value);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    if (file.size > 7 * 1024 * 1024) { setError('Please choose an image smaller than 7MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { 
      const imageUrl = String(reader.result); 
      setForm((current) => ({ ...current, imageUrl })); 
      setImagePreview(imageUrl); 
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setImagePreview('');
    setError('');
    try { localStorage.removeItem('tikiti_event_draft'); } catch { /* ignore storage errors */ }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const priceNum = Number(form.price) || 0;
      const ticketsNum = Number(form.tickets) || 0;

      const ticketTypes = [
        {
          id: 'regular',
          name: 'Regular Ticket',
          description: 'General admission',
          price: priceNum,
          tickets: ticketsNum,
        }
      ];

      let totalTicketsCount = ticketsNum;

      // FIX: Check !== '' instead of > 0 to allow free (0 price) VIP/VVIP tickets
      if (form.vipPrice !== '') {
        ticketTypes.push({
          id: 'vip',
          name: 'VIP Ticket',
          description: form.vipDescription || 'VIP admission',
          price: Number(form.vipPrice) || 0,
          tickets: Number(form.vipTickets) || 0,
        });
        totalTicketsCount += Number(form.vipTickets) || 0;
      }

      if (form.vvipPrice !== '') {
        ticketTypes.push({
          id: 'vvip',
          name: 'VVIP Ticket',
          description: form.vvipDescription || 'VVIP admission',
          price: Number(form.vvipPrice) || 0,
          tickets: Number(form.vvipTickets) || 0,
        });
        totalTicketsCount += Number(form.vvipTickets) || 0;
      }

      const payload = {
        name: form.name,
        title: form.name,
        category: form.category,
        location: form.location,
        venue: form.location,
        city: form.location,
        date: form.date,
        endDate: form.endDate,
        time: form.time,
        endTime: form.endTime,
        dateISO: form.date ? `${form.date}T${form.time || '12:00'}:00` : '',
        description: form.description,
        imageUrl: form.imageUrl,
        price: priceNum,
        totalTickets: totalTicketsCount,
        soldTickets: 0,
        gradient: 'from-emerald-500 to-cyan-600',
        ticketTypes,
        tags: [],
      };

      const created = await onCreate(payload);
      if (created) resetForm();
    } catch (requestError) {
      setError(requestError.message || 'Unable to create this event.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass rounded-2xl p-6 md:p-8 mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-md shadow-emerald-500/30">
          <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <div>
          <p className="terminal-label">NEW EVENT</p>
          <h2 className="text-2xl font-bold font-[family-name:var(--font-space)]">Create New Event</h2>
        </div>
      </div>

      {/* Image Upload Section */}
      <div className="mb-6 p-4 rounded-xl bg-white/5 border border-white/10">
        <label className="block text-xs font-mono mb-3 text-white/60 tracking-wider">EVENT IMAGE</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-white/40 mb-1">Image URL (optional)</label>
            <input name="imageUrl" type="url" value={form.imageUrl} onChange={handleUrlChange}
              placeholder="https://example.com/image.jpg"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1">Upload poster (optional)</label>
            <input type="file" accept="image/*" onChange={handleImageUpload}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none font-mono text-sm file:mr-3 file:rounded file:border-0 file:bg-emerald-400 file:px-3 file:py-1 file:text-black" />
          </div>
        </div>
        {imagePreview && (
          <div className="mt-4 relative h-40 rounded-lg overflow-hidden bg-black/40 border border-white/10">
            <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
            <button type="button" aria-label="Remove event image" onClick={() => { setImagePreview(''); setForm({...form, imageUrl: ''}); }}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 hover:bg-red-500/80 flex items-center justify-center transition">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">EVENT NAME</label>
          <input name="name" type="text" required value={form.name} onChange={handleChange} placeholder="e.g. Afrobeat Festival 2026"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition placeholder-white/30 font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">CATEGORY</label>
          <input list="event-categories" name="category" required value={form.category} onChange={handleChange} placeholder="Select or type a category"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition font-mono text-sm" />
          <datalist id="event-categories">{categories.filter(c => c.value !== 'all').map((cat) => <option key={cat.value} value={cat.label} />)}</datalist>
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">LOCATION</label>
          <input name="location" type="text" required value={form.location} onChange={handleChange} placeholder="e.g. Nairobi, Kenya"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition placeholder-white/30 font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">START DATE</label>
          <input name="date" type="date" required value={form.date} onChange={handleChange}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition text-white font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">END DATE (OPTIONAL)</label>
          <input name="endDate" type="date" min={form.date || undefined} value={form.endDate} onChange={handleChange}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition text-white font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">START TIME</label>
          <input name="time" type="time" required value={form.time} onChange={handleChange}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition text-white font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">END TIME (OPTIONAL)</label>
          <input name="endTime" type="time" value={form.endTime} onChange={handleChange}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition text-white font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">TICKET PRICE (KES)</label>
          <input name="price" type="number" required min="0" value={form.price} onChange={handleChange} placeholder="5000"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition placeholder-white/30 font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">AVAILABLE TICKETS</label>
          <input name="tickets" type="number" required min="1" value={form.tickets} onChange={handleChange} placeholder="500"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition placeholder-white/30 font-mono text-sm" />
        </div>

        {/* Optional VIP / VVIP Section */}
        <div className="md:col-span-2 mt-2 pt-4 border-t border-white/10">
          <h3 className="text-sm font-bold font-[family-name:var(--font-space)] text-white mb-4 flex items-center gap-2">
            <Ticket className="w-4 h-4 text-emerald-400" />
            Additional Ticket Types (Optional)
          </h3>
          
          {/* VIP */}
          <div className="mb-4 p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-3 mb-3">
              <input 
                type="checkbox" 
                id="enableVip" 
                checked={form.vipPrice !== ''} 
                onChange={(e) => setForm({
                  ...form, 
                  vipPrice: e.target.checked ? (Number(form.price || 0) + 5000).toString() : '', 
                  vipTickets: e.target.checked ? '50' : '', 
                  vipDescription: e.target.checked ? 'VIP access' : ''
                })}
                className="w-4 h-4 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-emerald-500/50 cursor-pointer"
              />
              <label htmlFor="enableVip" className="text-sm font-bold text-white cursor-pointer select-none">Include VIP Ticket</label>
            </div>
            {form.vipPrice !== '' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-white/40 mb-1">VIP Price (KES)</label>
                  <input name="vipPrice" type="number" min="0" value={form.vipPrice} onChange={handleChange} placeholder="e.g. 10000"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-white/40 mb-1">VIP Tickets Available</label>
                  <input name="vipTickets" type="number" min="1" value={form.vipTickets} onChange={handleChange} placeholder="e.g. 50"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-white/40 mb-1">VIP Description</label>
                  <input name="vipDescription" type="text" value={form.vipDescription} onChange={handleChange} placeholder="e.g. Front row + drinks"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
                </div>
              </div>
            )}
          </div>

          {/* VVIP */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-3 mb-3">
              <input 
                type="checkbox" 
                id="enableVvip" 
                checked={form.vvipPrice !== ''} 
                onChange={(e) => setForm({
                  ...form, 
                  vvipPrice: e.target.checked ? (Number(form.vipPrice || form.price || 0) + 10000).toString() : '', 
                  vvipTickets: e.target.checked ? '20' : '', 
                  vvipDescription: e.target.checked ? 'VVIP access' : ''
                })}
                className="w-4 h-4 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-emerald-500/50 cursor-pointer"
              />
              <label htmlFor="enableVvip" className="text-sm font-bold text-white cursor-pointer select-none">Include VVIP Ticket</label>
            </div>
            {form.vvipPrice !== '' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-white/40 mb-1">VVIP Price (KES)</label>
                  <input name="vvipPrice" type="number" min="0" value={form.vvipPrice} onChange={handleChange} placeholder="e.g. 20000"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-white/40 mb-1">VVIP Tickets Available</label>
                  <input name="vvipTickets" type="number" min="1" value={form.vvipTickets} onChange={handleChange} placeholder="e.g. 20"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-white/40 mb-1">VVIP Description</label>
                  <input name="vvipDescription" type="text" value={form.vvipDescription} onChange={handleChange} placeholder="e.g. Backstage + merch"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 outline-none input-glow font-mono text-sm" />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">DESCRIPTION</label>
          <textarea name="description" rows="3" required value={form.description} onChange={handleChange} placeholder="Tell attendees what makes your event special..."
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none input-glow transition placeholder-white/30 resize-none font-mono text-sm" />
        </div>
        <div className="md:col-span-2 flex gap-3">
          <button type="submit" disabled={loading} className="btn-glow flex-1 bg-emerald-400 hover:bg-emerald-300 text-black py-3.5 rounded-xl font-[family-name:var(--font-space)] font-bold transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50">
            {loading ? 'Publishing…' : 'Publish Event →'}
          </button>
          <button type="button" disabled={loading} onClick={resetForm}
            className="px-6 py-3.5 rounded-xl glass hover:bg-white/10 font-mono font-medium transition">Reset</button>
        </div>
        {error && <p role="alert" className="md:col-span-2 text-sm text-red-300 font-mono">{error}</p>}
      </form>
    </div>
  );
}

CreateEventForm.propTypes = { 
  onCreate: PropTypes.func.isRequired 
};