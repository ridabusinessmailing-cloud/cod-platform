'use client';
import { useState, useEffect, useCallback } from 'react';
import { api, Order } from '@/lib/api';
import clsx from 'clsx';

const STATUS_MAP = {
  confirmed: { label: 'Confirmed', cls: 'status-confirmed' },
  pending: { label: 'Pending', cls: 'status-pending' },
  delivered: { label: 'Delivered', cls: 'status-delivered' },
  cancelled: { label: 'Cancelled', cls: 'status-cancelled' },
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

export default function OrdersTable() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '50' };
      if (status !== 'all') params.status = status;
      if (search) params.search = search;
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await api.getOrders(params);
      setOrders(res.orders);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [page, status, search, from, to]);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const confirmedIds = orders
    .filter((o) => o.status === 'confirmed' && !o.message_sent)
    .map((o) => o._id);

  const selectAllConfirmed = () => {
    setSelected(new Set(confirmedIds));
  };

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const sendSelected = async () => {
    if (selected.size === 0) return;
    setSending(true);
    try {
      const res = await api.sendWhatsApp(Array.from(selected));
      const { sent, failed } = res.results;
      showToast(
        `✓ Sent: ${sent.length} | ✗ Failed: ${failed.length}`,
        failed.length > 0 ? 'error' : 'success'
      );
      setSelected(new Set());
      load();
    } catch (e: unknown) {
      showToast((e as Error).message || 'Send failed', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Toast */}
      {toast && (
        <div
          className={clsx(
            'fixed top-5 right-5 z-50 px-5 py-3 rounded-xl text-sm font-medium shadow-xl animate-slide-up',
            toast.type === 'success'
              ? 'bg-teal-900/90 text-teal-200 border border-teal-500/30'
              : 'bg-red-900/90 text-red-200 border border-red-500/30'
          )}
        >
          {toast.msg}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search name / phone / order ID…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-[200px] px-4 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/20"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-300 focus:outline-none focus:border-teal-500/50"
        >
          <option value="all">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-400 focus:outline-none focus:border-teal-500/50" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-400 focus:outline-none focus:border-teal-500/50" />
        <button onClick={load} className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10 transition-colors">
          ↻ Refresh
        </button>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={selectAllConfirmed}
          disabled={confirmedIds.length === 0}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-all border text-teal-300 border-teal-500/30 hover:bg-teal-900/30 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          ◻ Select All Confirmed ({confirmedIds.length})
        </button>

        {selected.size > 0 && (
          <button
            onClick={sendSelected}
            disabled={sending}
            className="px-5 py-2 rounded-lg text-sm font-semibold transition-all text-white"
            style={{
              background: sending
                ? 'rgba(13,148,136,0.5)'
                : 'linear-gradient(135deg, #14b8a6, #0d9488)',
              boxShadow: '0 0 20px rgba(13,148,136,0.3)',
            }}
          >
            {sending ? '⟳ Sending…' : `📱 Send WhatsApp to ${selected.size} order${selected.size > 1 ? 's' : ''}`}
          </button>
        )}

        <span className="text-xs text-slate-600 ml-auto">
          {total} orders total
        </span>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(20,184,166,0.1)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(14,40,37,0.8)', borderBottom: '1px solid rgba(20,184,166,0.1)' }}>
                <th className="w-10 px-4 py-3 text-left text-xs text-slate-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    checked={selected.size > 0 && confirmedIds.every((id) => selected.has(id))}
                    onChange={(e) => e.target.checked ? selectAllConfirmed() : setSelected(new Set())}
                    className="accent-teal-500"
                  />
                </th>
                {['Order ID', 'Customer', 'Phone', 'Product', 'City', 'Status', 'WhatsApp', 'Date'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-600">
                    <div className="inline-block w-5 h-5 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mr-2" />
                    Loading orders…
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-600">No orders found</td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isConfirmed = order.status === 'confirmed';
                  const isSelected = selected.has(order._id);
                  const canSelect = isConfirmed && !order.message_sent;
                  const st = STATUS_MAP[order.status] || STATUS_MAP.pending;

                  return (
                    <tr
                      key={order._id}
                      className={clsx(
                        'border-b transition-colors cursor-pointer',
                        isConfirmed && 'row-confirmed',
                        isSelected && 'bg-teal-900/20',
                        'hover:bg-white/3'
                      )}
                      style={{ borderColor: 'rgba(20,184,166,0.06)' }}
                      onClick={() => canSelect && toggle(order._id)}
                    >
                      <td className="px-4 py-3">
                        {canSelect && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggle(order._id)}
                            onClick={(e) => e.stopPropagation()}
                            className="accent-teal-500"
                          />
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{order.order_id}</td>
                      <td className="px-4 py-3 text-slate-200 font-medium whitespace-nowrap">{order.full_name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{order.phone_number}</td>
                      <td className="px-4 py-3 text-slate-300 max-w-[180px] truncate" title={order.product_name}>{order.product_name}</td>
                      <td className="px-4 py-3 text-slate-400">{order.city || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', st.cls)}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {order.message_sent ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                            Sent
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{fmt(order.createdAt)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {total > 50 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 disabled:opacity-30">
            ← Prev
          </button>
          <span className="text-sm text-slate-500">Page {page} of {Math.ceil(total / 50)}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / 50)}
            className="px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 disabled:opacity-30">
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
