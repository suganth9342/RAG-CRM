import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { BarChart3, TrendingUp, Users, Ticket, DollarSign, Loader2, Activity } from 'lucide-react';
import api from '../../lib/api';

const COLORS = ['#276545', '#4e9e6d', '#7cbd93', '#b39d76', '#d65b32', '#95341b'];

const TOOLTIP_STYLE = {
  background: '#fffdf8',
  border: '1px solid #ece2cf',
  borderRadius: '10px',
  boxShadow: '0 12px 32px -16px rgba(26,33,29,0.35)',
  fontSize: '12px',
  color: '#2b352f',
};
const AXIS_TICK = { fill: '#9a815d', fontSize: 11 };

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

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-forest-600" size={30} /></div>;

  const stats = overview ? [
    { icon: Users, label: 'Total Leads', value: overview.leads.total, tone: 'bg-forest-50 text-forest-700' },
    { icon: TrendingUp, label: 'Conversion Rate', value: `${overview.leads.conversionRate}%`, tone: 'bg-sky-50 text-sky-700' },
    { icon: Ticket, label: 'Open Tickets', value: overview.tickets.open, tone: 'bg-amber-50 text-amber-700' },
    { icon: DollarSign, label: 'Active Pipeline', value: `$${overview.pipeline.value.toLocaleString()}`, tone: 'bg-clay-50 text-clay-700' },
  ] : [];

  return (
    <div className="space-y-7 animate-fade-in max-w-6xl">
      <div>
        <p className="eyebrow mb-2">Insights</p>
        <h1 className="page-title">Analytics</h1>
        <p className="page-subtitle">Pipeline value, lead velocity, support categories and customer sentiment.</p>
      </div>

      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map(({ icon: Icon, label, value, tone }) => (
            <div key={label} className="card p-5 flex items-center gap-3.5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tone}`}><Icon size={17} strokeWidth={1.9} /></div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400 font-semibold">{label}</p>
                <p className="font-display text-2xl font-semibold text-ink-900 leading-tight truncate">{value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Stage Funnel */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 size={16} className="text-forest-600" />
            <h3 className="font-semibold text-ink-800 font-sans text-sm">Sales stage pipeline</h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStage} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ece2cf" vertical={false} />
                <XAxis dataKey="stage" tick={AXIS_TICK} axisLine={{ stroke: '#ece2cf' }} tickLine={false} />
                <YAxis stroke="#ece2cf" tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(32,80,57,0.05)' }} />
                <Bar dataKey="count" fill="#276545" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead velocity */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <Activity size={16} className="text-forest-600" />
            <h3 className="font-semibold text-ink-800 font-sans text-sm">Lead acquisition velocity</h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overTime} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ece2cf" vertical={false} />
                <XAxis dataKey="date" tick={AXIS_TICK} axisLine={{ stroke: '#ece2cf' }} tickLine={false} />
                <YAxis stroke="#ece2cf" tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="count" stroke="#276545" strokeWidth={2.5} dot={{ r: 3, fill: '#276545', strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ticket Sentiment */}
        <div className="card">
          <h3 className="font-semibold text-ink-800 font-sans text-sm mb-5">Ticket sentiment distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sentiment} innerRadius={58} outerRadius={82} paddingAngle={4} dataKey="value" stroke="none">
                  {sentiment.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(v, entry, idx) => <span style={{ fontSize: 12, color: '#4f6155' }}>{sentiment[idx]?.name || v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ticket Categories */}
        <div className="card">
          <h3 className="font-semibold text-ink-800 font-sans text-sm mb-5">Support ticket categories</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={byCategory} margin={{ top: 0, right: 12, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ece2cf" horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} axisLine={{ stroke: '#ece2cf' }} tickLine={false} allowDecimals={false} />
                <YAxis dataKey="category" type="category" tick={AXIS_TICK} tickLine={false} axisLine={false} width={92} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(182,120,72,0.06)' }} />
                <Bar dataKey="count" fill="#b39d76" radius={[0, 6, 6, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
