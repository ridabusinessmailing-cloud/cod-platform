'use client';
import { useEffect, useState, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import { api, Log } from '@/lib/api';
import clsx from 'clsx';

const EVENT_LABELS: Record<string, { label: string; color: string }> = {
  whatsapp_sent: { label: 'WhatsApp Sent', color: 'text-teal-400' },
  whatsapp_failed: { label: 'Send Failed', color: 'text-red-400' },
  webhook_received: { label: 'Webhook In', color: 'text-blue-400' },
  webhook_rejected: { label: 'Webhook Rejected', color: 'text-orange-400' },
  auto_send: { label: 'Auto Send', color: 'text-purple-400' },
};

function StatusDot({ status }: { status: string }) {
  const colors = { success: 'bg-teal-400', error: 'bg-red-400', info: 'bg-blue-400' };
  return <span className={clsx('w-1.5 h-1.5 rounded-full inline-block mr-2', colors[status as keyof typeof colors] || 'bg-slate-500')} />;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (eventFilter !== 'all') params.event = eventFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await api.getLogs(params);
      setLogs(res.logs);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [eventFilter, statusFilter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-[220px] p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Activity Logs</h1>
          <p className="text-slate-500 text-sm mt-1">{total} events recorded</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-300 focus:outline-none focus:border-teal-500/50">
            <option value="all">All events</option>
            {Object.entries(EVENT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-300 focus:outline-none focus:border-teal-500/50">
            <option value="all">All results</option>
            <option value="success">Success</option>
            <option value="error">Error</option>
            <option value="info">Info</option>
          </select>
          <button onClick={load} className="px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200">
            ↻ Refresh
          </button>
        </div>

        {/* Log feed */}
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(20,184,166,0.1)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'rgba(14,40,37,0.8)', borderBottom: '1px solid rgba(20,184,166,0.1)' }}>
                  {['Time', 'Event', 'Order', 'Phone', 'Result', 'Message'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-600">Loading…</td></tr>
                ) : logs.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-600">No logs yet</td></tr>
                ) : (
                  logs.map((log) => {
                    const ev = EVENT_LABELS[log.event] || { label: log.event, color: 'text-slate-400' };
                    return (
                      <tr key={log._id} className="border-b hover:bg-white/2 transition-colors" style={{ borderColor: 'rgba(20,184,166,0.05)' }}>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'medium' })}
                        </td>
                        <td className={clsx('px-4 py-3 text-xs font-medium', ev.color)}>{ev.label}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{log.order_id || '—'}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{log.phone_number || '—'}</td>
                        <td className="px-4 py-3 text-xs">
                          <StatusDot status={log.status} />
                          <span className={clsx(
                            log.status === 'success' ? 'text-teal-400' :
                            log.status === 'error' ? 'text-red-400' : 'text-blue-400'
                          )}>{log.status}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-[300px] truncate" title={log.message}>{log.message}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
