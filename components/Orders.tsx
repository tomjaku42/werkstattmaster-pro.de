import React from 'react';
import {
  Search,
  Plus,
  Filter,
  ArrowUpDown,
  AlertCircle,
  Wrench,
  CheckCircle,
  FileText,
  Car,
  Users,
  Clock,
  Package,
  Edit2,
} from 'lucide-react';
import { Order, OrderStatus } from '../types';

interface OrdersProps {
  orders: Order[];
  orderFilterStatus: OrderStatus | 'ALL';
  setOrderFilterStatus: (status: OrderStatus | 'ALL') => void;
  orderSearchText: string;
  setOrderSearchText: (text: string) => void;
  orderSort: 'date_desc' | 'date_asc' | 'status';
  setOrderSort: (sort: 'date_desc' | 'date_asc' | 'status') => void;
  setIsCreatingOrder: (isCreating: boolean) => void;
  handleCreateInvoice: (orderId: string) => void;
  setIsEditingOrder: (orderId: string | null) => void;
  getVehicleName: (id: string) => string;
  getCustomerName: (id: string) => string;
}

export const Orders: React.FC<OrdersProps> = ({
  orders,
  orderFilterStatus,
  setOrderFilterStatus,
  orderSearchText,
  setOrderSearchText,
  orderSort,
  setOrderSort,
  setIsCreatingOrder,
  handleCreateInvoice,
  setIsEditingOrder,
  getVehicleName,
  getCustomerName,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-slate-900 p-4 rounded-xl shadow-lg border border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-1/3">
          <Search className="absolute left-3 top-2.5 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Suche (Kunde, Fahrzeug, Problem)..."
            className="pl-10 pr-4 py-2 border border-slate-700 bg-slate-800 rounded-lg w-full focus:ring-2 focus:ring-cyan-500 outline-none text-sm transition text-white placeholder-slate-500"
            value={orderSearchText}
            onChange={(e) => setOrderSearchText(e.target.value)}
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
          <div className="relative">
            <select
              className="appearance-none pl-9 pr-8 py-2 border border-slate-700 bg-slate-800 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 outline-none cursor-pointer text-slate-200"
              value={orderFilterStatus}
              onChange={(e) =>
                setOrderFilterStatus(e.target.value as any)
              }
            >
              <option value="ALL">Alle Status</option>
              {Object.values(OrderStatus).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <Filter
              size={16}
              className="absolute left-3 top-2.5 text-slate-500 pointer-events-none"
            />
          </div>

          <div className="relative">
            <select
              className="appearance-none pl-9 pr-8 py-2 border border-slate-700 bg-slate-800 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 outline-none cursor-pointer text-slate-200"
              value={orderSort}
              onChange={(e) => setOrderSort(e.target.value as any)}
            >
              <option value="date_desc">Neueste zuerst</option>
              <option value="date_asc">Älteste zuerst</option>
              <option value="status">Status</option>
            </select>
            <ArrowUpDown
              size={16}
              className="absolute left-3 top-2.5 text-slate-500 pointer-events-none"
            />
          </div>

          <button
            onClick={() => setIsCreatingOrder(true)}
            className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition shadow-lg shadow-cyan-900/20 ml-auto md:ml-2"
          >
            <Plus size={18} />
            <span className="hidden md:inline">Neuer Auftrag</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {orders.map((order) => {
          let statusColorClass = 'bg-slate-800 text-slate-400 border-slate-700';
          let StatusIcon = AlertCircle;
          let borderLeftClass = 'border-l-4 border-l-slate-600';

          switch (order.status) {
            case OrderStatus.OPEN:
              statusColorClass =
                'bg-yellow-900/20 text-yellow-500 border-yellow-900/50';
              StatusIcon = AlertCircle;
              borderLeftClass = 'border-l-4 border-l-yellow-500';
              break;
            case OrderStatus.IN_PROGRESS:
              statusColorClass =
                'bg-blue-900/20 text-blue-400 border-blue-900/50';
              StatusIcon = Wrench;
              borderLeftClass = 'border-l-4 border-l-blue-500';
              break;
            case OrderStatus.COMPLETED:
              statusColorClass =
                'bg-emerald-900/20 text-emerald-400 border-emerald-900/50';
              StatusIcon = CheckCircle;
              borderLeftClass = 'border-l-4 border-l-emerald-500';
              break;
            case OrderStatus.INVOICED:
              statusColorClass =
                'bg-purple-900/20 text-purple-400 border-purple-900/50';
              StatusIcon = FileText;
              borderLeftClass = 'border-l-4 border-l-purple-500';
              break;
          }

          return (
            <div
              key={order.id}
              className={`bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-md hover:border-slate-700 transition relative ${borderLeftClass}`}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center space-x-3 mb-1">
                    <h3 className="text-lg font-bold text-white">
                      {order.description}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full font-bold border flex items-center gap-1 ${statusColorClass}`}
                    >
                      <StatusIcon size={12} />
                      {order.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 flex items-center space-x-2">
                    <Car size={14} className="text-slate-500" />
                    <span>{getVehicleName(order.vehicleId)}</span>
                    <span className="text-slate-600">|</span>
                    <Users size={14} className="text-slate-500" />
                    <span>{getCustomerName(order.customerId)}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Datum</p>
                  <p className="font-medium text-sm text-slate-300">
                    {new Date(order.date).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4 text-sm text-slate-300">
                {order.mechanic && (
                  <div className="flex items-center space-x-2 bg-slate-800 p-2 rounded border border-slate-700">
                    <Wrench size={14} className="text-slate-500" />
                    <span>
                      Mechaniker:{ ' '}
                      <span className="text-white">{order.mechanic}</span>
                    </span>
                  </div>
                )}
                {order.estimatedTime && (
                  <div className="flex items-center space-x-2 bg-slate-800 p-2 rounded border border-slate-700">
                    <Clock size={14} className="text-slate-500" />
                    <span>
                      Schätzung:{ ' '}
                      <span className="text-white">{order.estimatedTime}</span>
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-slate-950/50 rounded-lg p-3 mb-4 text-sm space-y-1 border border-slate-800">
                {order.workItems.length > 0 ? (
                  order.workItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center"
                    >
                      <div className="flex items-center">
                        {item.type === 'labor' ? (
                          <Wrench size={12} className="mr-1 text-slate-500" />
                        ) : (
                          <Package size={12} className="mr-1 text-slate-500" />
                        )}
                        <span className="text-slate-300">
                          {item.quantity}x {item.description}
                        </span>
                      </div>
                      <span className="font-medium text-slate-400">
                        {new Intl.NumberFormat('de-DE', {
                          style: 'currency',
                          currency: 'EUR',
                        }).format(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-600 italic">
                    Noch keine Positionen erfasst.
                  </p>
                )}
                {order.workItems.length > 0 && (
                  <div className="border-t border-slate-800 mt-2 pt-2 flex justify-between font-bold text-white">
                    <span>Summe (Netto)</span>
                    <span>
                      {new Intl.NumberFormat('de-DE', {
                        style: 'currency',
                        currency: 'EUR',
                      }).format(
                        order.workItems.reduce(
                          (s, i) => s + i.unitPrice * i.quantity,
                          0
                        )
                      )}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                <button
                  onClick={() => setIsEditingOrder(order.id)}
                  className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 transition"
                >
                  <Edit2 size={14} />
                  <span>Bearbeiten / Positionen</span>
                </button>

                {order.status === OrderStatus.COMPLETED && (
                  <button
                    onClick={() => handleCreateInvoice(order.id)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm px-4 py-2 rounded shadow-sm flex items-center space-x-2 transition"
                  >
                    <FileText size={16} />
                    <span>Rechnung erstellen</span>
                  </button>
                )}

                {order.status === OrderStatus.INVOICED && (
                  <span className="text-purple-400 font-medium text-sm flex items-center">
                    <CheckCircle size={16} className="mr-1" /> Abgerechnet
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {orders.length === 0 && (
          <div className="text-center py-12 bg-slate-900 rounded-xl border border-dashed border-slate-700">
            <FileText size={48} className="mx-auto text-slate-700 mb-4" />
            <p className="text-slate-500 font-medium">
              Keine Aufträge gefunden, die den Kriterien entsprechen.
            </p>
            <button
              onClick={() => {
                setOrderFilterStatus('ALL');
                setOrderSearchText('');
              }}
              className="mt-2 text-cyan-400 hover:underline text-sm"
            >
              Filter zurücksetzen
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
