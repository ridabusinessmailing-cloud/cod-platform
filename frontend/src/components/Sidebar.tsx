'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const nav = [
  { href: '/', label: 'Dashboard', icon: '⬡' },
  { href: '/orders', label: 'Orders', icon: '◈' },
  { href: '/logs', label: 'Logs', icon: '◎' },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside
      className="fixed left-0 top-0 h-full w-[220px] flex flex-col z-50"
      style={{ background: 'rgba(5,15,14,0.98)', borderRight: '1px solid rgba(20,184,166,0.1)' }}
    >
      {/* Logo */}
      <div className="px-6 py-8">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
            style={{ background: 'linear-gradient(135deg, #14b8a6, #0d9488)', color: '#fff' }}
          >
            C
          </div>
          <div>
            <div className="text-white font-semibold text-sm leading-tight">COD Command</div>
            <div className="text-teal-500 text-xs font-mono">v1.0</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-1">
        {nav.map((item) => {
          const active = path === item.href || (item.href !== '/' && path.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                active
                  ? 'bg-teal-900/40 text-teal-300 border border-teal-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              )}
            >
              <span className="text-base opacity-70">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-white/5">
        <div className="text-xs text-slate-600 font-mono">COD Network Integration</div>
      </div>
    </aside>
  );
}
