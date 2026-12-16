import PropTypes from 'prop-types';

export default function PaymentTracker({ payments, onConfirmPaybill, confirmingPaymentId }) {
  const completedPayments = payments.filter((payment) => payment.status === 'COMPLETED');
  const totalRevenue = completedPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const mpesaTotal = completedPayments.filter((payment) => ['mpesa', 'mpesa_paybill'].includes(payment.method)).reduce((sum, payment) => sum + payment.amount, 0);
  const cardTotal = completedPayments.filter((payment) => payment.method === 'pesapal').reduce((sum, payment) => sum + payment.amount, 0);
  const bankTotal = completedPayments.filter((payment) => payment.method === 'bank').reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <div className="glass rounded-2xl p-6 md:p-8 mb-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
          <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p className="terminal-label">PAYMENT TRACKING</p>
          <h2 className="text-xl md:text-2xl font-bold font-[family-name:var(--font-space)]">Payment History</h2>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="text-xs font-mono text-white/50 tracking-wider">TOTAL REVENUE</div>
          <div className="text-2xl font-bold font-[family-name:var(--font-space)] text-emerald-400 mt-1">
            KES {totalRevenue.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/20">
          <div className="text-xs font-mono text-white/50 tracking-wider">M-PESA</div>
          <div className="text-2xl font-bold font-[family-name:var(--font-space)] text-green-400 mt-1">
            KES {mpesaTotal.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
          <div className="text-xs font-mono text-white/50 tracking-wider">CARD</div>
          <div className="text-2xl font-bold font-[family-name:var(--font-space)] text-indigo-300 mt-1">
            KES {cardTotal.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20">
          <div className="text-xs font-mono text-white/50 tracking-wider">BANK</div>
          <div className="text-2xl font-bold font-[family-name:var(--font-space)] text-blue-400 mt-1">
            KES {bankTotal.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Payments list */}
      {payments.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-white/50 font-mono text-sm">No payments yet</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {payments.map((payment, index) => (
            <div
              key={index}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition gap-2"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold ${
                  ['mpesa', 'mpesa_paybill'].includes(payment.method) ? 'bg-green-500/20 text-green-300' : payment.method === 'pesapal' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-blue-500/20 text-blue-300'
                }`}>
                  {['mpesa', 'mpesa_paybill'].includes(payment.method) ? 'M' : payment.method === 'pesapal' ? 'C' : 'B'}
                </div>
                <div>
                  <div className="font-semibold text-sm font-[family-name:var(--font-space)]">
                    {payment.eventTitle}
                  </div>
                  <div className="text-xs font-mono text-white/50">
                    {payment.quantity} ticket{payment.quantity !== 1 ? 's' : ''} • {payment.accountReference || payment.transactionId || 'No reference'}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="text-right">
                  <div className="font-bold text-emerald-400 font-[family-name:var(--font-space)]">
                    KES {payment.amount.toLocaleString()}
                  </div>
                  <div className="text-xs font-mono text-white/40">{payment.date}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider ${payment.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400' : payment.status === 'FAILED' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {payment.status || 'PENDING'}
                </span>
                {payment.method === 'mpesa_paybill' && payment.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => onConfirmPaybill?.(payment.id)}
                    disabled={!onConfirmPaybill || confirmingPaymentId === payment.id}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono hover:bg-emerald-500/25 disabled:opacity-50"
                  >
                    {confirmingPaymentId === payment.id ? 'Confirming…' : 'Confirm Paybill'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

PaymentTracker.propTypes = {
  payments: PropTypes.array.isRequired,
  onConfirmPaybill: PropTypes.func,
  confirmingPaymentId: PropTypes.string,
};
