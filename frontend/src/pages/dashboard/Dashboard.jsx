import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Ticket, TrendingUp, DollarSign, ArrowUpRight,
  Brain, Target, Zap, AlertTriangle, CheckCircle, Clock
} from 'lucide-react';
import api from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

function KPICard({ icon: Icon, label, value, sub, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="card card-hover"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-bold text-slate-100 mt-2">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} />
        </div>
      </div>
    </motion.div>
  );
}

function SalesPriorityCard({ recs }) {
  if (!recs?.length) return null;
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Target size={16} className="text-brand-400" />
        <h3 className="font-semibold text-slate-200">Today's Priority Leads</h3>
        <span className="ml-auto badge badge-purple">AI Recommended</span>
      </div>
      <div className="space-y-3">
        {recs.slice(0, 4).map((r, i) => (
          <div key={r.leadId || i} className="flex items-center gap-3 p-3 rounded-xl bg-surface-800/50 hover:bg-surface-800 transition-colors">
            <div className="w-7 h-7 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
              {r.priority}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{r.leadName}</p>
              <p className="text-xs text-slate-500 truncate">{r.reason}</p>
            </div>
            <span className="badge badge-blue text-[10px] flex-shrink-0">{r.action}</span>
          </div>
        ))}
      </div>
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

  const SENTIMENT_COLOR = { POSITIVE: 'text-emerald-400', NEUTRAL: 'text-slate-400', NEGATIVE: 'text-red-400' };
  const PRIORITY_COLOR = { LOW: 'badge-gray', MEDIUM: 'badge-blue', HIGH: 'badge-yellow', URGENT: 'badge-red' };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-28 skeleton" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},
            <span className="gradient-text ml-2">{user?.firstName}</span> 👋
          </h1>
          <p className="text-slate-400 text-sm mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-300 text-sm">
          <Brain size={14} />
          <span>AI Mode Active</span>
          <Zap size={12} />
        </div>
      </div>

      {/* KPI Cards */}
      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KPICard icon={Users} label="Total Leads" value={overview.leads.total} sub={`${overview.leads.won} won · ${overview.leads.lost} lost`} color="bg-brand-500/20 text-brand-400" delay={0} />
          <KPICard icon={TrendingUp} label="Conversion Rate" value={`${overview.leads.conversionRate}%`} sub="All-time win rate" color="bg-emerald-500/20 text-emerald-400" delay={0.05} />
          <KPICard icon={Ticket} label="Open Tickets" value={overview.tickets.open} sub={`${overview.tickets.resolved} resolved`} color="bg-amber-500/20 text-amber-400" delay={0.1} />
          <KPICard icon={DollarSign} label="Pipeline Value" value={`$${(overview.pipeline.value / 1000).toFixed(0)}K`} sub="Active deals" color="bg-violet-500/20 text-violet-400" delay={0.15} />
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* AI Sales Recommendations */}
        <div className="xl:col-span-1">
          <SalesPriorityCard recs={recs} />
        </div>

        {/* Recent Open Tickets */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center gap-2 mb-4">
            <Ticket size={16} className="text-amber-400" />
            <h3 className="font-semibold text-slate-200">Recent Open Tickets</h3>
            <Link to="/tickets" className="ml-auto text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="space-y-2">
            {recentTickets.length === 0 && (
              <div className="text-center py-8 text-slate-500">
                <CheckCircle size={32} className="mx-auto mb-2 text-emerald-500/50" />
                <p>No open tickets — great job!</p>
              </div>
            )}
            {recentTickets.map(t => (
              <Link key={t.id} to={`/tickets/${t.id}`}>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-800/50 hover:bg-surface-800 transition-colors">
                  <div className={`w-1.5 h-10 rounded-full flex-shrink-0 ${t.priority === 'URGENT' ? 'bg-red-500' : t.priority === 'HIGH' ? 'bg-amber-500' : 'bg-slate-600'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">{t.subject}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock size={10} />
                      {new Date(t.createdAt).toLocaleDateString()}
                      <span className={`ml-2 font-medium ${SENTIMENT_COLOR[t.sentiment] || 'text-slate-400'}`}>
                        {t.sentiment === 'NEGATIVE' ? '😟' : t.sentiment === 'POSITIVE' ? '😊' : '😐'}
                      </span>
                    </p>
                  </div>
                  <span className={`badge ${PRIORITY_COLOR[t.priority] || 'badge-gray'} flex-shrink-0 text-[10px]`}>{t.priority}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/leads', icon: '➕', label: 'Add Lead', color: 'from-brand-600/20 to-brand-700/20 border-brand-500/30 hover:border-brand-500/60' },
          { to: '/tickets', icon: '🎫', label: 'New Ticket', color: 'from-amber-600/20 to-amber-700/20 border-amber-500/30 hover:border-amber-500/60' },
          { to: '/email', icon: '✉️', label: 'Compose Email', color: 'from-emerald-600/20 to-emerald-700/20 border-emerald-500/30 hover:border-emerald-500/60' },
          { to: '/knowledge', icon: '🧠', label: 'Ask Knowledge', color: 'from-violet-600/20 to-violet-700/20 border-violet-500/30 hover:border-violet-500/60' },
        ].map(a => (
          <Link key={a.to} to={a.to}>
            <div className={`p-4 rounded-2xl bg-gradient-to-br border transition-all hover:-translate-y-0.5 ${a.color} cursor-pointer`}>
              <span className="text-2xl">{a.icon}</span>
              <p className="text-sm font-medium text-slate-200 mt-2">{a.label}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
