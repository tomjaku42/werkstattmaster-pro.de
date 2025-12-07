import React from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  List,
  Users,
  Car,
  ArrowRight,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { Appointment, Customer, Vehicle } from '../types';

interface AppointmentsProps {
  appointments: Appointment[];
  customers: Customer[];
  vehicles: Vehicle[];
  calendarView: 'month' | 'week' | 'day' | 'list';
  setCalendarView: (view: 'month' | 'week' | 'day' | 'list') => void;
  currentDate: Date;
  prevPeriod: () => void;
  nextPeriod: () => void;
  goToToday: () => void;
  setIsCreatingAppointment: (isCreating: boolean) => void;
  setNewAppointmentData: (data: Partial<Appointment>) => void;
  convertAppointmentToOrder: (id: string) => void;
  getCustomerName: (id: string) => string;
  getVehicleName: (id: string) => string;
}

export const Appointments: React.FC<AppointmentsProps> = ({
  appointments,
  calendarView,
  setCalendarView,
  currentDate,
  prevPeriod,
  nextPeriod,
  goToToday,
  setIsCreatingAppointment,
  setNewAppointmentData,
  convertAppointmentToOrder,
  getCustomerName,
  getVehicleName,
}) => {
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const startDay = (firstDayOfMonth + 6) % 7;

    const days: (Date | null)[] = [];
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const getWeekDays = (date: Date) => {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const getAppointmentsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return appointments
      .filter((a) => a.date === dateStr)
      .sort((a, b) => a.time.localeCompare(b.time));
  };

  const renderAppointmentCard = (apt: Appointment, compact: boolean = false) => {
    let bgClass = 'bg-cyan-900/40 border-cyan-800 text-cyan-200';
    if (apt.status === 'converted')
      bgClass =
        'bg-slate-800/60 border-slate-700 text-slate-500 line-through opacity-70';
    if (apt.status === 'cancelled')
      bgClass = 'bg-red-900/40 border-red-800 text-red-300';
    if (apt.status === 'pending_customer_response')
      bgClass = 'bg-amber-900/40 border-amber-800 text-amber-300';

    return (
      <div
        key={apt.id}
        className={`mb-1 p-1 rounded border text-xs cursor-pointer hover:opacity-80 truncate ${bgClass} ${
          compact ? 'text-[10px]' : ''
        }`}
        title={`${apt.time} - ${apt.description}`}
      >
        <span className="font-bold mr-1 text-inherit">{apt.time}</span>
        <span className="text-inherit">{apt.description}</span>
        {!compact && (
          <div className="text-[10px] opacity-75 truncate text-inherit">
            {getCustomerName(apt.customerId)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center bg-slate-900 p-4 rounded-xl shadow-lg border border-slate-800">
        <div className="flex items-center space-x-4 mb-4 md:mb-0">
          <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
            <button
              onClick={prevPeriod}
              className="p-1 hover:bg-slate-700 rounded text-slate-300 transition"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={goToToday}
              className="px-3 text-sm font-bold text-slate-300 hover:text-cyan-400 transition"
            >
              Heute
            </button>
            <button
              onClick={nextPeriod}
              className="p-1 hover:bg-slate-700 rounded text-slate-300 transition"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <h3 className="text-lg font-bold text-white tracking-wide">
            {calendarView === 'month' &&
              currentDate.toLocaleDateString('de-DE', {
                month: 'long',
                year: 'numeric',
              })}
            {calendarView === 'week' &&
              `KW ${
                Math.ceil((currentDate.getDate() - currentDate.getDay() + 1) / 7)
              } - ${currentDate.getFullYear()}`}
            {calendarView === 'day' &&
              currentDate.toLocaleDateString('de-DE', { dateStyle: 'full' })}
            {calendarView === 'list' && 'Terminliste'}
          </h3>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center bg-slate-800 rounded-lg p-1 text-sm border border-slate-700">
            <button
              onClick={() => setCalendarView('month')}
              className={`px-3 py-1 rounded transition ${
                calendarView === 'month'
                  ? 'bg-slate-700 shadow-sm font-bold text-cyan-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Monat
            </button>
            <button
              onClick={() => setCalendarView('week')}
              className={`px-3 py-1 rounded transition ${
                calendarView === 'week'
                  ? 'bg-slate-700 shadow-sm font-bold text-cyan-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Woche
            </button>
            <button
              onClick={() => setCalendarView('day')}
              className={`px-3 py-1 rounded transition ${
                calendarView === 'day'
                  ? 'bg-slate-700 shadow-sm font-bold text-cyan-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tag
            </button>
            <button
              onClick={() => setCalendarView('list')}
              className={`px-2 py-1 rounded transition ${
                calendarView === 'list'
                  ? 'bg-slate-700 shadow-sm text-cyan-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Liste"
            >
              <List size={16} />
            </button>
          </div>
          <button
            onClick={() => setIsCreatingAppointment(true)}
            className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition shadow-lg shadow-cyan-900/20"
          >
            <Plus size={18} />
            <span>Neu</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900 rounded-xl shadow-lg border border-slate-800 overflow-hidden min-h-[500px]">
        {calendarView === 'month' && (
          <div className="h-full flex flex-col">
            <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950">
              {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
                <div
                  key={d}
                  className="py-2 text-center text-xs font-semibold text-slate-500 uppercase"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 flex-1 auto-rows-fr bg-slate-900">
              {getDaysInMonth(currentDate).map((date, idx) => (
                <div
                  key={idx}
                  className={`min-h-[100px] border-b border-r border-slate-800 p-2 relative transition hover:bg-slate-800/80 ${
                    !date ? 'bg-slate-950/30' : ''
                  }`}
                >
                  {date && (
                    <>
                      <div
                        className={`text-xs font-bold mb-1 ${
                          date.toDateString() === new Date().toDateString()
                            ? 'text-cyan-400 bg-cyan-900/30 w-6 h-6 flex items-center justify-center rounded-full border border-cyan-800'
                            : 'text-slate-500'
                        }`}
                      >
                        {date.getDate()}
                      </div>
                      <div className="space-y-1 overflow-y-auto max-h-[80px]">
                        {getAppointmentsForDate(date).map((apt) =>
                          renderAppointmentCard(apt, true)
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {calendarView === 'week' && (
          <div className="h-full flex flex-col">
            <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950">
              {getWeekDays(currentDate).map((d) => (
                <div
                  key={d.toISOString()}
                  className={`py-2 text-center border-r border-slate-800 last:border-0 ${
                    d.toDateString() === new Date().toDateString()
                      ? 'bg-slate-900'
                      : ''
                  }`}
                >
                  <div className="text-xs text-slate-500 uppercase">
                    {d.toLocaleDateString('de-DE', { weekday: 'short' })}
                  </div>
                  <div
                    className={`font-bold ${
                      d.toDateString() === new Date().toDateString()
                        ? 'text-cyan-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {d.getDate()}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 flex-1 bg-slate-900 divide-x divide-slate-800 min-h-[500px]">
              {getWeekDays(currentDate).map((d) => (
                <div key={d.toISOString()} className="p-2 space-y-2">
                  {getAppointmentsForDate(d).map((apt) =>
                    renderAppointmentCard(apt)
                  )}
                  {getAppointmentsForDate(d).length === 0 && (
                    <div className="h-full flex items-center justify-center text-slate-800 text-xs">
                      <Plus
                        size={16}
                        className="opacity-0 hover:opacity-100 cursor-pointer text-slate-600"
                        onClick={() => {
                          setIsCreatingAppointment(true);
                          setNewAppointmentData({ date: d.toISOString().split('T')[0] });
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {calendarView === 'day' && (
          <div className="flex">
            <div className="w-16 border-r border-slate-800 bg-slate-950 flex-shrink-0">
              {Array.from({ length: 11 }, (_, i) => i + 8).map((hour) => (
                <div
                  key={hour}
                  className="h-20 border-b border-slate-800 text-right pr-2 pt-2 text-xs text-slate-500 font-mono"
                >
                  {hour}:00
                </div>
              ))}
            </div>
            <div className="flex-1 relative bg-slate-900">
              {Array.from({ length: 11 }, (_, i) => i + 8).map((hour) => (
                <div
                  key={hour}
                  className="h-20 border-b border-slate-800/50"
                ></div>
              ))}
              {getAppointmentsForDate(currentDate).map((apt) => {
                const hour = parseInt(apt.time.split(':')[0]);
                const minutes = parseInt(apt.time.split(':')[1]);
                const top = (hour - 8) * 80 + (minutes / 60) * 80;

                return (
                  <div
                    key={apt.id}
                    className="absolute left-2 right-2 bg-cyan-900/60 border-l-4 border-cyan-500 p-2 rounded shadow-lg cursor-pointer hover:brightness-110"
                    style={{ top: `${top}px`, height: '70px' }}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-cyan-100 text-sm">
                        {apt.time} - {apt.description}
                      </span>
                      {apt.status === 'pending_customer_response' && (
                        <AlertCircle size={14} className="text-amber-400" />
                      )}
                    </div>
                    <p className="text-xs text-cyan-300/80">
                      {getCustomerName(apt.customerId)} |{' '}
                      {getVehicleName(apt.vehicleId)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {calendarView === 'list' && (
          <div className="divide-y divide-slate-800">
            {appointments
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((apt) => (
                <div
                  key={apt.id}
                  className="p-4 hover:bg-slate-800/50 transition flex items-center justify-between"
                >
                  <div className="flex items-center space-x-6">
                    <div className="text-center w-16 bg-slate-800 rounded-lg p-2 border border-slate-700">
                      <div className="text-xs text-slate-500 uppercase font-bold">
                        {new Date(apt.date).toLocaleDateString('de-DE', {
                          month: 'short',
                        })}
                      </div>
                      <div className="text-xl font-bold text-white">
                        {new Date(apt.date).getDate()}
                      </div>
                      <div className="text-xs text-slate-400">{apt.time}</div>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-200 text-lg">
                        {apt.description}
                      </h4>
                      <div className="flex items-center space-x-3 text-sm text-slate-500 mt-1">
                        <span className="flex items-center">
                          <Users size={14} className="mr-1" />{' '}
                          {getCustomerName(apt.customerId)}
                        </span>
                        <span className="flex items-center">
                          <Car size={14} className="mr-1" />{' '}
                          {getVehicleName(apt.vehicleId)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {apt.status === 'scheduled' && (
                      <button
                        onClick={() => convertAppointmentToOrder(apt.id)}
                        className="px-3 py-1 bg-emerald-900/30 text-emerald-400 border border-emerald-800 rounded-md text-sm font-medium hover:bg-emerald-900/50 flex items-center"
                      >
                        <ArrowRight size={14} className="mr-1" /> Auftrag anlegen
                      </button>
                    )}
                    {apt.status === 'converted' && (
                      <span className="px-3 py-1 bg-slate-800 text-slate-500 rounded-md text-sm font-medium">
                        Auftrag erstellt
                      </span>
                    )}
                    {apt.status === 'cancelled' && (
                      <span className="px-3 py-1 bg-red-900/20 text-red-500 rounded-md text-sm font-medium">
                        Storniert
                      </span>
                    )}
                    {apt.status === 'pending_customer_response' && (
                      <span className="px-3 py-1 bg-amber-900/20 text-amber-500 border border-amber-800/50 rounded-md text-sm font-medium flex items-center">
                        <Clock size={14} className="mr-1" /> Wartet auf Antwort
                      </span>
                    )}
                  </div>
                </div>
              ))}
            {appointments.length === 0 && (
              <div className="p-8 text-center text-slate-600">
                Keine Termine geplant.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
