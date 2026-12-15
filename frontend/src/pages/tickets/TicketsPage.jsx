import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, Brain, Loader2 } from 'lucide-react';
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
      fetch();
    } catch { toast.error('Failed to create ticket'); }
    setCreating(false);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Support Tickets</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total} tickets</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus size={16} /> New Ticket</button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input pl-8 py-2 w-56" placeholder="Search tickets..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input py-2 w-40" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'].map(s => <option key={s}>{s}</option>)}
        </select>
        <select className="input py-2 w-36" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
          <option value="">All Priorities</option>
          {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map(p => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* Tickets table */}
      <div className="card p-0 overflow-hidden">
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
                  <tr key={i}><td colSpan={7}><div className="skeleton h-8 w-full" /></td></tr>
                ))
              ) : tickets.map(t => (
                <tr key={t.id}>
                  <td>
                    <Link to={`/tickets/${t.id}`} className="text-slate-200 hover:text-brand-300 font-medium transition-colors">
                      {t.subject}
                    </Link>
                    {t.aiSummary && <p className="text-xs text-slate-500 truncate max-w-xs">{t.aiSummary}</p>}
                  </td>
                  <td><span className="badge badge-purple text-[10px]">{t.category}</span></td>
                  <td><span className={`badge ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span></td>
                  <td><span className={`badge ${STATUS_BADGE[t.status]}`}>{t.status}</span></td>
                  <td className="text-lg">{SENTIMENT_MAP[t.sentiment] || '—'}</td>
                  <td className="text-sm text-slate-400">{t.customer?.name || '—'}</td>
                  <td className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="card w-full max-w-lg" initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-lg font-bold text-slate-100 flex-1">Create Ticket</h2>
                <div className="flex items-center gap-1 text-xs text-brand-400">
                  <Brain size={12} /> AI will auto-categorize
                </div>
              </div>
              <form onSubmit={createTicket} className="space-y-3">
                <div><label className="label">Subject *</label><input className="input" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} required /></div>
                <div><label className="label">Description *</label><textarea className="input min-h-24 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required /></div>
                <div className="flex gap-3 justify-end">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={creating} className="btn-primary">
                    {creating ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
                    {creating ? 'Creating...' : 'Create & Categorize'}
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
