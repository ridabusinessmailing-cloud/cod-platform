const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export interface Order {
  _id: string;
  order_id: string;
  full_name: string;
  phone_number: string;
  product_name: string;
  city: string;
  status: 'pending' | 'confirmed' | 'delivered' | 'cancelled';
  message_sent: boolean;
  message_sent_at: string | null;
  createdAt: string;
}

export interface OrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  pages: number;
}

export interface Stats {
  total: number;
  confirmed: number;
  pending: number;
  delivered: number;
  sentToday: number;
}

export interface Log {
  _id: string;
  event: string;
  order_id: string | null;
  phone_number: string | null;
  status: 'success' | 'error' | 'info';
  message: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export const api = {
  getOrders: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return req<OrdersResponse>(`/api/orders?${qs}`);
  },
  getStats: () => req<Stats>('/api/orders/stats'),
  sendWhatsApp: (orderIds: string[]) =>
    req<{ success: boolean; results: { sent: string[]; failed: { id: string; reason: string }[]; skipped: string[] } }>(
      '/api/orders/send-whatsapp',
      { method: 'POST', body: JSON.stringify({ orderIds }) }
    ),
  updateStatus: (id: string, status: string) =>
    req<Order>(`/api/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getLogs: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return req<{ logs: Log[]; total: number }>(`/api/logs?${qs}`);
  },
  getSettings: () => req<{ auto_send: boolean }>('/api/settings'),
  updateSettings: (settings: { auto_send: boolean }) =>
    req<{ success: boolean; auto_send: boolean }>('/api/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    }),
};
