
export enum OrderStatus {
  OPEN = 'Offen',
  IN_PROGRESS = 'In Bearbeitung',
  COMPLETED = 'Abgeschlossen',
  INVOICED = 'Abgerechnet'
}

export interface Customer {
  id: string;
  company?: string;
  firstName: string;
  lastName: string;
  street: string;
  zip: string;
  city: string;
  phone: string;
  email: string;
}

export interface Vehicle {
  id: string;
  customerId: string;
  make: string;
  model: string;
  licensePlate: string;
  vin: string;
  mileage: number;
  year: number;
  lastInspectionDate?: string; // Date of last HU
}

export interface WorkItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number; // Netto
  type: 'labor' | 'part';
}

export interface Order {
  id: string;
  customerId: string;
  vehicleId: string;
  date: string;
  status: OrderStatus;
  description: string; // Initial problem description
  workItems: WorkItem[];
  notes?: string;
  mechanic?: string;
  estimatedTime?: string;
}

export interface Invoice {
  id: string;
  orderId: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  subtotal: number;
  taxAmount: number;
  total: number;
  customerSnapshot: Customer; // Snapshot in case customer data changes
  vehicleSnapshot: Vehicle;
}

export interface Appointment {
  id: string;
  customerId: string;
  vehicleId: string;
  date: string;
  time: string;
  description: string;
  status: 'scheduled' | 'converted' | 'cancelled' | 'pending_customer_response';
  orderId?: string;
}

export type Tab = 'dashboard' | 'customers' | 'vehicles' | 'appointments' | 'orders' | 'invoices' | 'notifications';