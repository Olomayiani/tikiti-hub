import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCardPaymentStatus } from '@/services/api';

export default function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const transactionRef = searchParams.get('transactionRef');
  const [status, setStatus] = useState('CHECKING');
  const [error, setError] = useState('');

  const checkStatus = useCallback(async () => {
    if (!transactionRef) {
      return;
    }
    setError('');
    setStatus('CHECKING');
    try {
      const response = await getCardPaymentStatus(transactionRef);
      setStatus(response.data.status);
    } catch (requestError) {
      setError(requestError.message || 'Unable to verify this card payment.');
      setStatus('UNKNOWN');
    }
  }, [transactionRef]);

  useEffect(() => {
    if (!transactionRef) return undefined;
    let active = true;
    getCardPaymentStatus(transactionRef)
      .then((response) => { if (active) setStatus(response.data.status); })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to verify this card payment.');
          setStatus('UNKNOWN');
        }
      });
    return () => { active = false; };
  }, [transactionRef]);

  const visibleStatus = transactionRef ? status : 'UNKNOWN';
  const completed = visibleStatus === 'COMPLETED';
  const failed = visibleStatus === 'FAILED';

  return (
    <main className="pt-28 pb-20 min-h-[70vh] flex items-center justify-center px-4">
      <section className="w-full max-w-lg text-center p-8 rounded-2xl bg-[#0A0A0A] border border-white/10">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 ${completed ? 'bg-emerald-500/20 text-emerald-400' : failed ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>
          <span className="text-2xl font-bold">{completed ? '✓' : failed ? '!' : '…'}</span>
        </div>
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-space)] mb-2">
          {completed ? 'Payment confirmed' : failed ? 'Payment not completed' : visibleStatus === 'UNKNOWN' ? 'Unable to verify payment' : 'Checking your payment'}
        </h1>
        <p className="text-sm text-white/60 mb-5">
          {completed
            ? 'Your card payment is confirmed. Your ticket details will be sent to your email.'
            : failed
              ? 'The card provider did not complete this payment. You can return to the event and try again.'
              : visibleStatus === 'UNKNOWN'
                ? 'A payment reference was not returned by the card provider.'
              : 'We are verifying the payment with Pesapal. Tickets are issued only after confirmation.'}
        </p>
        {transactionRef && <p className="text-xs font-mono text-emerald-300 break-all mb-4">{transactionRef}</p>}
        {error && <p role="alert" className="text-sm text-red-300 mb-4">{error}</p>}
        <div className="flex gap-3">
          {!completed && transactionRef && (
            <button type="button" onClick={checkStatus} className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10">
              Check again
            </button>
          )}
          <button type="button" onClick={() => navigate('/events')} className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold">
            Browse events
          </button>
        </div>
      </section>
    </main>
  );
}
