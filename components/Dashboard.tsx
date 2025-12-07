
import React from 'react';
import { FileText, Calendar as CalendarIcon, CheckCircle, AlertCircle } from 'lucide-react';
import { Order, OrderStatus, Appointment, Invoice } from '../types';

interface DashboardProps {
  orders: Order[];
  appointments: Appointment[];
  invoices: Invoice[];
  dueVehiclesCount: number;
  onNavigate: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  orders,
  appointments,
  invoices,
  dueVehiclesCount,
  onNavigate,
}) => {
  const openOrdersCount = orders.filter(
    (o) => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.INVOICED
  ).length;

  const todayAppointmentsCount = appointments.filter(
    (a) => a.date === new Date().toISOString().split('T')[0]
  ).length;

  const monthlyRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-slate-400">Offene Aufträge</p>
            <h3 className="text-3xl font-bold text-white mt-2">{openOrdersCount}</h3>
          </div>
          <div className="p-3 bg-blue-900/30 rounded-lg text-blue-400">
            <FileText size={24} />
          </div>
        </div>
      </div>
      <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-slate-400">Termine Heute</p>
            <h3 className="text-3xl font-bold text-white mt-2">{todayAppointmentsCount}</h3>
          </div>
          <div className="p-3 bg-purple-900/30 rounded-lg text-purple-400">
            <CalendarIcon size={24} />
          </div>
        </div>
      </div>
      <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-slate-400">Umsatz diesen Monat</p>
            <h3 className="text-3xl font-bold text-white mt-2">
              {new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(
                monthlyRevenue
              )}
            </h3>
          </div>
          <div className="p-3 bg-emerald-900/30 rounded-lg text-emerald-400">
            <CheckCircle size={24} />
          </div>
        </div>
      </div>
      <div
        className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800 cursor-pointer hover:bg-slate-800 transition"
        onClick={() => onNavigate('notifications')}
      >
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-slate-400">Benachrichtigungen</p>
            <h3 className={`text-3xl font-bold mt-2 ${dueVehiclesCount > 0 ? 'text-red-400' : 'text-white'}`}>
              {dueVehiclesCount}
            </h3>
          </div>
          <div className="p-3 bg-amber-900/30 rounded-lg text-amber-400">
            <AlertCircle size={24} />
          </div>
        </div>
      </div>
    </div>
  );
};
