import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { BarChart3, TrendingUp, Users, Ticket, DollarSign, Loader2 } from 'lucide-react';
import api from '../../lib/api';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#ef4444'];

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [byStage, setByStage] = useState([]);
  const [overTime, setOverTime] = useState([]);
  const [byCategory, setByCategory] = useState([]);
  const [sentiment, setSentiment] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/analytics/leads-by-stage'),
      api.get('/analytics/leads-over-time'),
      api.get('/analytics/tickets-by-category'),
      api.get('/analytics/sentiment-distribution')
    ]).then(([o, stage, time, cat, sent]) => {
      setOverview(o.data);
      setByStage(stage.data);
      setOverTime(time.data);
      setByCategory(cat.data);

      const sentData = Object.entries(sent.data).map(([name, value]) => ({ name, value }));
      setSentiment(sentData);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-brand-400" size={32} /></div>;

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Analytics Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Real-time pipeline value, lead velocities, support categories, and customer sentiments</p>
      </div>

      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center"><Users size={18} /></div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wide">Total Leads</p>
              <p className="text-2xl font-bold text-slate-100">{overview.leads.total}</p>
            </div>
          </div>
          <div className="card-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center"><TrendingUp size={18} /></div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wide">Conversion Rate</p>
              <p className="text-2xl font-bold text-slate-100">{overview.leads.conversionRate}%</p>
            </div>
          </div>
          <div className="card-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center"><Ticket size={18} /></div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wide">Open Tickets</p>
              <p className="text-2xl font-bold text-slate-100">{overview.tickets.open}</p>
            </div>
          </div>
          <div className="card-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-400 flex items-center justify-center"><DollarSign size={18} /></div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wide">Active Pipeline</p>
              <p className="text-2xl font-bold text-slate-100">${overview.pipeline.value.toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Stage Funnel */}
        <div className="card">
          <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2"><BarChart3 size={16} /> Sales Stage Pipeline</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="stage" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.1)' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead velocity */}
        <div className="card">
          <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2"><TrendingUp size={16} /> Lead Acquisition Velocity</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.1)' }} />
                <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ticket Sentiment */}
        <div className="card">
          <h3 className="font-semibold text-slate-200 mb-4">Ticket Sentiment Distribution</h3>
          <div className="h-64 flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sentiment} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {sentiment.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend formatter={(v, entry, idx) => <span className="text-xs text-slate-300">{sentiment[idx]?.name || v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ticket Categories */}
        <div className="card">
          <h3 className="font-semibold text-slate-200 mb-4">Support Ticket Categories</h3>
          <div className="h-64 flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                <YAxis dataKey="category" type="category" stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
