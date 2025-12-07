import React from 'react';
import { Plus, Car, History } from 'lucide-react';
import { Vehicle } from '../types';

interface VehiclesProps {
  vehicles: Vehicle[];
  setIsCreatingVehicle: (isCreating: boolean) => void;
  setSelectedVehicleHistory: (vehicle: Vehicle | null) => void;
  getCustomerName: (id: string) => string;
  isHUDueSoon: (vehicle: Vehicle) => boolean;
  getNextHUDueDate: (vehicle: Vehicle) => Date;
}

export const Vehicles: React.FC<VehiclesProps> = ({
  vehicles,
  setIsCreatingVehicle,
  setSelectedVehicleHistory,
  getCustomerName,
  isHUDueSoon,
  getNextHUDueDate,
}) => {
  return (
    <div className="space-y-6">
       <div className="flex justify-end">
         <button 
            onClick={() => setIsCreatingVehicle(true)}
            className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition shadow-lg shadow-cyan-900/20"
         >
            <Plus size={18} />
            <span>Neues Fahrzeug</span>
         </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
         {vehicles.map(v => (
            <div key={v.id} className="bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-lg hover:shadow-cyan-900/10 hover:border-slate-700 transition">
               <div className="flex justify-between items-start mb-4">
                  <div>
                     <h3 className="text-lg font-bold text-white">{v.make} {v.model}</h3>
                     <span className="bg-slate-800 text-slate-300 border border-slate-700 text-xs font-mono px-2 py-1 rounded">{v.licensePlate}</span>
                  </div>
                  <Car className="text-slate-600" size={24} />
               </div>
               <div className="space-y-2 text-sm text-slate-400 mb-4">
                  <p className="flex justify-between"><span>Besitzer:</span> <span className="font-medium text-slate-200">{getCustomerName(v.customerId)}</span></p>
                  <p className="flex justify-between"><span>FIN:</span> <span className="text-slate-500 font-mono">{v.vin}</span></p>
                  <p className="flex justify-between"><span>KM-Stand:</span> <span>{v.mileage.toLocaleString()} km</span></p>
                  <p className="flex justify-between"><span>Baujahr:</span> <span>{v.year}</span></p>
                  <p className="flex justify-between items-center pt-2 border-t border-slate-800 mt-2">
                     <span>Nächste HU:</span> 
                     <span className={`font-bold ${isHUDueSoon(v) ? 'text-red-400' : 'text-emerald-400'}`}>
                        {getNextHUDueDate(v).toLocaleDateString()}
                     </span>
                  </p>
               </div>
               <div className="mt-4 pt-4 border-t border-slate-800">
                  <button 
                     onClick={() => setSelectedVehicleHistory(v)}
                     className="w-full py-2 flex items-center justify-center space-x-2 bg-slate-800 text-slate-300 hover:bg-cyan-900/30 hover:text-cyan-400 rounded-lg transition text-sm font-medium border border-transparent hover:border-cyan-800"
                  >
                     <History size={16} />
                     <span>Fahrzeugakte / Historie</span>
                  </button>
               </div>
            </div>
         ))}
      </div>
    </div>
  );
};