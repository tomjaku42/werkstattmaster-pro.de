import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Car, 
  Wrench, 
  FileText, 
  Plus, 
  Search, 
  Calendar as CalendarIcon,
  CheckCircle,
  Clock,
  AlertCircle,
  Trash2,
  Edit2,
  Printer,
  Sparkles,
  Save,
  X,
  ArrowRight,
  Package,
  Mail,
  Bell,
  AlertTriangle,
  RefreshCw,
  History,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Filter,
  ArrowUpDown
} from 'lucide-react';
import { Customer, Vehicle, Order, OrderStatus, WorkItem, Invoice, Tab, Appointment } from './types';
import { optimizeOrderDescription, suggestRepairAction, suggestWorkItems, SuggestedItem } from './services/geminiService';
import { InvoiceTemplate } from './components/InvoiceTemplate';

// --- MOCK DATA ---
const MOCK_CUSTOMERS: Customer[] = [
  { id: '1', firstName: 'Max', lastName: 'Mustermann', street: 'Hauptstr. 1', zip: '10115', city: 'Berlin', phone: '0151-1234567', email: 'max@example.com' },
  { id: '2', company: 'Lieferdienst Blitz', firstName: 'Hans', lastName: 'Schnell', street: 'Industrieweg 5', zip: '20095', city: 'Hamburg', phone: '040-998877', email: 'hans@blitz.de' },
];

const MOCK_VEHICLES: Vehicle[] = [
  { id: 'v1', customerId: '1', make: 'Volkswagen', model: 'Golf 7', licensePlate: 'B-MM 123', vin: 'WVWZZZAUZHP12345', mileage: 85000, year: 2018, lastInspectionDate: '2021-11-01' },
  { id: 'v2', customerId: '2', make: 'Ford', model: 'Transit', licensePlate: 'HH-LI 99', vin: 'WF0XXXTTGXGY12345', mileage: 120000, year: 2019, lastInspectionDate: '2022-05-15' },
  { id: 'v3', customerId: '1', make: 'Audi', model: 'A4 Avant', licensePlate: 'B-MM 124', vin: 'WAUZZZ8K0DA12345', mileage: 45000, year: 2021 }, // New car logic
];

const MOCK_APPOINTMENTS: Appointment[] = [
  { id: 'a1', customerId: '1', vehicleId: 'v1', date: '2023-11-15', time: '09:00', description: 'Winterreifen wechseln', status: 'scheduled' },
  { id: 'a2', customerId: '2', vehicleId: 'v2', date: '2023-11-16', time: '14:00', description: 'TÜV Vorbereitung', status: 'scheduled' },
  { id: 'a3', customerId: '1', vehicleId: 'v3', date: '2023-11-20', time: '10:00', description: 'HU Nachuntersuchung', status: 'pending_customer_response' }
];

const MOCK_ORDERS: Order[] = [
  { 
    id: 'o1', 
    customerId: '1', 
    vehicleId: 'v1', 
    date: '2023-10-25', 
    status: OrderStatus.COMPLETED, 
    description: 'Jahresinspektion und Ölwechsel', 
    mechanic: 'Meister Müller',
    estimatedTime: '2 Std',
    workItems: [
      { id: 'w1', description: 'Inspektion nach Herstellervorgabe', quantity: 1.5, unitPrice: 85.00, type: 'labor' },
      { id: 'w2', description: 'Motoröl 5W-30 Longlife', quantity: 4.5, unitPrice: 18.90, type: 'part' },
      { id: 'w3', description: 'Ölfilter', quantity: 1, unitPrice: 12.50, type: 'part' }
    ]
  },
  { 
    id: 'o2', 
    customerId: '2', 
    vehicleId: 'v2', 
    date: '2023-10-26', 
    status: OrderStatus.IN_PROGRESS, 
    description: 'Bremsen quietschen vorne rechts',
    mechanic: 'Azubi Jonas',
    estimatedTime: '1 Std',
    workItems: [] 
  },
];

// --- UTILS ---

const getNextHUDueDate = (vehicle: Vehicle): Date => {
  // Logic: 3 years for new cars (since first registration), then every 2 years from last inspection
  if (vehicle.lastInspectionDate) {
    const lastDate = new Date(vehicle.lastInspectionDate);
    const nextDate = new Date(lastDate);
    nextDate.setFullYear(lastDate.getFullYear() + 2);
    return nextDate;
  } else {
    // Assume new car logic: Year + 3
    const nextDate = new Date(`${vehicle.year}-01-01`); // Approx
    nextDate.setFullYear(vehicle.year + 3);
    return nextDate;
  }
};

const isHUDueSoon = (vehicle: Vehicle): boolean => {
  const nextDate = getNextHUDueDate(vehicle);
  const today = new Date();
  const threeMonthsFromNow = new Date();
  threeMonthsFromNow.setMonth(today.getMonth() + 3);
  
  // Is due if date is in the past OR within next 3 months
  return nextDate < threeMonthsFromNow;
};

// --- APP COMPONENT ---

