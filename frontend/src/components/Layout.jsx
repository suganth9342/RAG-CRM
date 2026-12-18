import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Users, UserCheck, Ticket, Calendar,
  Mail, BarChart3, BookOpen, LogOut, ChevronRight,
  Bell, Settings, Search, Sparkles, Command
} from 'lucide-react';
import api from '../lib/api';
import ChatWidget from './ChatWidget';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/leads', icon: Users, label: 'Leads' },
      { to: '/customers', icon: UserCheck, label: 'Customers' },
      { to: '/tickets', icon: Ticket, label: 'Support' },
    ],
  },
  {
    label: 'Engagement',
    items: [
      { to: '/meetings', icon: Calendar, label: 'Meetings' },
      { to: '/email', icon: Mail, label: 'Email Studio' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/analytics', icon: BarChart3, label: 'Analytics' },
      { to: '/knowledge', icon: BookOpen, label: 'Knowledge Base' },
    ],
  },
];

const PAGE_LABELS = {
  '/dashboard': 'Dashboard',
  '/leads': 'Leads',
  '/customers': 'Customers',
  '/tickets': 'Support',
  '/meetings': 'Meetings',
  '/email': 'Email Studio',
  '/analytics': 'Analytics',
  '/knowledge': 'Knowledge Base',
};

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [aiStatus, setAiStatus] = useState({ mode: 'mock', provider: 'mock', model: '' });

  useEffect(() => {
    api.get('/ai/mode')
      .then(({ data }) => setAiStatus(data))
      .catch(() => {});
  }, []);

  const aiLabel = aiStatus.mode === 'mock'
    ? 'Demo intelligence'
    : `${aiStatus.provider?.charAt(0).toUpperCase()}${aiStatus.provider?.slice(1)}${aiStatus.model ? ` · ${aiStatus.model}` : ''}`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}` : '?';

  const basePath = '/' + (location.pathname.split('/')[1] || 'dashboard');
  const pageLabel = PAGE_LABELS[basePath] || 'Workspace';

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* ── Sidebar ── */}
      <aside className="w-[276px] flex-shrink-0 bg-paper border-r border-sand-200 flex flex-col">
        {/* Brand */}
        <div className="h-[72px] flex items-center px-5 border-b border-sand-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-forest-700 flex items-center justify-center shadow-sm">
              <span className="font-display text-lg font-semibold text-white leading-none">அ</span>
            </div>
            <div className="leading-tight">
              <span className="font-display text-[17px] font-semibold text-ink-900">அறம் <span className="text-forest-700">AI</span></span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-ink-400 mt-0.5">Revenue Workspace</span>
            </div>
          </div>
        </div>

        {/* Intelligence status */}
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-forest-50 border border-forest-100">
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span className="animate-pulse-soft absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-forest-600" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.14em] text-forest-600 font-semibold">Assistant</p>
              <p className="text-[11px] text-forest-800 truncate" title={aiLabel}>{aiLabel}</p>
            </div>
            <Sparkles size={13} className="ml-auto text-forest-500 flex-shrink-0" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto no-scrollbar">
          {NAV_GROUPS.map(group => (
            <div key={group.label}>
              <p className="sidebar-section">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} className="flex-shrink-0" strokeWidth={1.8} />
                    <span>{label}</span>
                    {to === '/tickets' && (
                      <span className="ml-auto inline-flex items-center rounded-full bg-clay-100 px-1.5 py-0.5 text-[9px] font-bold text-clay-700">LIVE</span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-sand-200">
          <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-sand-50 transition-colors">
            <div className="w-9 h-9 rounded-full avatar text-xs flex-shrink-0">{initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink-800 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-[10px] uppercase tracking-wide text-ink-400 truncate">{user?.role?.replace(/_/g, ' ').toLowerCase()}</p>
            </div>
            <button onClick={handleLogout} className="text-ink-400 hover:text-clay-600 transition-colors p-1" title="Sign out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-[72px] flex items-center justify-between gap-4 px-8 bg-canvas/85 backdrop-blur-md border-b border-sand-200 flex-shrink-0">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-ink-400">Workspace</span>
            <ChevronRight size={14} className="text-ink-300 flex-shrink-0" />
            <span className="font-medium text-ink-800 truncate">{pageLabel}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative hidden lg:block">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                className="w-64 bg-paper border border-sand-200 rounded-lg pl-9 pr-12 py-2 text-sm text-ink-700 placeholder-ink-400 focus:outline-none focus:ring-2 focus:ring-forest-500/20 focus:border-forest-400 transition"
                placeholder="Search workspace…"
                aria-label="Search workspace"
              />
              <span className="kbd absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                <Command size={9} />K
              </span>
            </div>
            <button className="relative btn-ghost rounded-lg p-2.5" aria-label="Notifications">
              <Bell size={17} strokeWidth={1.8} />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-clay-500 rounded-full ring-2 ring-canvas" />
            </button>
            <button className="btn-ghost rounded-lg p-2.5" aria-label="Settings">
              <Settings size={17} strokeWidth={1.8} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              key={location.pathname}
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>

      <ChatWidget />
    </div>
  );
}
