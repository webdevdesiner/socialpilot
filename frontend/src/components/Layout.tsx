import { NavLink } from 'react-router-dom';
import {
  Bot,
  History,
  Image,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
} from 'lucide-react';

const nav = [
  { to: '/', label: 'Início', icon: LayoutDashboard },
  { to: '/automations', label: 'Automações', icon: Bot },
  { to: '/messages', label: 'Mensagens', icon: MessageSquare },
  { to: '/posts', label: 'Publicações', icon: Image },
  { to: '/history', label: 'Histórico', icon: History },
  { to: '/settings', label: 'Config.', icon: Settings },
];

const desktopNav = nav.filter((n) => n.to !== '/settings');

export function Layout({
  children,
  onLogout,
}: {
  children: React.ReactNode;
  onLogout: () => void;
}) {
  return (
    <div className="min-h-screen bg-canvas md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
        <div className="border-b border-slate-100 px-5 py-6">
          <p className="text-xl font-bold text-brand">SocialPilot FG</p>
          <p className="mt-1 text-sm text-slate-500">Automação Instagram</p>
        </div>
        <NavList items={nav} />
        <button
          type="button"
          onClick={onLogout}
          className="tap-target mx-3 mb-4 flex items-center gap-3 rounded-xl px-3 text-sm text-slate-600 hover:bg-slate-50"
        >
          <LogOut className="h-5 w-5" />
          Sair
        </button>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col pb-24 md:pb-0">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
          <p className="text-center text-lg font-semibold text-brand">SocialPilot FG</p>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 md:px-8 md:py-8">{children}</main>

        <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white px-1 pb-[env(safe-area-inset-bottom)] pt-1 md:hidden">
          <div className="mx-auto flex max-w-lg justify-between">
            {desktopNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex min-h-12 min-w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium ${
                    isActive ? 'text-brand' : 'text-slate-500'
                  }`
                }
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}

function NavList({ items }: { items: typeof nav }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            `tap-target flex items-center gap-3 rounded-xl px-3 text-sm font-medium ${
              isActive ? 'bg-brand/10 text-brand-dark' : 'text-slate-600 hover:bg-slate-50'
            }`
          }
        >
          <item.icon className="h-5 w-5 shrink-0" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}