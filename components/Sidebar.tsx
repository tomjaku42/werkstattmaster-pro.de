import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Car, 
  Wrench, 
  FileText, 
  Bell,
  Calendar as CalendarIcon,
  Printer
} from 'lucide-react';
import { Tab } from '../types';

interface SidebarItemProps {
  tab: Tab;
  icon: React.ElementType;
  label: string;
  count?: number;
  activeTab: Tab;
  onClick: (tab: Tab) => void;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ tab, icon: Icon, label, count, activeTab, onClick }) => (
  <button
    onClick={() => onClick(tab)}
    className={`w-full flex items-center justify-between px-6 py-4 transition-colors border-l-4 ${
      activeTab === tab 
        ? 'bg-cyan-950/30 text-cyan-400 border-cyan-500' 
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border-transparent'
    }`}
  >
    <div className="flex items-center space-x-3">
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </div>
    {count !== undefined && count > 0 && (
       <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${activeTab === tab ? 'bg-cyan-900 text-cyan-200' : 'bg-red-600/90 text-white'}`}>
          {count}
       </span>
    )}
  </button>
);

interface SidebarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  dueVehiclesCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, dueVehiclesCount }) => {
  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex-shrink-0 no-print flex flex-col">
      <div className="p-6 flex items-center space-x-3 border-b border-slate-800">
        <div className="bg-cyan-600 p-2 rounded-lg shadow-lg shadow-cyan-900/50">
          <Wrench className="text-white" size={24} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Werkstatt<span className="text-cyan-400">Pro</span></h1>
          <p className="text-xs text-slate-400">Meisterbetrieb</p>
        </div>
      </div>
      
      <nav className="flex-1 mt-6">
        <SidebarItem tab="dashboard" icon={LayoutDashboard} label="Übersicht" activeTab={activeTab} onClick={setActiveTab} />
        <SidebarItem tab="notifications" icon={Bell} label="Center" count={dueVehiclesCount} activeTab={activeTab} onClick={setActiveTab} />
        <SidebarItem tab="appointments" icon={CalendarIcon} label="Termine" activeTab={activeTab} onClick={setActiveTab} />
        <SidebarItem tab="customers" icon={Users} label="Kunden" activeTab={activeTab} onClick={setActiveTab} />
        <SidebarItem tab="vehicles" icon={Car} label="Fahrzeuge" activeTab={activeTab} onClick={setActiveTab} />
        <SidebarItem tab="orders" icon={FileText} label="Aufträge" activeTab={activeTab} onClick={setActiveTab} />
        <SidebarItem tab="invoices" icon={Printer} label="Rechnungen" activeTab={activeTab} onClick={setActiveTab} />
      </nav>

      <div className="p-4 text-xs text-slate-600 text-center">
        v1.5.0 Dark Edition &copy; 2024
      </div>
    </aside>
  );
};