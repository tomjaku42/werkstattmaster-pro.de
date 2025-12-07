import React from 'react';
import { Printer } from 'lucide-react';
import { Invoice, Order } from '../types';

interface InvoicesProps {
  invoices: Invoice[];
  orders: Order[];
  setSelectedInvoice: (invoice: { invoice: Invoice; order: Order } | null) => void;
}

export const Invoices: React.FC<InvoicesProps> = ({ invoices, orders, setSelectedInvoice }) => {
  const ordersById = React.useMemo(() => {
    const map = new Map<string, Order>();
    for (const order of orders) {
      map.set(order.id, order);
    }
    return map;
  }, [orders]);

  return (
    <div className="bg-slate-900 rounded-xl shadow-lg border border-slate-800 overflow-hidden">
       <table className="w-full text-left">
        <thead className="bg-slate-950 border-b border-slate-800">
          <tr>
            <th className="px-6 py-4 font-semibold text-slate-400 text-sm">Nr.</th>
            <th className="px-6 py-4 font-semibold text-slate-400 text-sm">Kunde</th>
            <th className="px-6 py-4 font-semibold text-slate-400 text-sm">Datum</th>
            <th className="px-6 py-4 font-semibold text-slate-400 text-sm text-right">Betrag (Brutto)</th>
            <th className="px-6 py-4 font-semibold text-slate-400 text-sm text-right">Aktion</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {invoices.map(inv => {
            const order = ordersById.get(inv.orderId);
            return (
              <tr key={inv.id} className="hover:bg-slate-800 transition">
                <td className="px-6 py-4 font-mono text-sm text-slate-500">{inv.invoiceNumber}</td>
                <td className="px-6 py-4 font-medium text-slate-200">{inv.customerSnapshot.company || inv.customerSnapshot.lastName}</td>
                <td className="px-6 py-4 text-slate-400 text-sm">{new Date(inv.date).toLocaleDateString()}</td>
                <td className="px-6 py-4 text-right font-bold text-white">
                  {new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(inv.total)}
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => order && setSelectedInvoice({invoice: inv, order: order})}
                    className="text-cyan-400 hover:bg-cyan-900/20 p-2 rounded-full transition"
                  >
                    <Printer size={18} />
                  </button>
                </td>
              </tr>
            );
          })}
          {invoices.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center py-8 text-slate-600">Keine Rechnungen vorhanden.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};