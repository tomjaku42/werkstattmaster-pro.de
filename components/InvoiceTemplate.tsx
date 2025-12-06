import React from 'react';
import { Invoice, Order, WorkItem } from '../types';

interface InvoiceTemplateProps {
  invoice: Invoice;
  order: Order;
  onClose: () => void;
}

export const InvoiceTemplate: React.FC<InvoiceTemplateProps> = ({ invoice, order, onClose }) => {
  
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('de-DE');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm overflow-auto flex justify-center">
      {/* Toolbar - Hidden on Print */}
      <div className="no-print fixed top-0 left-0 right-0 bg-slate-900 border-b border-slate-800 text-white p-4 flex justify-between items-center shadow-lg z-50">
        <div>
          <h2 className="font-bold text-lg flex items-center gap-2">
            <span className="w-3 h-3 bg-cyan-500 rounded-full"></span>
            Rechnungsvorschau
          </h2>
        </div>
        <div className="space-x-4">
          <button 
            onClick={onClose}
            className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            Schließen
          </button>
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition shadow-lg shadow-cyan-900/50"
          >
            Drucken
          </button>
        </div>
      </div>

      {/* DIN A4 Paper Simulation */}
      {/* Note: Kept strictly white/black for print realism */}
      <div className="mt-24 mb-10 bg-white w-[210mm] min-h-[297mm] p-[20mm] shadow-2xl print:shadow-none print:m-0 print:w-full print:h-full text-sm leading-relaxed text-gray-800 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b-2 border-gray-200 pb-8 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Kfz-Meisterbetrieb Müller</h1>
            <p className="text-gray-500">Ihr Partner für Mobilität</p>
            <div className="mt-4 text-xs text-gray-500">
              <p>Musterstraße 12</p>
              <p>12345 Musterstadt</p>
              <p>Tel: 01234 / 56789</p>
              <p>info@werkstatt-mueller.de</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">RECHNUNG</h2>
            <table className="ml-auto text-right text-xs">
              <tbody>
                <tr>
                  <td className="pr-4 font-semibold text-gray-600">Rechnungs-Nr.:</td>
                  <td>{invoice.invoiceNumber}</td>
                </tr>
                <tr>
                  <td className="pr-4 font-semibold text-gray-600">Datum:</td>
                  <td>{formatDate(invoice.date)}</td>
                </tr>
                <tr>
                  <td className="pr-4 font-semibold text-gray-600">Leistungsdatum:</td>
                  <td>{formatDate(order.date)}</td>
                </tr>
                <tr>
                  <td className="pr-4 font-semibold text-gray-600">Kunden-Nr.:</td>
                  <td>{invoice.customerSnapshot.id.slice(0, 8).toUpperCase()}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer & Vehicle Info */}
        <div className="flex justify-between mb-12">
          <div className="w-1/2">
            <p className="text-xs font-bold text-gray-400 mb-1 border-b border-gray-200 w-2/3 pb-1">Empfänger</p>
            <div className="mt-2">
              {invoice.customerSnapshot.company && <p className="font-bold">{invoice.customerSnapshot.company}</p>}
              <p>{invoice.customerSnapshot.firstName} {invoice.customerSnapshot.lastName}</p>
              <p>{invoice.customerSnapshot.street}</p>
              <p>{invoice.customerSnapshot.zip} {invoice.customerSnapshot.city}</p>
            </div>
          </div>
          <div className="w-1/3 bg-gray-50 p-4 rounded border border-gray-100">
            <p className="text-xs font-bold text-gray-400 mb-2">Fahrzeugdaten</p>
            <p><span className="font-semibold">Fahrzeug:</span> {invoice.vehicleSnapshot.make} {invoice.vehicleSnapshot.model}</p>
            <p><span className="font-semibold">Kennzeichen:</span> {invoice.vehicleSnapshot.licensePlate}</p>
            <p><span className="font-semibold">FIN:</span> {invoice.vehicleSnapshot.vin}</p>
            <p><span className="font-semibold">KM-Stand:</span> {invoice.vehicleSnapshot.mileage.toLocaleString()} km</p>
          </div>
        </div>

        {/* Subject */}
        <div className="mb-6">
          <h3 className="font-bold text-lg">Rechnung zum Auftrag {order.id.slice(0,8).toUpperCase()}</h3>
          <p className="text-gray-600 mt-1">{order.description}</p>
        </div>

        {/* Line Items Table */}
        <table className="w-full mb-8">
          <thead>
            <tr className="border-b-2 border-gray-800 text-left text-xs uppercase tracking-wide font-semibold text-gray-600">
              <th className="py-2 text-left w-12">Pos.</th>
              <th className="py-2 text-left w-24">Art</th>
              <th className="py-2 text-left">Beschreibung</th>
              <th className="py-2 text-right w-24">Menge</th>
              <th className="py-2 text-right w-32">Einzelpreis</th>
              <th className="py-2 text-right w-32">Gesamt</th>
            </tr>
          </thead>
          <tbody>
            {order.workItems.map((item, index) => (
              <tr key={item.id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="py-3 text-gray-500">{index + 1}</td>
                <td className="py-3 text-sm">{item.type === 'labor' ? 'Arbeitslohn' : 'Material'}</td>
                <td className="py-3">
                  <p className="font-medium">{item.description}</p>
                </td>
                <td className="py-3 text-right">{item.quantity}</td>
                <td className="py-3 text-right">{formatCurrency(item.unitPrice)}</td>
                <td className="py-3 text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end mb-12">
          <div className="w-1/2 md:w-1/3">
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-600">Netto Summe:</span>
              <span className="font-medium">{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-600">MwSt. 19%:</span>
              <span className="font-medium">{formatCurrency(invoice.taxAmount)}</span>
            </div>
            <div className="flex justify-between py-4 text-lg font-bold text-slate-900">
              <span>Rechnungsbetrag:</span>
              <span>{formatCurrency(invoice.total)}</span>
            </div>
          </div>
        </div>

        {/* Payment Terms */}
        <div className="mb-12 text-sm text-gray-600">
          <p className="mb-2">Zahlbar sofort ohne Abzug.</p>
          <p>Bitte geben Sie bei der Überweisung die Rechnungsnummer <strong>{invoice.invoiceNumber}</strong> an.</p>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-8 border-t border-gray-200 text-xs text-gray-400 flex justify-between">
          <div>
            <p className="font-bold text-gray-600">Bankverbindung</p>
            <p>Musterbank AG</p>
            <p>IBAN: DE12 3456 7890 1234 5678 90</p>
            <p>BIC: MARKDEF1XXX</p>
          </div>
          <div>
            <p className="font-bold text-gray-600">Steuernummer</p>
            <p>123/456/7890</p>
            <p>USt-IdNr.: DE 123 456 789</p>
          </div>
          <div>
            <p className="font-bold text-gray-600">Gerichtsstand</p>
            <p>Amtsgericht Musterstadt</p>
          </div>
        </div>

      </div>
    </div>
  );
};