'use client';

interface StatCardProps {
  label: string;
  value: number | string;
  accent?: string;
  icon: string;
  sub?: string;
}

export default function StatCard({ label, value, accent = '#14b8a6', icon, sub }: StatCardProps) {
  return (
    <div
      className="relative overflow-hidden rounded-xl p-5 transition-all duration-200 hover:-translate-y-0.5"
      style={{
        background: 'rgba(14,40,37,0.5)',
        border: '1px solid rgba(20,184,166,0.1)',
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">{label}</p>
          <p className="text-3xl font-bold" style={{ color: accent }}>
            {value}
          </p>
          {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
        </div>
        <span className="text-2xl opacity-30">{icon}</span>
      </div>
      {/* Glow line */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[1px]"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}40, transparent)` }}
      />
    </div>
  );
}
