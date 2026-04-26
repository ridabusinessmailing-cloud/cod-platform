'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function AutoSendToggle() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getSettings().then((s) => {
      setEnabled(s.auto_send);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const toggle = async () => {
    setSaving(true);
    try {
      const res = await api.updateSettings({ auto_send: !enabled });
      setEnabled(res.auto_send);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="flex items-center gap-4 px-5 py-3 rounded-xl"
      style={{ background: 'rgba(14,40,37,0.5)', border: '1px solid rgba(20,184,166,0.1)' }}
    >
      <div>
        <p className="text-sm font-medium text-slate-200">AUTO SEND</p>
        <p className="text-xs text-slate-500">
          {enabled ? '⚡ Active — new confirmed orders trigger WhatsApp automatically' : 'Off — send manually'}
        </p>
      </div>
      <button
        onClick={toggle}
        disabled={loading || saving}
        className="relative flex-shrink-0 w-12 h-6 rounded-full transition-all duration-300 focus:outline-none"
        style={{
          background: enabled ? '#0d9488' : '#1e3a38',
          boxShadow: enabled ? '0 0 12px rgba(13,148,136,0.4)' : 'none',
        }}
        aria-label="Toggle auto send"
      >
        <span
          className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 shadow-sm"
          style={{ left: enabled ? '26px' : '4px' }}
        />
      </button>
    </div>
  );
}
