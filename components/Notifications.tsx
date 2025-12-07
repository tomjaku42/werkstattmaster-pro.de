import React from 'react';
import { CheckCircle, AlertTriangle, AlertCircle, Mail } from 'lucide-react';
import { Vehicle } from '../types';

interface NotificationsProps {
  dueVehicles: Vehicle[];
  prepareHUReminder: (vehicle: Vehicle) => void;
  getCustomerName: (id: string) => string;
  getNextHUDueDate: (vehicle: Vehicle) => Date;
}

export const Notifications: React.FC<NotificationsProps> = ({
  dueVehicles,
  prepareHUReminder,
  getCustomerName,
  getNextHUDueDate,
}) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {dueVehicles.length === 0 ? (
        <div className="bg-slate-900 p-12 text-center rounded-xl border border-slate-800 shadow-lg">
          <div className="bg-emerald-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-900/50">
            <CheckCircle size={32} className="text-emerald-500" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Alles erledigt!</h3>
          <p className="text-slate-400">
            Es liegen keine aktuellen Warnungen oder fälligen Aufgaben vor.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-amber-950/40 border-l-4 border-amber-500 p-4 mb-6 rounded-r-lg flex justify-between items-center shadow-lg">
            <div className="flex items-center">
              <AlertTriangle className="text-amber-500 mr-3" />
              <div>
                <p className="font-bold text-amber-500">
                  Achtung: {dueVehicles.length} Fahrzeuge erfordern
                  Aufmerksamkeit.
                </p>
                <p className="text-sm text-amber-200/70">
                  Die gesetzliche Hauptuntersuchung ist bald fällig oder
                  bereits überfällig.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {dueVehicles.map((v) => {
              const dueDate = getNextHUDueDate(v);
              const isOverdue = dueDate < new Date();

              return (
                <div
                  key={v.id}
                  className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg hover:border-slate-700 transition flex flex-col md:flex-row justify-between items-center"
                >
                  <div className="flex items-start space-x-4 mb-4 md:mb-0 w-full md:w-auto">
                    <div
                      className={`p-3 rounded-lg flex-shrink-0 ${
                        isOverdue
                          ? 'bg-red-900/30 text-red-500'
                          : 'bg-amber-900/30 text-amber-500'
                      }`}
                    >
                      <AlertCircle size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-white flex items-center">
                        {v.make} {v.model}
                        <span className="ml-2 px-2 py-0.5 bg-slate-800 text-slate-300 text-xs rounded font-mono border border-slate-700">
                          {v.licensePlate}
                        </span>
                      </h4>
                      <p className="text-slate-400 text-sm mt-1">
                        Kunde: {getCustomerName(v.customerId)}
                      </p>
                      <div className="mt-2 flex items-center space-x-4 text-sm">
                        <span
                          className={`font-semibold ${
                            isOverdue
                              ? 'text-red-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {isOverdue ? 'Überfällig seit:' : 'Fällig am:'}{' '}
                          {dueDate.toLocaleDateString('de-DE')}
                        </span>
                        <span className="text-slate-600">|</span>
                        <span className="text-slate-500">
                          Letzte HU:{' '}
                          {new Date(
                            v.lastInspectionDate || ''
                          ).toLocaleDateString('de-DE')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => prepareHUReminder(v)}
                    className="w-full md:w-auto px-6 py-3 bg-cyan-600/10 text-cyan-400 hover:bg-cyan-600/20 border border-cyan-800 hover:border-cyan-600 rounded-lg font-medium flex items-center justify-center transition shadow-sm"
                  >
                    <Mail size={18} className="mr-2" />
                    Erinnerung senden
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
