import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Brain, Loader2, X, Ticket as TicketIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = { OPEN: 'badge-yellow', IN_PROGRESS: 'badge-blue', RESOLVED: 'badge-green', CLOSED: 'badge-gray', WAITING_ON_CUSTOMER: 'badge-orange' };
const PRIORITY_BADGE = { LOW: 'badge-gray', MEDIUM: 'badge-blue', HIGH: 'badge-yellow', URGENT: 'badge-red' };
const SENTIMENT_MAP = { POSITIVE: '😊', NEUTRAL: '😐', NEGATIVE: '😟' };

export default function TicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ subject: '', description: '', customerId: '' });
  const [creating, setCreating] = useState(false);

  const fetch = async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 30 });
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    if (priorityFilter) params.set('priority', priorityFilter);
    const { data } = await api.get(`/tickets?${params}`);
    setTickets(data.tickets);
    setTotal(data.total);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, [search, statusFilter, priorityFilter]);

  const createTicket = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post('/tickets', form);
      toast.success(`Ticket created! AI assigned: ${data.category} / ${data.priority}`);
      setShowForm(false);
      setForm({ subject: '', description: '', customerId: '' });
      fetch();
    } catch { toast.error('Failed to create ticket'); }
    setCreating(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Support</p>
          <h1 className="page-title">Support Tickets</h1>
          <p className="page-subtitle">{total} tickets · auto-categorised and triaged by the assistant</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary self-start md:self-auto"><Plus size={16} /> New Ticket</button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className="input pl-9" placeholder="Search tickets…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-44" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'].map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="input w-36" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
          <option value="">All priorities</option>
          {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="panel">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Sentiment</th>
                <th>Customer</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}><td colSpan={7}><div className="skeleton h-9 w-full" /></td></tr>
                ))
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-14 text-ink-400">
                    <TicketIcon size={28} className="mx-auto mb-2 text-sand-400" />
                    No tickets match these filters.
                  </td>
                </tr>
              ) : tickets.map(t => (
                <tr key={t.id} className="group">
                  <td className="max-w-xs">
                    <Link to={`/tickets/${t.id}`} className="text-ink-800 hover:text-forest-700 font-medium transition-colors line-clamp-1">
                      {t.subject}
                    </Link>
                    {t.aiSummary && <p className="text-xs text-ink-400 truncate mt-0.5 max-w-[260px]">{t.aiSummary}</p>}
                  </td>
                  <td><span className="badge badge-purple">{t.category}</span></td>
                  <td><span className={`badge ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span></td>
                  <td><span className={`badge ${STATUS_BADGE[t.status]}`}>{t.status.replace(/_/g, ' ')}</span></td>
                  <td className="text-base">{SENTIMENT_MAP[t.sentiment] || '—'}</td>
                  <td className="text-ink-600">{t.customer?.name || '—'}</td>
                  <td className="text-ink-400 text-xs whitespace-nowrap">{new Date(t.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="bg-paper rounded-2xl border border-sand-200 shadow-float w-full max-w-lg max-h-[90vh] overflow-y-auto" initial={{ scale: 0.96, y: 10, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, y: 10, opacity: 0 }} transition={{ duration: 0.18 }}>
              <div className="flex items-center gap-2 px-6 py-4 border-b border-sand-200">
                <h2 className="font-display text-xl font-semibold text-ink-900 flex-1">Create a ticket</h2>
                <span className="flex items-center gap-1 text-[11px] text-forest-700 bg-forest-50 border border-forest-100 rounded-full px-2.5 py-1 font-medium">
                  <Brain size={11} /> Auto-categorised
                </span>
                <button onClick={() => setShowForm(false)} className="text-ink-400 hover:text-ink-700 p-1.5 rounded-lg hover:bg-sand-100 transition-colors"><X size={17} /></button>
              </div>
              <form onSubmit={createTicket} className="p-6 space-y-4">
                <div>
                  <label className="label">Subject *</label>
                  <input className="input" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Description *</label>
                  <textarea className="input min-h-28 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required />
                </div>
                <div className="flex gap-3 justify-end pt-1">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={creating} className="btn-primary">
                    {creating ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
                    {creating ? 'Creating…' : 'Create & Categorise'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