export default function App() {
  // --- STATE ---
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [vehicles, setVehicles] = useState<Vehicle[]>(MOCK_VEHICLES);
  const [appointments, setAppointments] = useState<Appointment[]>(MOCK_APPOINTMENTS);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  
  const [selectedInvoice, setSelectedInvoice] = useState<{invoice: Invoice, order: Order} | null>(null);
  const [selectedVehicleHistory, setSelectedVehicleHistory] = useState<Vehicle | null>(null);
  
  // Calendar State
  const [calendarView, setCalendarView] = useState<'month' | 'week' | 'day' | 'list'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());

  // Order Filtering & Sorting State
  const [orderFilterStatus, setOrderFilterStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [orderSearchText, setOrderSearchText] = useState('');
  const [orderSort, setOrderSort] = useState<'date_desc' | 'date_asc' | 'status'>('date_desc');

  // Modals
  const [isEditingOrder, setIsEditingOrder] = useState<string | null>(null);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [isCreatingVehicle, setIsCreatingVehicle] = useState(false);
  const [isCreatingAppointment, setIsCreatingAppointment] = useState(false);
  
  // Suggestions Modal State
  const [showSuggestionModal, setShowSuggestionModal] = useState(false);
  const [currentSuggestions, setCurrentSuggestions] = useState<(SuggestedItem & { isSelected: boolean })[]>([]);

  // Email Simulation State
  const [emailPreviewData, setEmailPreviewData] = useState<{
    customer: Customer;
    vehicle: Vehicle;
    proposedDate: string;
    proposedTime: string;
    subject: string;
    body: string;
  } | null>(null);
  const [showAltForm, setShowAltForm] = useState(false);
  const [altDate, setAltDate] = useState('');
  const [altTime, setAltTime] = useState('');

  // Form Data States
  const [newOrderData, setNewOrderData] = useState<Partial<Order>>({ workItems: [] });
  const [newCustomerData, setNewCustomerData] = useState<Partial<Customer>>({});
  const [newVehicleData, setNewVehicleData] = useState<Partial<Vehicle>>({});
  const [newAppointmentData, setNewAppointmentData] = useState<Partial<Appointment>>({});

  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string>("");

  // --- ACTIONS ---
  
  const handleCreateInvoice = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const customer = customers.find(c => c.id === order.customerId);
    const vehicle = vehicles.find(v => v.id === order.vehicleId);
    
    if (!customer || !vehicle) {
      alert("Kunden- oder Fahrzeugdaten fehlen!");
      return;
    }

    // Calc totals
    const subtotal = order.workItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const taxRate = 0.19;
    const taxAmount = subtotal * taxRate;
    const total = subtotal + taxAmount;

    // Determine secure invoice number
    const currentYear = new Date().getFullYear();
    const currentYearInvoices = invoices.filter(inv => inv.invoiceNumber.startsWith(`RE-${currentYear}-`));
    
    let nextSeq = 1001;
    if (currentYearInvoices.length > 0) {
      const maxSeq = currentYearInvoices.reduce((max, inv) => {
        const parts = inv.invoiceNumber.split('-');
        // Expected format RE-YYYY-XXXX. parts[2] is the number.
        if (parts.length === 3) {
            const num = parseInt(parts[2], 10);
            return (!isNaN(num) && num > max) ? num : max;
        }
        return max;
      }, 0);
      nextSeq = maxSeq + 1;
    }

    const newInvoice: Invoice = {
      id: Date.now().toString(),
      orderId: order.id,
      invoiceNumber: `RE-${currentYear}-${nextSeq}`,
      date: new Date().toISOString(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // +14 days
      subtotal,
      taxAmount,
      total,
      customerSnapshot: customer,
      vehicleSnapshot: vehicle
    };

    setInvoices([...invoices, newInvoice]);
    
    // Update order status
    const updatedOrders = orders.map(o => o.id === orderId ? { ...o, status: OrderStatus.INVOICED } : o);
    setOrders(updatedOrders);
    
    setActiveTab('invoices');
  };

  const handleOptimizeText = async (text: string) => {
    setAiLoading(true);
    const optimized = await optimizeOrderDescription(text);
    setNewOrderData(prev => ({ ...prev, description: optimized }));
    setAiLoading(false);
  };

  const handleGetAiSuggestions = async (vehicleId: string | undefined, problem: string) => {
    if(!vehicleId) return;
    setAiLoading(true);
    const vehicle = vehicles.find(v => v.id === vehicleId);
    const vString = vehicle ? `${vehicle.make} ${vehicle.model} (${vehicle.year})` : "Unbekanntes Fahrzeug";
    const suggestion = await suggestRepairAction(vString, problem);
    setAiSuggestion(suggestion);
    setAiLoading(false);
  };

  const handleAutoGenerateItems = async () => {
    if (!isEditingOrder) return;
    const order = orders.find(o => o.id === isEditingOrder);
    if (!order) return;

    // Get vehicle info
    const vehicle = vehicles.find(v => v.id === order.vehicleId);
    const vehicleName = vehicle ? `${vehicle.make} ${vehicle.model} (${vehicle.year})` : "Fahrzeug";

    setAiLoading(true);
    const suggestions = await suggestWorkItems(vehicleName, order.description);
    setAiLoading(false);

    if (suggestions.length > 0) {
        setCurrentSuggestions(suggestions.map(s => ({ ...s, isSelected: true })));
        setShowSuggestionModal(true);
    } else {
        alert("Keine Vorschläge generiert. Bitte prüfen Sie die Auftragsbeschreibung.");
    }
  };

  const handleApplySuggestions = () => {
    if (!isEditingOrder) return;
    const order = orders.find(o => o.id === isEditingOrder);
    if (!order) return;

    const selectedItems = currentSuggestions.filter(s => s.isSelected);
    
    const newItems: WorkItem[] = selectedItems.map(s => ({
        id: Date.now().toString() + Math.random().toString().slice(2, 8),
        description: s.description,
        quantity: s.quantity,
        unitPrice: 0, // Default price
        type: s.type
    }));

    const updatedOrder = { ...order, workItems: [...order.workItems, ...newItems] };
    setOrders(orders.map(o => o.id === isEditingOrder ? updatedOrder : o));
    setShowSuggestionModal(false);
    setCurrentSuggestions([]);
  };

  const createCustomer = () => {
    const customer: Customer = {
      id: Date.now().toString(),
      company: newCustomerData.company || '',
      firstName: newCustomerData.firstName || '',
      lastName: newCustomerData.lastName || '',
      street: newCustomerData.street || '',
      zip: newCustomerData.zip || '',
      city: newCustomerData.city || '',
      phone: newCustomerData.phone || '',
      email: newCustomerData.email || ''
    };
    setCustomers([...customers, customer]);
    setIsCreatingCustomer(false);
    setNewCustomerData({});
  };

  const createVehicle = () => {
    if (!newVehicleData.customerId) return alert("Bitte Kunden auswählen");
    const vehicle: Vehicle = {
      id: Date.now().toString(),
      customerId: newVehicleData.customerId,
      make: newVehicleData.make || '',
      model: newVehicleData.model || '',
      licensePlate: newVehicleData.licensePlate || '',
      vin: newVehicleData.vin || '',
      mileage: newVehicleData.mileage || 0,
      year: newVehicleData.year || new Date().getFullYear(),
      lastInspectionDate: newVehicleData.lastInspectionDate || undefined
    };
    setVehicles([...vehicles, vehicle]);
    setIsCreatingVehicle(false);
    setNewVehicleData({});
  };

  const createAppointment = () => {
    if (!newAppointmentData.customerId || !newAppointmentData.vehicleId) return;
    const appointment: Appointment = {
      id: Date.now().toString(),
      customerId: newAppointmentData.customerId,
      vehicleId: newAppointmentData.vehicleId,
      date: newAppointmentData.date || new Date().toISOString().split('T')[0],
      time: newAppointmentData.time || '08:00',
      description: newAppointmentData.description || '',
      status: 'scheduled'
    };
    setAppointments([...appointments, appointment]);
    setIsCreatingAppointment(false);
    setNewAppointmentData({});
  };

  const convertAppointmentToOrder = (aptId: string) => {
    const apt = appointments.find(a => a.id === aptId);
    if (!apt) return;

    const newOrder: Order = {
      id: Date.now().toString(),
      customerId: apt.customerId,
      vehicleId: apt.vehicleId,
      date: new Date().toISOString(),
      status: OrderStatus.OPEN,
      description: apt.description,
      workItems: []
    };

    setOrders([newOrder, ...orders]);
    setAppointments(appointments.map(a => a.id === aptId ? { ...a, status: 'converted', orderId: newOrder.id } : a));
    
    // Open the edit modal for the new order immediately
    setIsEditingOrder(newOrder.id);
    setActiveTab('orders');
  };

  // --- HU / REMINDER LOGIC ---

  const prepareHUReminder = (vehicle: Vehicle) => {
    const customer = customers.find(c => c.id === vehicle.customerId);
    if (!customer) return;

    // Reset alternative form states
    setShowAltForm(false);
    setAltDate('');
    setAltTime('');

    // Propose a date: 7 days from now at 09:00
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const proposedDate = nextWeek.toISOString().split('T')[0];
    const proposedTime = '09:00';

    const subject = `Wichtige Erinnerung: Hauptuntersuchung für ${vehicle.make} ${vehicle.model}`;
    const body = `Sehr geehrte(r) ${customer.lastName},

bei Ihrem Fahrzeug ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) steht demnächst die gesetzliche Hauptuntersuchung (HU) an.

Wir haben für Sie bereits unverbindlich folgenden Termin reserviert:
Datum: ${new Date(proposedDate).toLocaleDateString('de-DE')}
Uhrzeit: ${proposedTime}

Bitte bestätigen Sie diesen Termin einfach per Klick, oder schlagen Sie uns eine Alternative vor.

Mit freundlichen Grüßen,
Ihr Werkstatt-Team`;

    setEmailPreviewData({
      customer,
      vehicle,
      proposedDate,
      proposedTime,
      subject,
      body
    });
  };

  const acceptProposedAppointment = () => {
    if (!emailPreviewData) return;

    const appointment: Appointment = {
      id: Date.now().toString(),
      customerId: emailPreviewData.customer.id,
      vehicleId: emailPreviewData.vehicle.id,
      date: emailPreviewData.proposedDate,
      time: emailPreviewData.proposedTime,
      description: 'Hauptuntersuchung (Automatisch vereinbart)',
      status: 'scheduled'
    };

    setAppointments([...appointments, appointment]);
    setEmailPreviewData(null);
    alert('Termin wurde vom System automatisch im Kalender eingetragen!');
  };

  const handleAlternativeProposal = () => {
    if (!emailPreviewData || !altDate || !altTime) {
      alert("Bitte Datum und Uhrzeit wählen.");
      return;
    }

    const appointment: Appointment = {
      id: Date.now().toString(),
      customerId: emailPreviewData.customer.id,
      vehicleId: emailPreviewData.vehicle.id,
      date: altDate,
      time: altTime,
      description: 'Hauptuntersuchung (Kundenwunsch)',
      status: 'scheduled'
    };

    setAppointments([...appointments, appointment]);
    setEmailPreviewData(null);
    alert(`Der alternative Termin am ${new Date(altDate).toLocaleDateString('de-DE')} um ${altTime} Uhr wurde eingetragen.`);
  };

  // --- CALENDAR LOGIC ---
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
    
    // Adjust for Monday start (Monday = 0, Sunday = 6 in our grid logic)
    const startDay = (firstDayOfMonth + 6) % 7;
    
    const days = [];
    // Padding days
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }
    // Real days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const getWeekDays = (date: Date) => {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    startOfWeek.setDate(diff);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const nextPeriod = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'month') newDate.setMonth(newDate.getMonth() + 1);
    else if (calendarView === 'week') newDate.setDate(newDate.getDate() + 7);
    else newDate.setDate(newDate.getDate() + 1);
    setCurrentDate(newDate);
  };

  const prevPeriod = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'month') newDate.setMonth(newDate.getMonth() - 1);
    else if (calendarView === 'week') newDate.setDate(newDate.getDate() - 7);
    else newDate.setDate(newDate.getDate() - 1);
    setCurrentDate(newDate);
  };

  const goToToday = () => setCurrentDate(new Date());

  const getAppointmentsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return appointments.filter(a => a.date === dateStr).sort((a,b) => a.time.localeCompare(b.time));
  };

  const renderAppointmentCard = (apt: Appointment, compact: boolean = false) => {
    let bgClass = 'bg-cyan-900/40 border-cyan-800 text-cyan-200';
    if (apt.status === 'converted') bgClass = 'bg-slate-800/60 border-slate-700 text-slate-500 line-through opacity-70';
    if (apt.status === 'cancelled') bgClass = 'bg-red-900/40 border-red-800 text-red-300';
    if (apt.status === 'pending_customer_response') bgClass = 'bg-amber-900/40 border-amber-800 text-amber-300';

    return (
      <div 
        key={apt.id} 
        className={`mb-1 p-1 rounded border text-xs cursor-pointer hover:opacity-80 truncate ${bgClass} ${compact ? 'text-[10px]' : ''}`}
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

  // --- VIEWS ---
  
  const dueVehicles = useMemo(() => vehicles.filter(v => isHUDueSoon(v)), [vehicles]);

  const SidebarItem = ({ tab, icon: Icon, label, count }: { tab: Tab, icon: any, label: string, count?: number }) => (
    <button
      onClick={() => setActiveTab(tab)}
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

  // Helper to find names
  const getCustomerName = (id: string) => {
    const c = customers.find(cust => cust.id === id);
    if (!c) return 'Unbekannt';
    return c.company ? `${c.company} (${c.lastName})` : `${c.firstName} ${c.lastName}`;
  };

  const getVehicleName = (id: string) => {
    const v = vehicles.find(veh => veh.id === id);
    return v ? `${v.make} ${v.model} (${v.licensePlate})` : 'Unbekannt';
  };

  // --- ORDER FILTERING & SORTING LOGIC ---
  const filteredAndSortedOrders = useMemo(() => {
    let result = orders;

    // 1. Status Filter
    if (orderFilterStatus !== 'ALL') {
      result = result.filter(o => o.status === orderFilterStatus);
    }

    // 2. Text Search
    if (orderSearchText.trim()) {
      const lowerTerm = orderSearchText.toLowerCase();
      result = result.filter(o => {
        const customerName = getCustomerName(o.customerId).toLowerCase();
        const vehicleName = getVehicleName(o.vehicleId).toLowerCase();
        const desc = o.description.toLowerCase();
        return customerName.includes(lowerTerm) || vehicleName.includes(lowerTerm) || desc.includes(lowerTerm);
      });
    }

    // 3. Sorting
    result = [...result].sort((a, b) => { // Copy array to avoid mutating state
      if (orderSort === 'date_desc') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (orderSort === 'date_asc') return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (orderSort === 'status') return a.status.localeCompare(b.status);
      return 0;
    });

    return result;
  }, [orders, orderFilterStatus, orderSearchText, orderSort, customers, vehicles]);

  // --- RENDER ---


  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden font-sans text-slate-100">
      {/* Sidebar */}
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
          <SidebarItem tab="dashboard" icon={LayoutDashboard} label="Übersicht" />
          <SidebarItem tab="notifications" icon={Bell} label="Center" count={dueVehicles.length} />
          <SidebarItem tab="appointments" icon={CalendarIcon} label="Termine" />
          <SidebarItem tab="customers" icon={Users} label="Kunden" />
          <SidebarItem tab="vehicles" icon={Car} label="Fahrzeuge" />
          <SidebarItem tab="orders" icon={FileText} label="Aufträge" />
          <SidebarItem tab="invoices" icon={Printer} label="Rechnungen" />
        </nav>

        <div className="p-4 text-xs text-slate-600 text-center">
          v1.5.0 Dark Edition &copy; 2024
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 print:p-0 print:w-full bg-slate-950">
        
        {/* Header */}
        <header className="flex justify-between items-center mb-8 no-print">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-wide">
              {activeTab === 'dashboard' && 'Werkstatt Übersicht'}
              {activeTab === 'notifications' && 'Benachrichtigungs-Center'}
              {activeTab === 'customers' && 'Kundenverwaltung'}
              {activeTab === 'vehicles' && 'Fahrzeugbestand'}
              {activeTab === 'appointments' && 'Terminplanung'}
              {activeTab === 'orders' && 'Auftragsmanagement'}
              {activeTab === 'invoices' && 'Rechnungsarchiv'}
            </h2>
            <p className="text-slate-400 text-sm mt-1">Willkommen zurück, Meister.</p>
          </div>
          <div className="flex items-center space-x-4">
             {/* Simple Notification Badge Logic */}
             <div className="relative cursor-pointer" onClick={() => setActiveTab('notifications')}>
                <Bell className="text-slate-400 hover:text-cyan-400 transition" size={20} />
                {dueVehicles.length > 0 && (
                   <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full animate-pulse shadow-sm">
                      {dueVehicles.length}
                   </span>
                )}
             </div>
            <div className="bg-slate-900 px-4 py-2 rounded-full shadow-sm border border-slate-800 flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>
              <span className="text-sm font-medium text-slate-300">System Online</span>
            </div>
          </div>
        </header>

        {/* DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-slate-400">Offene Aufträge</p>
                  <h3 className="text-3xl font-bold text-white mt-2">{orders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.INVOICED).length}</h3>
                </div>
                <div className="p-3 bg-blue-900/30 rounded-lg text-blue-400"><FileText size={24} /></div>
              </div>
            </div>
            <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-slate-400">Termine Heute</p>
                  <h3 className="text-3xl font-bold text-white mt-2">
                    {appointments.filter(a => a.date === new Date().toISOString().split('T')[0]).length}
                  </h3>
                </div>
                <div className="p-3 bg-purple-900/30 rounded-lg text-purple-400"><CalendarIcon size={24} /></div>
              </div>
            </div>
            <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-slate-400">Umsatz diesen Monat</p>
                  <h3 className="text-3xl font-bold text-white mt-2">
                    {new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(invoices.reduce((sum, inv) => sum + inv.total, 0))}
                  </h3>
                </div>
                <div className="p-3 bg-emerald-900/30 rounded-lg text-emerald-400"><CheckCircle size={24} /></div>
              </div>
            </div>
            <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800 cursor-pointer hover:bg-slate-800 transition" onClick={() => setActiveTab('notifications')}>
               <div className="flex justify-between items-start">
                  <div>
                     <p className="text-sm font-medium text-slate-400">Benachrichtigungen</p>
                     <h3 className={`text-3xl font-bold mt-2 ${dueVehicles.length > 0 ? 'text-red-400' : 'text-white'}`}>{dueVehicles.length}</h3>
                  </div>
                  <div className="p-3 bg-amber-900/30 rounded-lg text-amber-400"><AlertCircle size={24} /></div>
               </div>
            </div>
            
            
            {/* Recent Activity List */}
            <div className="col-span-1 md:col-span-2 lg:col-span-4 bg-slate-900 rounded-xl shadow-lg border border-slate-800 p-6">
              <h3 className="font-bold text-white mb-4">Aktuelle Aufträge</h3>
              <div className="space-y-4">
                {orders.slice(0, 3).map(order => (
                  <div key={order.id} className="flex items-center justify-between p-4 bg-slate-950/50 rounded-lg border border-slate-800">
                    <div className="flex items-center space-x-4">
                      <div className={`w-2 h-12 rounded-full shadow-[0_0_8px] ${
                        order.status === OrderStatus.OPEN ? 'bg-yellow-500 shadow-yellow-500/50' :
                        order.status === OrderStatus.IN_PROGRESS ? 'bg-blue-500 shadow-blue-500/50' :
                        'bg-emerald-500 shadow-emerald-500/50'
                      }`}></div>
                      <div>
                        <p className="font-bold text-white">{getVehicleName(order.vehicleId)}</p>
                        <p className="text-sm text-slate-400">{getCustomerName(order.customerId)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        order.status === OrderStatus.OPEN ? 'bg-yellow-900/30 text-yellow-500 border-yellow-800' :
                        order.status === OrderStatus.IN_PROGRESS ? 'bg-blue-900/30 text-blue-400 border-blue-800' :
                        'bg-emerald-900/30 text-emerald-400 border-emerald-800'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS VIEW */}
        {activeTab === 'notifications' && (
           <div className="max-w-4xl mx-auto space-y-6">
              {dueVehicles.length === 0 ? (
                 <div className="bg-slate-900 p-12 text-center rounded-xl border border-slate-800 shadow-lg">
                    <div className="bg-emerald-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-900/50">
                       <CheckCircle size={32} className="text-emerald-500" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">Alles erledigt!</h3>
                    <p className="text-slate-400">Es liegen keine aktuellen Warnungen oder fälligen Aufgaben vor.</p>
                 </div>
              ) : (
                 <>
                  <div className="bg-amber-950/40 border-l-4 border-amber-500 p-4 mb-6 rounded-r-lg flex justify-between items-center shadow-lg">
                     <div className="flex items-center">
                        <AlertTriangle className="text-amber-500 mr-3" />
                        <div>
                           <p className="font-bold text-amber-500">Achtung: {dueVehicles.length} Fahrzeuge erfordern Aufmerksamkeit.</p>
                           <p className="text-sm text-amber-200/70">Die gesetzliche Hauptuntersuchung ist bald fällig oder bereits überfällig.</p>
                        </div>
                     </div>
                  </div>

                  <div className="space-y-4">
                     {dueVehicles.map(v => {
                        const dueDate = getNextHUDueDate(v);
                        const isOverdue = dueDate < new Date();
                        
                        return (
                           <div key={v.id} className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg hover:border-slate-700 transition flex flex-col md:flex-row justify-between items-center">
                              <div className="flex items-start space-x-4 mb-4 md:mb-0 w-full md:w-auto">
                                 <div className={`p-3 rounded-lg flex-shrink-0 ${isOverdue ? 'bg-red-900/30 text-red-500' : 'bg-amber-900/30 text-amber-500'}`}>
                                    <AlertCircle size={24} />
                                 </div>
                                 <div>
                                    <h4 className="font-bold text-lg text-white flex items-center">
                                       {v.make} {v.model}
                                       <span className="ml-2 px-2 py-0.5 bg-slate-800 text-slate-300 text-xs rounded font-mono border border-slate-700">{v.licensePlate}</span>
                                    </h4>
                                    <p className="text-slate-400 text-sm mt-1">Kunde: {getCustomerName(v.customerId)}</p>
                                    <div className="mt-2 flex items-center space-x-4 text-sm">
                                       <span className={`font-semibold ${isOverdue ? 'text-red-400' : 'text-amber-400'}`}>
                                          {isOverdue ? 'Überfällig seit:' : 'Fällig am:'} {dueDate.toLocaleDateString('de-DE')}
                                       </span>
                                       <span className="text-slate-600">|</span>
                                       <span className="text-slate-500">Letzte HU: {new Date(v.lastInspectionDate || '').toLocaleDateString('de-DE')}</span>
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
        )}

        {/* APPOINTMENTS VIEW */}
        {activeTab === 'appointments' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center bg-slate-900 p-4 rounded-xl shadow-lg border border-slate-800">
               {/* Calendar Nav */}
               <div className="flex items-center space-x-4 mb-4 md:mb-0">
                  <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                     <button onClick={prevPeriod} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition"><ChevronLeft size={18} /></button>
                     <button onClick={goToToday} className="px-3 text-sm font-bold text-slate-300 hover:text-cyan-400 transition">Heute</button>
                     <button onClick={nextPeriod} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition"><ChevronRight size={18} /></button>
                  </div>
                  <h3 className="text-lg font-bold text-white tracking-wide">
                     {calendarView === 'month' && currentDate.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
                     {calendarView === 'week' && `KW ${Math.ceil((currentDate.getDate() - currentDate.getDay() + 1) / 7)} - ${currentDate.getFullYear()}`}
                     {calendarView === 'day' && currentDate.toLocaleDateString('de-DE', { dateStyle: 'full' })}
                     {calendarView === 'list' && "Terminliste"}
                  </h3>
               </div>

               {/* View Switcher & Action */}
               <div className="flex items-center space-x-3">
                  <div className="flex items-center bg-slate-800 rounded-lg p-1 text-sm border border-slate-700">
                     <button onClick={() => setCalendarView('month')} className={`px-3 py-1 rounded transition ${calendarView === 'month' ? 'bg-slate-700 shadow-sm font-bold text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}>Monat</button>
                     <button onClick={() => setCalendarView('week')} className={`px-3 py-1 rounded transition ${calendarView === 'week' ? 'bg-slate-700 shadow-sm font-bold text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}>Woche</button>
                     <button onClick={() => setCalendarView('day')} className={`px-3 py-1 rounded transition ${calendarView === 'day' ? 'bg-slate-700 shadow-sm font-bold text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}>Tag</button>
                     <button onClick={() => setCalendarView('list')} className={`px-2 py-1 rounded transition ${calendarView === 'list' ? 'bg-slate-700 shadow-sm text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`} title="Liste"><List size={16} /></button>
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

            {/* VISUAL CALENDAR RENDER */}
            <div className="bg-slate-900 rounded-xl shadow-lg border border-slate-800 overflow-hidden min-h-[500px]">
               {calendarView === 'month' && (
                  <div className="h-full flex flex-col">
                     <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950">
                        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => (
                           <div key={d} className="py-2 text-center text-xs font-semibold text-slate-500 uppercase">{d}</div>
                        ))}
                     </div>
                     <div className="grid grid-cols-7 flex-1 auto-rows-fr bg-slate-900">
                        {getDaysInMonth(currentDate).map((date, idx) => (
                           <div key={idx} className={`min-h-[100px] border-b border-r border-slate-800 p-2 relative transition hover:bg-slate-800/80 ${!date ? 'bg-slate-950/30' : ''}`}>
                              {date && (
                                 <>
                                    <div className={`text-xs font-bold mb-1 ${date.toDateString() === new Date().toDateString() ? 'text-cyan-400 bg-cyan-900/30 w-6 h-6 flex items-center justify-center rounded-full border border-cyan-800' : 'text-slate-500'}`}>
                                       {date.getDate()}
                                    </div>
                                    <div className="space-y-1 overflow-y-auto max-h-[80px]">
                                       {getAppointmentsForDate(date).map(apt => renderAppointmentCard(apt, true))}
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
                        {getWeekDays(currentDate).map(d => (
                           <div key={d.toISOString()} className={`py-2 text-center border-r border-slate-800 last:border-0 ${d.toDateString() === new Date().toDateString() ? 'bg-slate-900' : ''}`}>
                              <div className="text-xs text-slate-500 uppercase">{d.toLocaleDateString('de-DE', { weekday: 'short' })}</div>
                              <div className={`font-bold ${d.toDateString() === new Date().toDateString() ? 'text-cyan-400' : 'text-slate-300'}`}>{d.getDate()}</div>
                           </div>
                        ))}
                     </div>
                     <div className="grid grid-cols-7 flex-1 bg-slate-900 divide-x divide-slate-800 min-h-[500px]">
                        {getWeekDays(currentDate).map(d => (
                           <div key={d.toISOString()} className="p-2 space-y-2">
                              {getAppointmentsForDate(d).map(apt => renderAppointmentCard(apt))}
                              {getAppointmentsForDate(d).length === 0 && (
                                 <div className="h-full flex items-center justify-center text-slate-800 text-xs">
                                    <Plus size={16} className="opacity-0 hover:opacity-100 cursor-pointer text-slate-600" onClick={() => { setIsCreatingAppointment(true); setNewAppointmentData({ date: d.toISOString().split('T')[0] }) }} />
                                 </div>
                              )}
                           </div>
                        ))}
                     </div>
                  </div>
               )}

               {calendarView === 'day' && (
                  <div className="flex">
                     {/* Time Column */}
                     <div className="w-16 border-r border-slate-800 bg-slate-950 flex-shrink-0">
                        {Array.from({ length: 11 }, (_, i) => i + 8).map(hour => (
                           <div key={hour} className="h-20 border-b border-slate-800 text-right pr-2 pt-2 text-xs text-slate-500 font-mono">
                              {hour}:00
                           </div>
                        ))}
                     </div>
                     {/* Day Content */}
                     <div className="flex-1 relative bg-slate-900">
                        {Array.from({ length: 11 }, (_, i) => i + 8).map(hour => (
                           <div key={hour} className="h-20 border-b border-slate-800/50"></div>
                        ))}
                        {/* Absolute Positioning for Events (Simulated) */}
                        {getAppointmentsForDate(currentDate).map(apt => {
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
                                    <span className="font-bold text-cyan-100 text-sm">{apt.time} - {apt.description}</span>
                                    {apt.status === 'pending_customer_response' && <AlertCircle size={14} className="text-amber-400"/>}
                                 </div>
                                 <p className="text-xs text-cyan-300/80">{getCustomerName(apt.customerId)} | {getVehicleName(apt.vehicleId)}</p>
                              </div>
                           )
                        })}
                     </div>
                  </div>
               )}

               {calendarView === 'list' && (
                 <div className="divide-y divide-slate-800">
                  {appointments.sort((a,b) => a.date.localeCompare(b.date)).map(apt => (
                    <div key={apt.id} className="p-4 hover:bg-slate-800/50 transition flex items-center justify-between">
                      <div className="flex items-center space-x-6">
                        <div className="text-center w-16 bg-slate-800 rounded-lg p-2 border border-slate-700">
                           <div className="text-xs text-slate-500 uppercase font-bold">{new Date(apt.date).toLocaleDateString('de-DE', { month: 'short' })}</div>
                           <div className="text-xl font-bold text-white">{new Date(apt.date).getDate()}</div>
                           <div className="text-xs text-slate-400">{apt.time}</div>
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-200 text-lg">{apt.description}</h4>
                          <div className="flex items-center space-x-3 text-sm text-slate-500 mt-1">
                            <span className="flex items-center"><Users size={14} className="mr-1"/> {getCustomerName(apt.customerId)}</span>
                            <span className="flex items-center"><Car size={14} className="mr-1"/> {getVehicleName(apt.vehicleId)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                         {apt.status === 'scheduled' && (
                            <button 
                               onClick={() => convertAppointmentToOrder(apt.id)}
                               className="px-3 py-1 bg-emerald-900/30 text-emerald-400 border border-emerald-800 rounded-md text-sm font-medium hover:bg-emerald-900/50 flex items-center"
                            >
                               <ArrowRight size={14} className="mr-1"/> Auftrag anlegen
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
                               <Clock size={14} className="mr-1"/> Wartet auf Antwort
                            </span>
                         )}
                      </div>
                    </div>
                  ))}
                  {appointments.length === 0 && (
                     <div className="p-8 text-center text-slate-600">Keine Termine geplant.</div>
                  )}
                </div>
               )}
            </div>
          </div>
        )}

        {/* CUSTOMERS VIEW */}
        {activeTab === 'customers' && (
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
        )}

        {/* VEHICLES VIEW */}
        {activeTab === 'vehicles' && (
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
        )}

        {/* ORDERS VIEW */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            {/* Toolbar: Filter & Sort */}
            <div className="bg-slate-900 p-4 rounded-xl shadow-lg border border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center">
               {/* Search */}
               <div className="relative w-full md:w-1/3">
                  <Search className="absolute left-3 top-2.5 text-slate-500" size={18} />
                  <input 
                     type="text" 
                     placeholder="Suche (Kunde, Fahrzeug, Problem)..." 
                     className="pl-10 pr-4 py-2 border border-slate-700 bg-slate-800 rounded-lg w-full focus:ring-2 focus:ring-cyan-500 outline-none text-sm transition text-white placeholder-slate-500"
                     value={orderSearchText}
                     onChange={e => setOrderSearchText(e.target.value)}
                  />
               </div>

               {/* Filters */}
               <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
                  <div className="relative">
                     <select 
                        className="appearance-none pl-9 pr-8 py-2 border border-slate-700 bg-slate-800 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 outline-none cursor-pointer text-slate-200"
                        value={orderFilterStatus}
                        onChange={e => setOrderFilterStatus(e.target.value as any)}
                     >
                        <option value="ALL">Alle Status</option>
                        {Object.values(OrderStatus).map(s => <option key={s} value={s}>{s}</option>)}
                     </select>
                     <Filter size={16} className="absolute left-3 top-2.5 text-slate-500 pointer-events-none" />
                  </div>

                   <div className="relative">
                     <select 
                        className="appearance-none pl-9 pr-8 py-2 border border-slate-700 bg-slate-800 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 outline-none cursor-pointer text-slate-200"
                        value={orderSort}
                        onChange={e => setOrderSort(e.target.value as any)}
                     >
                        <option value="date_desc">Neueste zuerst</option>
                        <option value="date_asc">Älteste zuerst</option>
                        <option value="status">Status</option>
                     </select>
                     <ArrowUpDown size={16} className="absolute left-3 top-2.5 text-slate-500 pointer-events-none" />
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
              {filteredAndSortedOrders.map(order => {
                // Visual indicators for order status
                let statusColorClass = 'bg-slate-800 text-slate-400 border-slate-700';
                let StatusIcon = AlertCircle;
                let borderLeftClass = 'border-l-4 border-l-slate-600';

                switch (order.status) {
                    case OrderStatus.OPEN:
                        statusColorClass = 'bg-yellow-900/20 text-yellow-500 border-yellow-900/50';
                        StatusIcon = AlertCircle;
                        borderLeftClass = 'border-l-4 border-l-yellow-500';
                        break;
                    case OrderStatus.IN_PROGRESS:
                        statusColorClass = 'bg-blue-900/20 text-blue-400 border-blue-900/50';
                        StatusIcon = Wrench;
                        borderLeftClass = 'border-l-4 border-l-blue-500';
                        break;
                    case OrderStatus.COMPLETED:
                        statusColorClass = 'bg-emerald-900/20 text-emerald-400 border-emerald-900/50';
                        StatusIcon = CheckCircle;
                        borderLeftClass = 'border-l-4 border-l-emerald-500';
                        break;
                    case OrderStatus.INVOICED:
                        statusColorClass = 'bg-purple-900/20 text-purple-400 border-purple-900/50';
                        StatusIcon = FileText;
                        borderLeftClass = 'border-l-4 border-l-purple-500';
                        break;
                }

                return (
                <div key={order.id} className={`bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-md hover:border-slate-700 transition relative ${borderLeftClass}`}>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center space-x-3 mb-1">
                        <h3 className="text-lg font-bold text-white">{order.description}</h3>
                        <span className={`px-2 py-0.5 text-xs rounded-full font-bold border flex items-center gap-1 ${statusColorClass}`}>
                          <StatusIcon size={12} />
                          {order.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 flex items-center space-x-2">
                        <Car size={14} className="text-slate-500"/>
                        <span>{getVehicleName(order.vehicleId)}</span>
                        <span className="text-slate-600">|</span>
                        <Users size={14} className="text-slate-500"/>
                        <span>{getCustomerName(order.customerId)}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Datum</p>
                      <p className="font-medium text-sm text-slate-300">{new Date(order.date).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4 text-sm text-slate-300">
                     {order.mechanic && (
                        <div className="flex items-center space-x-2 bg-slate-800 p-2 rounded border border-slate-700">
                           <Wrench size={14} className="text-slate-500"/>
                           <span>Mechaniker: <span className="text-white">{order.mechanic}</span></span>
                        </div>
                     )}
                     {order.estimatedTime && (
                        <div className="flex items-center space-x-2 bg-slate-800 p-2 rounded border border-slate-700">
                           <Clock size={14} className="text-slate-500"/>
                           <span>Schätzung: <span className="text-white">{order.estimatedTime}</span></span>
                        </div>
                     )}
                  </div>

                  {/* Work Items Preview */}
                  <div className="bg-slate-950/50 rounded-lg p-3 mb-4 text-sm space-y-1 border border-slate-800">
                    {order.workItems.length > 0 ? (
                      order.workItems.map(item => (
                        <div key={item.id} className="flex justify-between items-center">
                          <div className="flex items-center">
                            {item.type === 'labor' ? <Wrench size={12} className="mr-1 text-slate-500"/> : <Package size={12} className="mr-1 text-slate-500"/>}
                            <span className="text-slate-300">{item.quantity}x {item.description}</span>
                          </div>
                          <span className="font-medium text-slate-400">{new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(item.unitPrice * item.quantity)}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-600 italic">Noch keine Positionen erfasst.</p>
                    )}
                    {order.workItems.length > 0 && (
                      <div className="border-t border-slate-800 mt-2 pt-2 flex justify-between font-bold text-white">
                        <span>Summe (Netto)</span>
                        <span>{new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(order.workItems.reduce((s, i) => s + (i.unitPrice * i.quantity), 0))}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                    <button onClick={() => setIsEditingOrder(order.id)} className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 transition">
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
                       <span className="text-purple-400 font-medium text-sm flex items-center"><CheckCircle size={16} className="mr-1"/> Abgerechnet</span>
                    )}
                  </div>
                </div>
              )})}
              
              {filteredAndSortedOrders.length === 0 && (
                  <div className="text-center py-12 bg-slate-900 rounded-xl border border-dashed border-slate-700">
                     <FileText size={48} className="mx-auto text-slate-700 mb-4" />
                     <p className="text-slate-500 font-medium">Keine Aufträge gefunden, die den Kriterien entsprechen.</p>
                     <button 
                        onClick={() => { setOrderFilterStatus('ALL'); setOrderSearchText(''); }}
                        className="mt-2 text-cyan-400 hover:underline text-sm"
                     >
                        Filter zurücksetzen
                     </button>
                  </div>
              )}
            </div>
          </div>
        )}

        {/* INVOICES VIEW */}
        {activeTab === 'invoices' && (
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
                  const order = orders.find(o => o.id === inv.orderId);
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
        )}
      </main>

      {/* MODAL: CREATE CUSTOMER */}
      {isCreatingCustomer && (
         <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-lg border border-slate-800">
               <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                  <h3 className="text-xl font-bold text-white">Neuer Kunde</h3>
                  <button onClick={() => setIsCreatingCustomer(false)}><X size={20} className="text-slate-400 hover:text-white"/></button>
               </div>
               <div className="p-6 space-y-4">
                  <input type="text" placeholder="Firma (Optional)" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.company || ''} onChange={e => setNewCustomerData({...newCustomerData, company: e.target.value})} />
                  <div className="grid grid-cols-2 gap-4">
                     <input type="text" placeholder="Vorname" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.firstName || ''} onChange={e => setNewCustomerData({...newCustomerData, firstName: e.target.value})} />
                     <input type="text" placeholder="Nachname" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.lastName || ''} onChange={e => setNewCustomerData({...newCustomerData, lastName: e.target.value})} />
                  </div>
                  <input type="text" placeholder="Straße" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.street || ''} onChange={e => setNewCustomerData({...newCustomerData, street: e.target.value})} />
                  <div className="grid grid-cols-3 gap-4">
                     <input type="text" placeholder="PLZ" className="col-span-1 w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.zip || ''} onChange={e => setNewCustomerData({...newCustomerData, zip: e.target.value})} />
                     <input type="text" placeholder="Stadt" className="col-span-2 w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.city || ''} onChange={e => setNewCustomerData({...newCustomerData, city: e.target.value})} />
                  </div>
                  <input type="text" placeholder="Telefon" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.phone || ''} onChange={e => setNewCustomerData({...newCustomerData, phone: e.target.value})} />
                  <input type="email" placeholder="E-Mail" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newCustomerData.email || ''} onChange={e => setNewCustomerData({...newCustomerData, email: e.target.value})} />
               </div>
               <div className="p-6 bg-slate-950/50 flex justify-end space-x-2 rounded-b-xl border-t border-slate-800">
                  <button onClick={() => setIsCreatingCustomer(false)} className="px-4 py-2 text-slate-400 hover:text-white">Abbrechen</button>
                  <button onClick={createCustomer} className="px-4 py-2 bg-cyan-600 text-white rounded font-medium hover:bg-cyan-500 transition">Speichern</button>
               </div>
            </div>
         </div>
      )}

      {/* MODAL: CREATE VEHICLE */}
      {isCreatingVehicle && (
         <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-lg border border-slate-800">
               <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                  <h3 className="text-xl font-bold text-white">Neues Fahrzeug</h3>
                  <button onClick={() => setIsCreatingVehicle(false)}><X size={20} className="text-slate-400 hover:text-white"/></button>
               </div>
               <div className="p-6 space-y-4">
                  <select className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.customerId || ''} onChange={e => setNewVehicleData({...newVehicleData, customerId: e.target.value})}>
                     <option value="">Besitzer wählen...</option>
                     {customers.map(c => <option key={c.id} value={c.id}>{c.company || `${c.firstName} ${c.lastName}`}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-4">
                     <input type="text" placeholder="Marke (z.B. VW)" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.make || ''} onChange={e => setNewVehicleData({...newVehicleData, make: e.target.value})} />
                     <input type="text" placeholder="Modell (z.B. Golf)" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.model || ''} onChange={e => setNewVehicleData({...newVehicleData, model: e.target.value})} />
                  </div>
                  <input type="text" placeholder="Kennzeichen" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.licensePlate || ''} onChange={e => setNewVehicleData({...newVehicleData, licensePlate: e.target.value})} />
                  <input type="text" placeholder="FIN (Fahrgestellnummer)" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.vin || ''} onChange={e => setNewVehicleData({...newVehicleData, vin: e.target.value})} />
                  <div className="grid grid-cols-2 gap-4">
                     <input type="number" placeholder="KM-Stand" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.mileage || ''} onChange={e => setNewVehicleData({...newVehicleData, mileage: parseInt(e.target.value)})} />
                     <input type="number" placeholder="Baujahr" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newVehicleData.year || ''} onChange={e => setNewVehicleData({...newVehicleData, year: parseInt(e.target.value)})} />
                  </div>
                  <div>
                      <label className="block text-sm text-slate-400 mb-1">Letzte Hauptuntersuchung</label>
                      <input type="date" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none [color-scheme:dark]" value={newVehicleData.lastInspectionDate || ''} onChange={e => setNewVehicleData({...newVehicleData, lastInspectionDate: e.target.value})} />
                  </div>
               </div>
               <div className="p-6 bg-slate-950/50 flex justify-end space-x-2 rounded-b-xl border-t border-slate-800">
                  <button onClick={() => setIsCreatingVehicle(false)} className="px-4 py-2 text-slate-400 hover:text-white">Abbrechen</button>
                  <button onClick={createVehicle} className="px-4 py-2 bg-cyan-600 text-white rounded font-medium hover:bg-cyan-500 transition">Speichern</button>
               </div>
            </div>
         </div>
      )}

      {/* MODAL: CREATE APPOINTMENT */}
      {isCreatingAppointment && (
         <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-lg border border-slate-800">
               <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                  <h3 className="text-xl font-bold text-white">Neuer Termin</h3>
                  <button onClick={() => setIsCreatingAppointment(false)}><X size={20} className="text-slate-400 hover:text-white"/></button>
               </div>
               <div className="p-6 space-y-4">
                  <select className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newAppointmentData.customerId || ''} onChange={e => setNewAppointmentData({...newAppointmentData, customerId: e.target.value})}>
                     <option value="">Kunde wählen...</option>
                     {customers.map(c => <option key={c.id} value={c.id}>{c.company || `${c.firstName} ${c.lastName}`}</option>)}
                  </select>
                   <select className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newAppointmentData.vehicleId || ''} onChange={e => setNewAppointmentData({...newAppointmentData, vehicleId: e.target.value})}>
                     <option value="">Fahrzeug wählen...</option>
                     {vehicles.filter(v => v.customerId === newAppointmentData.customerId).map(v => <option key={v.id} value={v.id}>{v.make} {v.model}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-4">
                     <input type="date" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none [color-scheme:dark]" value={newAppointmentData.date || ''} onChange={e => setNewAppointmentData({...newAppointmentData, date: e.target.value})} />
                     <input type="time" className="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white focus:ring-2 focus:ring-cyan-500 outline-none [color-scheme:dark]" value={newAppointmentData.time || ''} onChange={e => setNewAppointmentData({...newAppointmentData, time: e.target.value})} />
                  </div>
                  <textarea placeholder="Was soll gemacht werden?" className="w-full bg-slate-800 border border-slate-700 p-2 rounded h-24 text-white focus:ring-2 focus:ring-cyan-500 outline-none" value={newAppointmentData.description || ''} onChange={e => setNewAppointmentData({...newAppointmentData, description: e.target.value})}></textarea>
               </div>
               <div className="p-6 bg-slate-950/50 flex justify-end space-x-2 rounded-b-xl border-t border-slate-800">
                  <button onClick={() => setIsCreatingAppointment(false)} className="px-4 py-2 text-slate-400 hover:text-white">Abbrechen</button>
                  <button onClick={createAppointment} className="px-4 py-2 bg-cyan-600 text-white rounded font-medium hover:bg-cyan-500 transition">Termin setzen</button>
               </div>
            </div>
         </div>
      )}

      {/* CREATE/EDIT ORDER MODAL */}
      {(isCreatingOrder || isEditingOrder) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-800">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <h3 className="text-xl font-bold text-white">
                {isCreatingOrder ? 'Neuer Auftrag' : 'Auftrag bearbeiten'}
              </h3>
              <button onClick={() => { setIsCreatingOrder(false); setIsEditingOrder(null); setAiSuggestion(""); }} className="text-slate-400 hover:text-white">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* AI Helper Section */}
              <div className="bg-indigo-900/20 p-4 rounded-lg border border-indigo-900/50">
                <div className="flex items-center space-x-2 text-indigo-400 mb-2 font-semibold">
                  <Sparkles size={18} />
                  <span>AI Assistent</span>
                </div>
                <div className="flex space-x-2">
                  <input 
                    type="text" 
                    placeholder="Kurzbeschreibung (z.B. 'Bremse macht geräusche hinten')" 
                    className="flex-1 bg-slate-800 border border-indigo-900 rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white placeholder-slate-500"
                    value={newOrderData.description || ''}
                    onChange={(e) => setNewOrderData({...newOrderData, description: e.target.value})}
                  />
                  <button 
                    onClick={() => newOrderData.description && handleOptimizeText(newOrderData.description)}
                    disabled={aiLoading || !newOrderData.description}
                    className="bg-indigo-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
                  >
                    {aiLoading ? '...' : 'Text Optimieren'}
                  </button>
                </div>
                <div className="mt-2 flex justify-end">
                   <button
                      onClick={() => {
                         const currentOrder = isEditingOrder ? orders.find(o => o.id === isEditingOrder) : null;
                         handleGetAiSuggestions(currentOrder?.vehicleId || newOrderData.vehicleId, newOrderData.description || "")
                      }}
                      className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline"
                   >
                     Reparaturvorschläge generieren
                   </button>
                </div>
                {aiSuggestion && (
                   <div className="mt-2 p-2 bg-slate-800 rounded border border-indigo-900/50 text-xs text-slate-300 whitespace-pre-line">
                      <strong className="text-indigo-400">Vorschlag:</strong><br/>
                      {aiSuggestion}
                   </div>
                )}
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-slate-400 mb-1">Kunde</label>
                   <select 
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                      value={newOrderData.customerId || ''}
                      onChange={(e) => setNewOrderData({...newOrderData, customerId: e.target.value})}
                      disabled={!!isEditingOrder}
                   >
                      <option value="">Bitte wählen...</option>
                      {customers.map(c => (
                         <option key={c.id} value={c.id}>{c.company || `${c.firstName} ${c.lastName}`}</option>
                      ))}
                   </select>
                </div>
                <div>
                   <label className="block text-sm font-medium text-slate-400 mb-1">Fahrzeug</label>
                   <select 
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                      value={newOrderData.vehicleId || ''}
                      onChange={(e) => setNewOrderData({...newOrderData, vehicleId: e.target.value})}
                      disabled={!!isEditingOrder}
                   >
                      <option value="">Bitte wählen...</option>
                      {vehicles
                        .filter(v => !newOrderData.customerId || v.customerId === newOrderData.customerId)
                        .map(v => (
                         <option key={v.id} value={v.id}>{v.make} {v.model} ({v.licensePlate})</option>
                      ))}
                   </select>
                </div>
              </div>

              {/* Mechanic & Time */}
               <div className="grid grid-cols-2 gap-4">
                  <div>
                     <label className="block text-sm font-medium text-slate-400 mb-1">Mechaniker</label>
                     <input 
                        type="text" 
                        placeholder="Name des Mechanikers"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                        value={isEditingOrder ? orders.find(o => o.id === isEditingOrder)?.mechanic || '' : newOrderData.mechanic || ''}
                        onChange={(e) => {
                           if(isEditingOrder) {
                              setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, mechanic: e.target.value } : o));
                           } else {
                              setNewOrderData({...newOrderData, mechanic: e.target.value});
                           }
                        }}
                     />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-slate-400 mb-1">Geschätzte Zeit</label>
                     <input 
                        type="text" 
                        placeholder="z.B. 2 Std"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                        value={isEditingOrder ? orders.find(o => o.id === isEditingOrder)?.estimatedTime || '' : newOrderData.estimatedTime || ''}
                        onChange={(e) => {
                           if(isEditingOrder) {
                              setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, estimatedTime: e.target.value } : o));
                           } else {
                              setNewOrderData({...newOrderData, estimatedTime: e.target.value});
                           }
                        }}
                     />
                  </div>
               </div>

              {/* Work Items - Only shown if editing for simplicity in this demo */}
              {isEditingOrder && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-slate-400">Positionen</label>
                    <div className="space-x-2">
                        <button 
                            onClick={handleAutoGenerateItems}
                            disabled={aiLoading}
                            className="text-xs bg-indigo-900/30 hover:bg-indigo-900/50 text-indigo-400 border border-indigo-800 px-2 py-1 rounded font-medium flex items-center gap-1 inline-flex transition"
                        >
                           {aiLoading ? <span className="animate-spin">⌛</span> : <Sparkles size={12} />}
                           AI Vorschläge
                        </button>
                        <button 
                          onClick={() => {
                            const currentOrder = orders.find(o => o.id === isEditingOrder);
                            if(currentOrder) {
                              const newItem: WorkItem = { id: Date.now().toString(), description: 'Neue Position', quantity: 1, unitPrice: 0, type: 'labor' };
                              const updatedOrder = { ...currentOrder, workItems: [...currentOrder.workItems, newItem] };
                              setOrders(orders.map(o => o.id === isEditingOrder ? updatedOrder : o));
                            }
                          }}
                          className="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-slate-300 font-bold border border-slate-700 transition"
                        >
                          + Position
                        </button>
                    </div>
                  </div>
                  <div className="space-y-2 bg-slate-950/50 p-4 rounded-lg border border-slate-800">
                    {orders.find(o => o.id === isEditingOrder)?.workItems.map((item, idx) => (
                       <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-2">
                             <select 
                                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm text-white focus:outline-none"
                                value={item.type} 
                                onChange={(e) => {
                                   const order = orders.find(o => o.id === isEditingOrder)!;
                                   const newItems = [...order.workItems];
                                   newItems[idx] = { ...item, type: e.target.value as 'labor' | 'part' };
                                   setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, workItems: newItems } : o));
                                }}
                             >
                                <option value="labor">Arbeit</option>
                                <option value="part">Material</option>
                             </select>
                          </div>
                          <div className="col-span-5">
                             <input 
                                type="text" 
                                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-cyan-500"
                                value={item.description} 
                                onChange={(e) => {
                                   const order = orders.find(o => o.id === isEditingOrder)!;
                                   const newItems = [...order.workItems];
                                   newItems[idx] = { ...item, description: e.target.value };
                                   setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, workItems: newItems } : o));
                                }}
                             />
                          </div>
                          <div className="col-span-2">
                             <input 
                                type="number" 
                                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm text-right text-white focus:outline-none focus:border-cyan-500"
                                value={item.quantity} 
                                onChange={(e) => {
                                   const order = orders.find(o => o.id === isEditingOrder)!;
                                   const newItems = [...order.workItems];
                                   newItems[idx] = { ...item, quantity: parseFloat(e.target.value) };
                                   setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, workItems: newItems } : o));
                                }}
                             />
                          </div>
                          <div className="col-span-2 relative">
                             <input 
                                type="number" 
                                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm text-right pr-6 text-white focus:outline-none focus:border-cyan-500"
                                value={item.unitPrice} 
                                onChange={(e) => {
                                   const order = orders.find(o => o.id === isEditingOrder)!;
                                   const newItems = [...order.workItems];
                                   newItems[idx] = { ...item, unitPrice: parseFloat(e.target.value) };
                                   setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, workItems: newItems } : o));
                                }}
                             />
                             <span className="absolute right-2 top-1 text-xs text-slate-500">€</span>
                          </div>
                          <div className="col-span-1 text-center">
                            <button 
                              onClick={() => {
                                 const order = orders.find(o => o.id === isEditingOrder)!;
                                 const newItems = order.workItems.filter(i => i.id !== item.id);
                                 setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, workItems: newItems } : o));
                              }}
                              className="text-red-400 hover:text-red-300 transition"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                       </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Status Selection */}
              {isEditingOrder && (
                 <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Status</label>
                    <div className="flex space-x-2">
                       {[OrderStatus.OPEN, OrderStatus.IN_PROGRESS, OrderStatus.COMPLETED].map(status => (
                          <button
                             key={status}
                             onClick={() => {
                                const order = orders.find(o => o.id === isEditingOrder)!;
                                setOrders(orders.map(o => o.id === isEditingOrder ? { ...o, status } : o));
                             }}
                             className={`px-3 py-1 rounded-full text-sm font-medium border transition ${
                                orders.find(o => o.id === isEditingOrder)?.status === status 
                                   ? 'bg-cyan-600 text-white border-cyan-600' 
                                   : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                             }`}
                          >
                             {status}
                          </button>
                       ))}
                    </div>
                 </div>
              )}
            </div>
            
            <div className="p-6 border-t border-slate-800 bg-slate-950 flex justify-end space-x-3">
              <button 
                onClick={() => { setIsCreatingOrder(false); setIsEditingOrder(null); setAiSuggestion(""); }}
                className="px-4 py-2 rounded-lg text-slate-400 hover:bg-slate-800 font-medium transition"
              >
                Abbrechen
              </button>
              <button 
                onClick={() => {
                  if (isCreatingOrder) {
                    // Create Logic
                    const newOrder: Order = {
                      id: Date.now().toString(),
                      customerId: newOrderData.customerId!,
                      vehicleId: newOrderData.vehicleId!,
                      date: new Date().toISOString(),
                      status: OrderStatus.OPEN,
                      description: newOrderData.description || 'Neu',
                      mechanic: newOrderData.mechanic,
                      estimatedTime: newOrderData.estimatedTime,
                      workItems: []
                    };
                    setOrders([newOrder, ...orders]);
                  }
                  setIsCreatingOrder(false);
                  setIsEditingOrder(null);
                  setNewOrderData({ workItems: [] });
                  setAiSuggestion("");
                }}
                className="px-4 py-2 rounded-lg bg-cyan-600 text-white font-medium hover:bg-cyan-500 shadow-lg shadow-cyan-900/20 transition"
              >
                Speichern
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI SUGGESTION MODAL */}
      {showSuggestionModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-800">
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-indigo-900/20">
                 <div className="flex items-center space-x-2 text-indigo-400">
                    <Sparkles size={20} />
                    <h3 className="text-xl font-bold">KI Vorschläge</h3>
                 </div>
                 <button onClick={() => setShowSuggestionModal(false)}><X size={20} className="text-slate-500 hover:text-white"/></button>
              </div>
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                 <p className="text-sm text-slate-400 mb-4">
                    Folgende Positionen wurden basierend auf der Auftragsbeschreibung generiert. Bitte wählen Sie aus, was übernommen werden soll:
                 </p>
                 <div className="space-y-2">
                    {currentSuggestions.map((item, idx) => (
                       <div key={idx} className="flex items-center p-3 border border-slate-700 rounded-lg hover:bg-slate-800 transition cursor-pointer" onClick={() => {
                          const newSuggestions = [...currentSuggestions];
                          newSuggestions[idx].isSelected = !newSuggestions[idx].isSelected;
                          setCurrentSuggestions(newSuggestions);
                       }}>
                          <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${item.isSelected ? 'bg-cyan-600 border-cyan-600' : 'border-slate-500 bg-slate-800'}`}>
                             {item.isSelected && <CheckCircle size={14} className="text-white" />}
                          </div>
                          <div className="flex-1">
                             <div className="flex items-center justify-between">
                                <span className="font-bold text-white">{item.description}</span>
                                <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded text-slate-400 border border-slate-700">
                                   {item.quantity} {item.type === 'labor' ? 'Std' : 'Stk'}
                                </span>
                             </div>
                             <div className="flex items-center text-xs text-slate-500 mt-1">
                                {item.type === 'labor' ? <Wrench size={12} className="mr-1"/> : <Package size={12} className="mr-1"/>}
                                {item.type === 'labor' ? 'Arbeitszeit' : 'Material'}
                             </div>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
              <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end space-x-2">
                 <button onClick={() => setShowSuggestionModal(false)} className="px-4 py-2 text-slate-400 font-medium hover:text-white">Abbrechen</button>
                 <button onClick={handleApplySuggestions} className="px-4 py-2 bg-cyan-600 text-white rounded font-medium hover:bg-cyan-500 shadow-lg shadow-cyan-900/20">
                    Ausgewählte übernehmen ({currentSuggestions.filter(s => s.isSelected).length})
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* EMAIL PREVIEW / INTERACTION MODAL */}
      {emailPreviewData && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-2xl border-t-8 border-cyan-500 overflow-hidden max-h-[90vh] overflow-y-auto ring-1 ring-slate-700">
             <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                   <Mail className="text-slate-400" size={20}/>
                   <span className="font-semibold text-slate-200">Email Vorschau (Simulation)</span>
                </div>
                <button onClick={() => setEmailPreviewData(null)}><X size={20} className="text-slate-500 hover:text-white"/></button>
             </div>
             
             {/* Simulated Email Header */}
             <div className="p-6 space-y-4">
                <div className="text-sm space-y-1 border-b border-slate-800 pb-4 text-slate-300">
                   <p><span className="font-semibold text-slate-500 w-20 inline-block">An:</span> {emailPreviewData.customer.email} ({emailPreviewData.customer.firstName} {emailPreviewData.customer.lastName})</p>
                   <p><span className="font-semibold text-slate-500 w-20 inline-block">Betreff:</span> {emailPreviewData.subject}</p>
                </div>

                {/* Simulated Email Body (White background to simulate real email client) */}
                <div className="bg-white p-6 rounded border border-gray-300 text-sm whitespace-pre-wrap font-serif text-gray-900 leading-relaxed shadow-inner">
                   {emailPreviewData.body}
                   
                   {/* Simulated Action Button INSIDE the email */}
                   <div className="mt-8 pt-6 border-t border-gray-200">
                      <p className="mb-4 text-center font-sans text-gray-500 text-xs uppercase tracking-wide">Kundeninteraktion Simulation</p>
                      
                      <div className="text-center">
                        <button 
                           onClick={acceptProposedAppointment}
                           className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg shadow-md transform transition hover:scale-105 mb-4 sm:mb-0 sm:mr-4"
                        >
                           Termin jetzt bestätigen
                        </button>
                      </div>

                      {/* Alternative Suggestion Section */}
                      <div className="mt-6 pt-6 border-t border-gray-200">
                         {!showAltForm ? (
                            <button 
                               onClick={() => setShowAltForm(true)}
                               className="text-blue-600 hover:text-blue-800 text-sm font-medium underline flex items-center justify-center mx-auto"
                            >
                               <RefreshCw size={14} className="mr-1"/>
                               Termin passt nicht? Alternative vorschlagen
                            </button>
                         ) : (
                            <div className="bg-gray-50 p-4 rounded-lg border border-blue-100 shadow-sm animate-fade-in-up">
                               <h4 className="font-bold text-gray-700 mb-3 text-center">Alternativen Termin vorschlagen</h4>
                               <div className="grid grid-cols-2 gap-3 mb-3">
                                  <div>
                                     <label className="block text-xs text-gray-500 mb-1">Datum</label>
                                     <input 
                                       type="date" 
                                       className="w-full border p-2 rounded text-sm bg-white text-gray-900"
                                       value={altDate}
                                       onChange={(e) => setAltDate(e.target.value)}
                                     />
                                  </div>
                                  <div>
                                     <label className="block text-xs text-gray-500 mb-1">Uhrzeit</label>
                                     <input 
                                       type="time" 
                                       className="w-full border p-2 rounded text-sm bg-white text-gray-900"
                                       value={altTime}
                                       onChange={(e) => setAltTime(e.target.value)}
                                     />
                                  </div>
                               </div>
                               <div className="flex justify-between items-center">
                                  <button onClick={() => setShowAltForm(false)} className="text-xs text-gray-400 hover:text-gray-600">Abbrechen</button>
                                  <button 
                                     onClick={handleAlternativeProposal}
                                     className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700"
                                  >
                                     Vorschlag absenden
                                  </button>
                               </div>
                            </div>
                         )}
                      </div>

                      <p className="mt-4 text-center text-xs text-gray-400">
                         (Diese Schaltflächen simulieren, was der Kunde in der E-Mail sehen würde.)
                      </p>
                   </div>
                </div>
             </div>
             
             <div className="p-4 bg-slate-950 text-right">
                <button 
                   onClick={() => setEmailPreviewData(null)} 
                   className="text-slate-500 hover:text-white text-sm"
                >
                   Schließen (Ohne Aktion)
                </button>
             </div>
          </div>
        </div>
      )}

      {/* MODAL: VEHICLE HISTORY */}
      {selectedVehicleHistory && (
         <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-slate-800">
               <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                  <div className="flex items-center space-x-3">
                     <div className="bg-cyan-900/30 p-2 rounded-lg text-cyan-400">
                        <Car size={24} />
                     </div>
                     <div>
                        <h3 className="text-xl font-bold text-white">Fahrzeugakte</h3>
                        <p className="text-sm text-slate-400">
                           {selectedVehicleHistory.make} {selectedVehicleHistory.model} ({selectedVehicleHistory.licensePlate})
                        </p>
                     </div>
                  </div>
                  <button onClick={() => setSelectedVehicleHistory(null)} className="text-slate-500 hover:text-white">
                     <X size={24} />
                  </button>
               </div>

               <div className="p-6">
                  {/* Vehicle Stats Header */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                     <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                        <span className="text-xs text-slate-500 uppercase font-bold">FIN</span>
                        <p className="font-mono text-sm text-white">{selectedVehicleHistory.vin}</p>
                     </div>
                     <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                        <span className="text-xs text-slate-500 uppercase font-bold">KM-Stand</span>
                        <p className="font-medium text-white">{selectedVehicleHistory.mileage.toLocaleString()} km</p>
                     </div>
                     <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                        <span className="text-xs text-slate-500 uppercase font-bold">Baujahr</span>
                        <p className="font-medium text-white">{selectedVehicleHistory.year}</p>
                     </div>
                      <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                        <span className="text-xs text-slate-500 uppercase font-bold">Besitzer</span>
                        <p className="font-medium text-white truncate">{getCustomerName(selectedVehicleHistory.customerId)}</p>
                     </div>
                  </div>

                  <h4 className="font-bold text-lg text-white mb-4 flex items-center">
                     <History size={18} className="mr-2 text-cyan-400" />
                     Wartungs- & Reparaturhistorie
                  </h4>
                  
                  {orders.filter(o => o.vehicleId === selectedVehicleHistory.id && (o.status === OrderStatus.COMPLETED || o.status === OrderStatus.INVOICED)).length === 0 ? (
                     <div className="text-center py-12 bg-slate-950/50 rounded-lg border border-dashed border-slate-700">
                        <p className="text-slate-500">Keine abgeschlossenen Einträge für dieses Fahrzeug vorhanden.</p>
                     </div>
                  ) : (
                     <div className="space-y-6">
                        {orders
                           .filter(o => o.vehicleId === selectedVehicleHistory.id && (o.status === OrderStatus.COMPLETED || o.status === OrderStatus.INVOICED))
                           .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                           .map(order => (
                              <div key={order.id} className="border border-slate-700 rounded-lg overflow-hidden bg-slate-900">
                                 <div className="bg-slate-800 p-4 border-b border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div>
                                       <div className="flex items-center gap-2 mb-1">
                                          <span className="font-bold text-white">{new Date(order.date).toLocaleDateString()}</span>
                                          <span className="text-slate-600">|</span>
                                          <span className="font-medium text-slate-300">{order.description}</span>
                                       </div>
                                       <div className="text-xs text-slate-400 flex items-center gap-3">
                                          <span className="flex items-center"><Wrench size={12} className="mr-1"/> {order.mechanic || 'N/A'}</span>
                                          <span className="flex items-center"><Clock size={12} className="mr-1"/> {order.estimatedTime || 'N/A'}</span>
                                          {order.status === OrderStatus.INVOICED && <span className="bg-purple-900/30 text-purple-400 px-2 py-0.5 rounded flex items-center"><FileText size={10} className="mr-1"/> In Rechnung gestellt</span>}
                                       </div>
                                    </div>
                                    <div className="text-right">
                                       <p className="text-xs text-slate-500">Gesamtkosten (Netto)</p>
                                       <p className="font-bold text-lg text-white">
                                          {new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(order.workItems.reduce((s, i) => s + (i.unitPrice * i.quantity), 0))}
                                       </p>
                                    </div>
                                 </div>
                                 <div className="p-0">
                                    <table className="w-full text-sm">
                                       <thead className="bg-slate-950/50 text-slate-500 text-xs uppercase font-semibold">
                                          <tr>
                                             <th className="px-4 py-2 text-left w-16">Art</th>
                                             <th className="px-4 py-2 text-left">Beschreibung</th>
                                             <th className="px-4 py-2 text-right">Menge</th>
                                             <th className="px-4 py-2 text-right">Preis</th>
                                          </tr>
                                       </thead>
                                       <tbody className="divide-y divide-slate-800">
                                          {order.workItems.map(item => (
                                             <tr key={item.id} className="hover:bg-slate-800/50">
                                                <td className="px-4 py-2 text-slate-600">
                                                   {item.type === 'labor' ? <Wrench size={14} /> : <Package size={14} />}
                                                </td>
                                                <td className="px-4 py-2 text-slate-300">{item.description}</td>
                                                <td className="px-4 py-2 text-right text-slate-400">{item.quantity}</td>
                                                <td className="px-4 py-2 text-right font-mono text-slate-400">
                                                   {new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(item.unitPrice)}
                                                </td>
                                             </tr>
                                          ))}
                                          {order.workItems.length === 0 && (
                                             <tr><td colSpan={4} className="px-4 py-2 text-center text-slate-600 italic text-xs">Keine Positionen gelistet</td></tr>
                                          )}
                                       </tbody>
                                    </table>
                                 </div>
                              </div>
                           ))}
                     </div>
                  )}
               </div>
               <div className="p-4 bg-slate-950/50 border-t border-slate-800 text-right">
                  <button onClick={() => setSelectedVehicleHistory(null)} className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition">
                     Schließen
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* PRINT INVOICE OVERLAY */}
      {selectedInvoice && (
        <InvoiceTemplate 
          invoice={selectedInvoice.invoice} 
          order={selectedInvoice.order}
          onClose={() => setSelectedInvoice(null)} 
        />
      )}

    </div>
  );
}