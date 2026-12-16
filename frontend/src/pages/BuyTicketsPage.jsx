import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { ArrowLeft, Calendar, Check, CreditCard, MapPin, Phone, Ticket, X, ShieldCheck, Minus, Plus } from 'lucide-react';
import { getPublicEvents, initiateCardPayment, initiateMpesaPayment, initiatePaybillPayment, normalizeEvent } from '@/services/api';

export default function BuyTicketsPage({ event: propEvent, initialQuantities: propQuantities, onClose }) {
  const location = useLocation();
  const { eventId } = useParams();
  const navigate = useNavigate();
  
  const stateEvent = location.state?.event;
  const stateQuantities = location.state?.ticketQuantities || {};
  
  const initialEvent = propEvent || stateEvent || null;
  const initialQty = propQuantities || stateQuantities || {};

  const [event, setEvent] = useState(initialEvent);
  const [loading, setLoading] = useState(!initialEvent);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const activeRequest = useRef(true);
  const [paymentResult, setPaymentResult] = useState(null);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    paymentMethod: 'mpesa-paybill',
  });

  const safeTicketTypes = useMemo(() => {
    if (!event) return [];
    if (Array.isArray(event.ticketTypes) && event.ticketTypes.length > 0) return event.ticketTypes;
    return [{
      id: 'regular',
      name: 'Regular Ticket',
      description: 'General admission',
      price: Number(event.price || 0),
      tickets: Number(event.totalTickets || 0),
    }];
  }, [event]);

  const [ticketQuantities, setTicketQuantities] = useState(() => initialQty);

  // Fetch event data if not available (e.g., user refreshes the page)
  useEffect(() => {
    if (event || !eventId) return undefined;
    activeRequest.current = true;
    getPublicEvents({ limit: 100 })
      .then((response) => {
        const found = Array.isArray(response.data) ? response.data.find((c) => c.id === eventId) : null;
        if (activeRequest.current) {
          if (found) {
            setEvent(normalizeEvent(found));
          } else {
            setError('This event is no longer available.');
          }
        }
      })
      .catch((err) => { if (activeRequest.current) setError(err.message); })
      .finally(() => { if (activeRequest.current) setLoading(false); });
    return () => { activeRequest.current = false; };
  }, [event, eventId]);

  const updateQuantity = (ticketId, delta) => {
    setTicketQuantities(prev => {
      const current = prev[ticketId] || 0;
      const next = Math.max(0, Math.min(10, current + delta));
      return { ...prev, [ticketId]: next };
    });
  };

  const selectedTickets = safeTicketTypes.filter((ticket) => (ticketQuantities[ticket.id] || 0) > 0);
  const totalTickets = safeTicketTypes.reduce((sum, ticket) => sum + (ticketQuantities[ticket.id] || 0), 0);
  const subtotal = selectedTickets.reduce((sum, ticket) => sum + ((ticketQuantities[ticket.id] || 0) * (ticket.price || 0)), 0);
  const serviceFee = Math.round(subtotal * 0.025); // 2.5% service fee
  const totalAmount = subtotal + serviceFee;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePurchase = async (e) => {
    e.preventDefault();
    if (totalTickets === 0) { setError('Please select at least one ticket.'); return; }
    if (!formData.fullName.trim() || !formData.email.trim()) {
      setError('Please fill in all required fields.'); return;
    }
    if (formData.paymentMethod === 'mpesa-prompt' && !formData.phoneNumber.trim()) {
      setError('Enter your M-Pesa phone number to receive the payment prompt.'); return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const purchaseData = {
        buyerName: formData.fullName.trim(),
        buyerEmail: formData.email.trim(),
        ...(formData.phoneNumber.trim() ? { phoneNumber: formData.phoneNumber.trim() } : {}),
        eventId: event.id,
        tickets: selectedTickets.map((ticket) => ({
          ticketTypeId: ticket.id,
          quantity: ticketQuantities[ticket.id],
        })),
      };

      if (formData.paymentMethod === 'mpesa-prompt') {
        const response = await initiateMpesaPayment(purchaseData);
        setPaymentResult({ method: 'mpesa-prompt', ...response.data });
      } else if (formData.paymentMethod === 'mpesa-paybill') {
        const response = await initiatePaybillPayment(purchaseData);
        setPaymentResult({ method: 'mpesa-paybill', ...response.data });
      } else {
        const response = await initiateCardPayment(purchaseData);
        if (!response.data?.redirectUrl) throw new Error('The card provider did not return a checkout link.');
        window.location.assign(response.data.redirectUrl);
      }
    } catch (err) {
      setError(err.message || 'Failed to process payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const paymentMethods = [
    { id: 'mpesa-paybill', name: 'M-Pesa Paybill', description: 'Manual Paybill', icon: Phone, color: 'from-green-500 to-emerald-600' },
    { id: 'mpesa-prompt', name: 'M-Pesa Prompt', description: 'STK Push to Phone', icon: Phone, color: 'from-green-500 to-teal-600' },
    { id: 'card', name: 'Card Payment', description: 'Visa / Mastercard', icon: CreditCard, color: 'from-blue-500 to-indigo-600' },
  ];

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60 font-mono text-sm">Loading checkout…</p>
        </div>
      </div>
    );
  }

  if (error && !event) {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="text-center max-w-md bg-[#0A0A0A] border border-white/10 rounded-2xl p-8">
          <p className="text-red-400 font-mono text-sm mb-4">{error || 'Event not found.'}</p>
          <button onClick={onClose || (() => navigate(-1))} className="px-6 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/80 text-sm transition">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-[#0A0A0A] border border-white/10 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#0f1420] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onClose || (() => navigate(-1))} className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white font-[family-name:var(--font-space)] truncate">
                {event.title}
              </h2>
              <p className="text-[10px] text-white/50 font-mono flex items-center gap-2 mt-0.5">
                <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">{event.venue || event.city}</span>
                <span className="text-white/30">•</span>
                <Calendar className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>{event.date}</span>
              </p>
            </div>
          </div>
          {onClose && (
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition shrink-0" aria-label="Close modal">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {paymentResult ? (
            <section className="max-w-xl mx-auto py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="text-2xl font-bold text-white font-[family-name:var(--font-space)] mb-2">
                {paymentResult.method === 'mpesa-paybill' ? 'Paybill instructions' : 'M-Pesa prompt sent'}
              </h3>
              <p className="text-sm text-white/60 mb-6">
                {paymentResult.method === 'mpesa-paybill'
                  ? 'Complete the Paybill payment using the details below. Your tickets will be issued after the organizer confirms receipt.'
                  : 'Approve the payment on your phone. Tickets will be issued when Safaricom confirms the payment.'}
              </p>
              <div className="p-5 rounded-xl bg-white/5 border border-white/10 text-left space-y-3 font-mono text-sm">
                {paymentResult.paybillNumber && (
                  <div className="flex justify-between gap-4">
                    <span className="text-white/50">Paybill number</span>
                    <span className="text-white">{paymentResult.paybillNumber}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-white/50">Account / reference</span>
                  <span className="text-emerald-400">{paymentResult.accountReference || paymentResult.transactionRef}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/50">Tickets</span>
                  <span className="text-white">{totalTickets}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/50">Amount due</span>
                  <span className="text-white">KES {totalAmount.toLocaleString()}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => paymentResult.method === 'mpesa-paybill' ? setPaymentResult(null) : (onClose ? onClose() : navigate('/events'))}
                className="w-full mt-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold transition"
              >
                {paymentResult.method === 'mpesa-paybill' ? 'Back to checkout' : 'Done'}
              </button>
            </section>
          ) : (
          <form onSubmit={handlePurchase} className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            
            {/* Left Column: User Details & Payment (3/5 width) */}
            <div className="lg:col-span-3 space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-white/80 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">1</span>
                  Your Information
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-white/60 mb-1 uppercase tracking-wider">Full Name <span className="text-emerald-400">*</span></label>
                    <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} required placeholder="John Doe" className="w-full bg-[#0f1420] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50 focus:bg-[#0A0A0A] transition" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-white/60 mb-1 uppercase tracking-wider">Email <span className="text-emerald-400">*</span></label>
                      <input type="email" name="email" value={formData.email} onChange={handleInputChange} required placeholder="john@example.com" className="w-full bg-[#0f1420] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50 focus:bg-[#0A0A0A] transition" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-white/60 mb-1 uppercase tracking-wider">
                        Phone {formData.paymentMethod === 'mpesa-prompt' && <span className="text-emerald-400">*</span>}
                      </label>
                      <input type="tel" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} required={formData.paymentMethod === 'mpesa-prompt'} placeholder="0712345678" className="w-full bg-[#0f1420] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50 focus:bg-[#0A0A0A] transition" />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-white/80 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">2</span>
                  Payment Method
                </h3>
                <div className="space-y-2">
                  {paymentMethods.map((method) => {
                    const Icon = method.icon;
                    const isSelected = formData.paymentMethod === method.id;
                    return (
                      <label key={method.id} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${isSelected ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 bg-[#0f1420] hover:border-white/20'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${isSelected ? `bg-gradient-to-br ${method.color} shadow-lg` : 'bg-white/5'}`}>
                            <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-white/60'}`} />
                          </div>
                          <div>
                            <p className={`text-xs font-semibold transition ${isSelected ? 'text-white' : 'text-white/80'}`}>{method.name}</p>
                            <p className="text-[10px] text-white/50">{method.description}</p>
                          </div>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'border-emerald-400 bg-emerald-400' : 'border-white/20'}`}>
                          {isSelected && <Check className="w-3 h-3 text-black" strokeWidth={3} />}
                        </div>
                        <input type="radio" name="paymentMethod" value={method.id} checked={isSelected} onChange={handleInputChange} className="hidden" />
                      </label>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-start gap-2">
                  <span className="text-red-400 text-sm shrink-0">⚠</span>
                  <p className="text-red-400 text-xs font-medium">{error}</p>
                </div>
              )}
            </div>

            {/* Right Column: Order Summary (2/5 width) */}
            <div className="lg:col-span-2">
              <div className="bg-[#0f1420] border border-white/10 rounded-xl p-5 sticky top-0">
                <h3 className="text-xs font-semibold text-white/80 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-emerald-400" />
                  Order Summary
                </h3>
                
                <div className="space-y-3 mb-4 pb-4 border-b border-white/10">
                  {selectedTickets.length > 0 ? (
                    selectedTickets.map((ticket) => (
                      <div key={ticket.id} className="flex justify-between items-center text-sm">
                        <div className="flex-1 min-w-0 pr-2">
                          <p className="text-white font-medium truncate">{ticket.name}</p>
                          <p className="text-[10px] text-white/50">KES {(ticket.price || 0).toLocaleString()} each</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1 bg-[#0A0A0A] border border-white/10 rounded-lg">
                            <button type="button" onClick={() => updateQuantity(ticket.id, -1)} className="w-6 h-6 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/5 rounded-l-lg transition" aria-label={`Decrease ${ticket.name}`}>
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-mono text-white">{ticketQuantities[ticket.id] || 0}</span>
                            <button type="button" onClick={() => updateQuantity(ticket.id, 1)} className="w-6 h-6 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/5 rounded-r-lg transition" aria-label={`Increase ${ticket.name}`}>
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-white font-mono w-20 text-right">KES {((ticketQuantities[ticket.id] || 0) * (ticket.price || 0)).toLocaleString()}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-white/40 text-center py-4">No tickets selected.</p>
                  )}
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-white/60">
                    <span>Tickets selected</span>
                    <span className="font-mono">{totalTickets}</span>
                  </div>
                  <div className="flex justify-between text-white/60">
                    <span>Subtotal</span>
                    <span className="font-mono">KES {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-white/60">
                    <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Service Fee (2.5%)</span>
                    <span className="font-mono">KES {serviceFee.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-white/10 mt-3">
                    <span className="text-base font-bold text-white">Total</span>
                    <span className="text-xl font-bold text-emerald-400 font-[family-name:var(--font-space)]">KES {totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={totalTickets === 0 || isProcessing}
                  className="w-full mt-6 px-6 py-3.5 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-black text-sm font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {totalTickets === 0 ? 'SELECT TICKETS FIRST' : formData.paymentMethod === 'card' ? `PAY KES ${totalAmount.toLocaleString()} BY CARD` : `CONTINUE · KES ${totalAmount.toLocaleString()}`}
                      <ArrowLeft className="w-4 h-4 rotate-180" />
                    </>
                  )}
                </button>
                
                <p className="text-[9px] text-white/40 text-center mt-3 font-mono flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-emerald-500/70" />
                  Secure checkout powered by TikitiHub
                </p>
              </div>
            </div>

          </form>
          )}
        </div>
      </div>
    </div>
  );
}

BuyTicketsPage.propTypes = {
  event: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    city: PropTypes.string,
    venue: PropTypes.string,
    date: PropTypes.string,
    price: PropTypes.number,
    ticketTypes: PropTypes.arrayOf(PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      price: PropTypes.number.isRequired,
    })),
  }),
  initialQuantities: PropTypes.object,
  onClose: PropTypes.func,
};