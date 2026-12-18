import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Ticket, TrendingUp, DollarSign, ArrowUpRight,
  Target, Sparkles, Clock, CheckCircle, UserPlus, PenLine, BookOpen, ChevronRight
} from 'lucide-react';
import api from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

function KPICard({ icon: Icon, label, value, sub, tone, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="card card-hover p-5"
    >
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">{label}</p>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tone}`}>
          <Icon size={16} strokeWidth={1.9} />
        </div>
      </div>
      <p className="stat-value mt-3">{value}</p>
      {sub && <p className="text-xs text-ink-400 mt-2">{sub}</p>}
    </motion.div>
  );
}

function PriorityLeads({ recs }) {
  if (!recs?.length) return null;
  return (
    <div className="card p-0 h-full">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-sand-200">
        <Target size={15} className="text-forest-600" />
        <h3 className="text-sm font-semibold text-ink-800 font-sans">Today’s priorities</h3>
        <span className="ml-auto badge badge-green text-[9px]"><Sparkles size={9} /> AI</span>
      </div>
      <div className="divide-y divide-sand-100">
        {recs.slice(0, 4).map((r, i) => (
          <div key={r.leadId || i} className="flex items-start gap-3 px-5 py-3.5 hover:bg-sand-50/70 transition-colors">
            <span className="font-display text-sm text-forest-600 w-5 flex-shrink-0 pt-0.5">{String(i + 1).padStart(2, '0')}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink-800 truncate">{r.leadName}</p>
              <p className="text-xs text-ink-400 truncate mt-0.5">{r.reason}</p>
            </div>
            <span className="badge badge-gray text-[9px] flex-shrink-0">{r.action}</span>
          </div>
        ))}
      </div>
      <Link to="/leads" className="flex items-center justify-center gap-1 px-5 py-3 text-xs font-medium text-forest-700 hover:bg-sand-50 border-t border-sand-200 transition-colors">
        Open pipeline <ArrowUpRight size={12} />
      </Link>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const [overview, setOverview] = useState(null);
  const [recs, setRecs] = useState([]);
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/ai/sales-recommendations'),
      api.get('/tickets?limit=5&status=OPEN'),
    ]).then(([o, r, t]) => {
      setOverview(o.data);
      setRecs(r.data);
      setRecentTickets(t.data.tickets || []);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const PRIORITY_BADGE = { LOW: 'badge-gray', MEDIUM: 'badge-blue', HIGH: 'badge-yellow', URGENT: 'badge-red' };
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 skeleton" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 skeleton rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="h-80 skeleton rounded-2xl" />
          <div className="xl:col-span-2 h-80 skeleton rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Overview</p>
          <h1 className="page-title">
            {greeting}, <span className="gradient-text">{user?.firstName}</span>.
          </h1>
          <p className="page-subtitle">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · Here is how your workspace is moving.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-forest-50 border border-forest-100 text-forest-800 text-xs font-medium self-start sm:self-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-forest-500" />
          Assistant active
        </div>
      </div>

      {/* KPI Cards */}
      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KPICard icon={Users} label="Total Leads" value={overview.leads.total} sub={`${overview.leads.won} won · ${overview.leads.lost} lost`} tone="bg-forest-50 text-forest-700" delay={0} />
          <KPICard icon={TrendingUp} label="Conversion Rate" value={`${overview.leads.conversionRate}%`} sub="All-time win rate" tone="bg-sky-50 text-sky-700" delay={0.05} />
          <KPICard icon={Ticket} label="Open Tickets" value={overview.tickets.open} sub={`${overview.tickets.resolved} resolved`} tone="bg-amber-50 text-amber-700" delay={0.1} />
          <KPICard icon={DollarSign} label="Pipeline Value" value={`$${(overview.pipeline.value / 1000).toFixed(0)}K`} sub="Active deals" tone="bg-clay-50 text-clay-700" delay={0.15} />
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1">
          <PriorityLeads recs={recs} />
        </div>

        {/* Recent tickets */}
        <div className="xl:col-span-2 card p-0">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-sand-200">
            <Ticket size={15} className="text-clay-600" />
            <h3 className="text-sm font-semibold text-ink-800 font-sans">Recent open tickets</h3>
            <Link to="/tickets" className="ml-auto text-xs font-medium text-forest-700 hover:text-forest-800 flex items-center gap-1">
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-sand-100">
            {recentTickets.length === 0 && (
              <div className="text-center py-14 text-ink-400">
                <CheckCircle size={30} className="mx-auto mb-2 text-forest-400" />
                <p className="text-sm">No open tickets — a clear desk.</p>
              </div>
            )}
            {recentTickets.map(t => (
              <Link key={t.id} to={`/tickets/${t.id}`} className="block">
                <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-sand-50/70 transition-colors">
                  <div className={`w-1 h-9 rounded-full flex-shrink-0 ${t.priority === 'URGENT' ? 'bg-clay-500' : t.priority === 'HIGH' ? 'bg-amber-500' : 'bg-sand-300'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-800 truncate">{t.subject}</p>
                    <p className="text-xs text-ink-400 flex items-center gap-1 mt-0.5">
                      <Clock size={10} />
                      {new Date(t.createdAt).toLocaleDateString()}
                      <span className="mx-1 text-ink-300">·</span>
                      {t.customer?.name || 'Unassigned'}
                    </p>
                  </div>
                  <span className={`badge ${PRIORITY_BADGE[t.priority] || 'badge-gray'} flex-shrink-0`}>{t.priority}</span>
                  <ChevronRight size={15} className="text-ink-300 flex-shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <p className="eyebrow mb-3">Quick actions</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { to: '/leads', icon: UserPlus, label: 'Add a lead', desc: 'Start a new opportunity' },
            { to: '/tickets', icon: Ticket, label: 'Raise a ticket', desc: 'Log a support request' },
            { to: '/email', icon: PenLine, label: 'Compose email', desc: 'Draft with the assistant' },
            { to: '/knowledge', icon: BookOpen, label: 'Ask knowledge', desc: 'Search your documents' },
          ].map(a => (
            <Link key={a.to} to={a.to}>
              <div className="group card card-hover p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sand-100 text-forest-700 flex items-center justify-center flex-shrink-0 group-hover:bg-forest-50 transition-colors">
                  <a.icon size={17} strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-800 truncate">{a.label}</p>
                  <p className="text-[11px] text-ink-400 truncate">{a.desc}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
