import { NavLink } from 'react-router-dom';
import {
  Bot,
  History,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  X,
} from 'lucide-react';
import { useState } from 'react';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/automations', label: 'Automações', icon: Bot },
  { to: '/messages', label: 'Mensagens', icon: MessageSquare },
  { to: '/posts', label: 'Publicações', icon: Image },
  { to: '/history', label: 'Histórico', icon: History },
  { to: '/settings', label: 'Configurações', icon: Settings },
];

export function Layout({
  children,
  onLogout,
}: {
  children: React.ReactNode;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);

  const NavItems = () => (
    <nav className="flex flex-col gap-1 p-4">
      {nav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'bg-brand/10 text-brand-dark' : 'text-slate-600 hover:bg-slate-100'
            }`
          }
        >
          <item.icon className="h-4 w-4 shrink-0" />
          {item.label}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onLogout}
        className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
      >
        <LogOut className="h-4 w-4" />
        Sair
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:block">
        <div className="border-b border-slate-100 px-5 py-5">
          <p className="text-lg font-semibold text-brand">SocialPilot FG</p>
          <p className="text-xs text-slate-500">Meta API · Unified Login</p>
        </div>
        <NavItems />
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menu">
            <Menu className="h-6 w-6 text-slate-700" />
          </button>
          <span className="font-semibold text-brand">SocialPilot FG</span>
          <div className="w-6" />
        </header>

        {open && (
          <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)}>
            <aside
              className="h-full w-72 bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b px-4 py-4">
                <span className="font-semibold text-brand">SocialPilot FG</span>
                <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <NavItems />
            </aside>
          </div>
        )}

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}