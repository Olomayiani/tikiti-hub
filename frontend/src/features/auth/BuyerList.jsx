import PropTypes from 'prop-types';

export default function BuyerList({ buyers }) {
  return (
    <div className="glass rounded-2xl p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="terminal-label">TICKET HOLDERS</p>
          <h2 className="text-xl md:text-2xl font-bold font-[family-name:var(--font-space)]">Buyer Directory</h2>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-mono font-bold">
          {buyers.length} TOTAL
        </span>
      </div>

      {buyers.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-white/50 font-mono text-sm">No tickets sold yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-mono text-white/50 border-b border-white/10">
                <th className="pb-3 pr-4">BUYER NAME</th>
                <th className="pb-3 pr-4">EMAIL</th>
                <th className="pb-3 pr-4">EVENT</th>
                <th className="pb-3 pr-4">PAYMENT</th>
                <th className="pb-3">STATUS</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {buyers.map((buyer) => (
                <tr key={buyer.ticketCode} className="border-b border-white/5 hover:bg-white/5 transition">
                  <td className="py-3 pr-4 font-semibold text-white">{buyer.name}</td>
                  <td className="py-3 pr-4 text-white/70">{buyer.email}</td>
                  <td className="py-3 pr-4 text-white/70">{buyer.eventTitle}</td>
                  <td className="py-3 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      buyer.method === 'mpesa' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {(buyer.method || 'unknown').toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className={`flex items-center gap-1.5 ${buyer.status === 'ACTIVE' ? 'text-emerald-400' : 'text-amber-300'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${buyer.status === 'ACTIVE' ? 'bg-emerald-400' : 'bg-amber-300'}`}></span> {buyer.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
BuyerList.propTypes = { buyers: PropTypes.array.isRequired };
