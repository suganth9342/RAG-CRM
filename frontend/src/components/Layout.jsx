import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Users, UserCheck, Ticket, Calendar,
  Mail, BarChart3, BookOpen, LogOut, Zap, ChevronRight,
  Bell, Settings, Brain
} from 'lucide-react';
import api from '../lib/api';
import ChatWidget from './ChatWidget';

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/leads', icon: Users, label: 'Leads' },
  { to: '/customers', icon: UserCheck, label: 'Customers' },
  { to: '/tickets', icon: Ticket, label: 'Support Tickets' },
  { to: '/meetings', icon: Calendar, label: 'Meetings' },
  { to: '/email', icon: Mail, label: 'Email' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/knowledge', icon: BookOpen, label: 'Knowledge Base' },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [aiStatus, setAiStatus] = useState({ mode: 'mock', provider: 'mock', model: '' });

  useEffect(() => {
    api.get('/ai/mode')
      .then(({ data }) => setAiStatus(data))
      .catch(() => {});
  }, []);

  const aiLabel = aiStatus.mode === 'mock'
    ? 'AI Active — Mock Mode'
    : `AI Active — ${aiStatus.provider?.charAt(0).toUpperCase()}${aiStatus.provider?.slice(1)}${aiStatus.model ? ` (${aiStatus.model})` : ''}`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}` : '?';

  return (
    <div className="flex h-screen overflow-hidden bg-surface-950">
      {/* Sidebar */}
      <aside className="w-[260px] flex-shrink-0 bg-surface-900 border-r border-slate-700/50 flex flex-col">
        {/* Logo */}
        <div className="h-16 flex items-center px-5 border-b border-slate-700/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
              <Brain size={16} className="text-white" />
            </div>
            <div>
              <span className="font-bold text-slate-100 text-sm">NexusAI</span>
              <span className="text-xs text-slate-500 block -mt-0.5">CRM Platform</span>
            </div>
          </div>
        </div>

        {/* AI Mode Badge */}
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
            <span className="text-xs text-emerald-400 font-medium truncate" title={aiLabel}>{aiLabel}</span>
            <Zap size={10} className="text-emerald-400 ml-auto flex-shrink-0" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 pb-4 space-y-0.5 overflow-y-auto no-scrollbar">
          <p className="px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Main Menu</p>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} className="flex-shrink-0" />
              <span>{label}</span>
              {to === '/tickets' && (
                <span className="ml-auto badge badge-red text-[10px] px-1.5 py-0.5">Live</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-slate-700/50">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-700/30 transition-colors">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-violet-500 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-[10px] text-slate-500 capitalize truncate">{user?.role?.replace(/_/g, ' ').toLowerCase()}</p>
            </div>
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-400 transition-colors" title="Logout">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-16 flex items-center justify-between px-6 bg-surface-950/80 backdrop-blur-md border-b border-slate-700/50 flex-shrink-0">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span className="text-slate-600">/</span>
            <span className="text-slate-300">Welcome back, <span className="text-brand-300 font-medium">{user?.firstName}</span></span>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative btn-ghost rounded-xl p-2">
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
            </button>
            <button className="btn-ghost rounded-xl p-2">
              <Settings size={16} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            key={window.location.pathname}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Floating chat widget */}
      <ChatWidget />
    </div>
  );
}
