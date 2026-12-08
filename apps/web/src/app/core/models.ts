export type Role = 'admin' | 'manager' | 'viewer';
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type RangeDays = 7 | 30 | 90;

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Kpi {
  value: number;
  previous: number;
  delta: number | null;
}

export interface Overview {
  range: { from: string; to: string; days: number };
  revenue: Kpi;
  orders: Kpi;
  averageOrderValue: Kpi;
  newCustomers: Kpi;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
  orders: number;
  previousRevenue: number;
}

export interface CategorySales {
  category: string;
  revenue: number;
  units: number;
}

export interface TopProduct extends CategorySales {
  id: string;
  name: string;
  stock: number;
}

export interface StatusCount {
  status: OrderStatus;
  count: number;
}

export interface OrderSummary {
  id: string;
  number: number;
  status: OrderStatus;
  total: number;
  createdAt: string;
  customer: { id: string; name: string; email: string };
}

export interface OrderDetail extends OrderSummary {
  customer: OrderSummary['customer'] & { country: string };
  items: {
    id: string;
    quantity: number;
    unitPrice: number;
    product: { id: string; name: string; sku: string };
  }[];
  allowedTransitions: OrderStatus[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  country: string;
  createdAt: string;
  orders: number;
  lifetimeValue: number;
}
