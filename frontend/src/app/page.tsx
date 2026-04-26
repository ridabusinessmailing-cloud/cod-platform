'use client';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import StatCard from '@/components/StatCard';
import AutoSendToggle from '@/components/AutoSendToggle';
import { api, Stats } from '@/lib/api';

export default function HomePage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => null);
    const iv = setInterval(() => api.getStats().then(setStats).catch(() => null), 30000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-[220px] p-8 space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Command Center</h1>
            <p className="text-slate-500 text-sm mt-1">Real-time COD order management & WhatsApp automation</p>
          </div>
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono"
            style={{ background: 'rgba(14,40,37,0.6)', border: '1px solid rgba(20,184,166,0.15)', color: '#2dd4bf' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse-soft" />
            LIVE
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Total Orders" value={stats?.total ?? '—'} icon="◈" accent="#94a3b8" />
          <StatCard label="Confirmed" value={stats?.confirmed ?? '—'} icon="✓" accent="#14b8a6" />
          <StatCard label="Pending" value={stats?.pending ?? '—'} icon="◷" accent="#f59e0b" />
          <StatCard label="Delivered" value={stats?.delivered ?? '—'} icon="⬆" accent="#4ade80" />
          <StatCard label="Sent Today" value={stats?.sentToday ?? '—'} icon="📱" accent="#818cf8" sub="WhatsApp messages" />
        </div>

        {/* Auto Send */}
        <AutoSendToggle />

        {/* Quick links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <a href="/orders"
            className="group flex items-center gap-4 p-5 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            style={{ background: 'rgba(14,40,37,0.5)', border: '1px solid rgba(20,184,166,0.1)' }}
          >
            <div className="w-10 h-10 rounded-lg bg-teal-900/50 flex items-center justify-center text-teal-400 text-lg border border-teal-500/20">◈</div>
            <div>
              <p className="text-slate-200 font-medium">Orders Table</p>
              <p className="text-slate-500 text-xs">View, filter, and send WhatsApp messages</p>
            </div>
            <span className="ml-auto text-slate-600 group-hover:text-teal-400 transition-colors">→</span>
          </a>
          <a href="/logs"
            className="group flex items-center gap-4 p-5 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            style={{ background: 'rgba(14,40,37,0.5)', border: '1px solid rgba(20,184,166,0.1)' }}
          >
            <div className="w-10 h-10 rounded-lg bg-teal-900/50 flex items-center justify-center text-teal-400 text-lg border border-teal-500/20">◎</div>
            <div>
              <p className="text-slate-200 font-medium">Activity Logs</p>
              <p className="text-slate-500 text-xs">Track sent messages and errors</p>
            </div>
            <span className="ml-auto text-slate-600 group-hover:text-teal-400 transition-colors">→</span>
          </a>
        </div>

        {/* Webhook info */}
        <div
          className="p-5 rounded-xl"
          style={{ background: 'rgba(14,40,37,0.4)', border: '1px solid rgba(20,184,166,0.08)' }}
        >
          <h3 className="text-slate-300 font-medium text-sm mb-3">Webhook Endpoint</h3>
          <div className="font-mono text-xs text-teal-400 bg-black/30 px-4 py-3 rounded-lg">
            POST {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/webhook/orders
          </div>
          <p className="text-xs text-slate-600 mt-2">Configure this URL in your COD Network webhook settings</p>
        </div>
      </main>
    </div>
  );
}
