import React from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { Customer } from '../types';

interface CustomersProps {
  customers: Customer[];
  setIsCreatingCustomer: (isCreating: boolean) => void;
}

export const Customers: React.FC<CustomersProps> = ({ customers, setIsCreatingCustomer }) => {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button 
          onClick={() => setIsCreatingCustomer(true)}
          className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition shadow-lg shadow-cyan-900/20"
        >
          <Plus size={18} />
          <span>Neuer Kunde</span>
        </button>
      </div>
      <div className="bg-slate-900 rounded-xl shadow-lg border border-slate-800 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-950 border-b border-slate-800">
            <tr>
              <th className="px-6 py-4 font-semibold text-slate-400 text-sm">Name / Firma</th>
              <th className="px-6 py-4 font-semibold text-slate-400 text-sm">Kontakt</th>
              <th className="px-6 py-4 font-semibold text-slate-400 text-sm">Ort</th>
              <th className="px-6 py-4 font-semibold text-slate-400 text-sm text-right">Aktionen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {customers.map(c => (
              <tr key={c.id} className="hover:bg-slate-800 transition">
                <td className="px-6 py-4">
                  <p className="font-bold text-slate-200">{c.company || `${c.firstName} ${c.lastName}`}</p>
                  {c.company && <p className="text-xs text-slate-500">{c.firstName} {c.lastName}</p>}
                </td>
                <td className="px-6 py-4 text-sm">
                  <p className="text-slate-300">{c.phone}</p>
                  <p className="text-cyan-400">{c.email}</p>
                </td>
                <td className="px-6 py-4 text-sm text-slate-400">
                  {c.zip} {c.city}
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="text-slate-500 hover:text-cyan-400"><Edit2 size={18} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};