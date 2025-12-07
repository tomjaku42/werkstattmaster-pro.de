import React from 'react';
import { Bell } from 'lucide-react';
import { Tab } from '../types';

interface HeaderProps {
  activeTab: Tab;
  dueVehiclesCount: number;
  onNavigate: (tab: Tab) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, dueVehiclesCount, onNavigate }) => {
  const tabTitles: Record<Tab, string> = {
    dashboard: 'Werkstatt Übersicht',
    notifications: 'Benachrichtigungs-Center',
    customers: 'Kundenverwaltung',
    vehicles: 'Fahrzeugbestand',
    appointments: 'Terminplanung',
    orders: 'Auftragsmanagement',
    invoices: 'Rechnungsarchiv',
  };

  return (
    <header className="flex justify-between items-center mb-8 no-print">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          {tabTitles[activeTab]}
        </h2>
        <p className="text-slate-400 text-sm mt-1">Willkommen zurück, Meister.</p>
      </div>
      <div className="flex items-center space-x-4">
         <div className="relative cursor-pointer" onClick={() => onNavigate('notifications')}>
            <Bell className="text-slate-400 hover:text-cyan-400 transition" size={20} />
            {dueVehiclesCount > 0 && (
               <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full animate-pulse shadow-sm">
                  {dueVehiclesCount}
               </span>
            )}
         </div>
        <div className="bg-slate-900 px-4 py-2 rounded-full shadow-sm border border-slate-800 flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>
          <span className="text-sm font-medium text-slate-300">System Online</span>
        </div>
      </div>
    </header>
  );
};