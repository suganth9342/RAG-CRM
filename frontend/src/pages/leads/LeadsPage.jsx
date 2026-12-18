import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { DndContext, closestCenter, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus, Search, LayoutGrid, List, Brain, Zap, DollarSign, GripVertical, X, Users
} from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STAGES = [
  { key: 'NEW', label: 'New', dot: 'bg-ink-400', badge: 'badge-gray' },
  { key: 'CONTACTED', label: 'Contacted', dot: 'bg-sky-500', badge: 'badge-blue' },
  { key: 'QUALIFIED', label: 'Qualified', dot: 'bg-violet-500', badge: 'badge-purple' },
  { key: 'PROPOSAL', label: 'Proposal', dot: 'bg-amber-500', badge: 'badge-yellow' },
  { key: 'NEGOTIATION', label: 'Negotiation', dot: 'bg-orange-500', badge: 'badge-orange' },
  { key: 'WON', label: 'Won', dot: 'bg-forest-500', badge: 'badge-green' },
  { key: 'LOST', label: 'Lost', dot: 'bg-clay-500', badge: 'badge-red' },
];

const STAGE_BADGE = Object.fromEntries(STAGES.map(s => [s.key, s.badge]));

function ScoreBadge({ score }) {
  if (!score) return null;
  const tone = score >= 70 ? 'bg-forest-500' : score >= 45 ? 'bg-amber-500' : 'bg-clay-500';
  return (
    <div className="flex items-center gap-2">
      <Brain size={11} className="text-ink-400 flex-shrink-0" />
      <div className="flex-1 h-1 rounded-full bg-sand-200">
        <div className={`h-1 rounded-full ${tone} transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-[10px] font-semibold text-ink-500 w-5 text-right">{score}</span>
    </div>
  );
}

function KanbanCard({ lead, onScore }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lead.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className={`kanban-card ${isDragging ? 'opacity-50 rotate-1 shadow-card' : ''}`}>
      <div className="flex items-start gap-2">
        <div {...listeners} {...attributes} className="text-ink-300 hover:text-ink-500 mt-0.5 cursor-grab flex-shrink-0">
          <GripVertical size={14} />
        </div>
        <div className="flex-1 min-w-0">
          <Link to={`/leads/${lead.id}`}>
            <p className="text-sm font-semibold text-ink-800 hover:text-forest-700 truncate transition-colors">
              {lead.firstName} {lead.lastName}
            </p>
          </Link>
          {lead.company && <p className="text-xs text-ink-400 truncate mt-0.5">{lead.company}</p>}
          {lead.value && (
            <p className="text-xs text-forest-700 font-semibold mt-1.5 flex items-center gap-0.5">
              <DollarSign size={11} />{lead.value.toLocaleString()}
            </p>
          )}
          <div className="mt-2.5">
            <ScoreBadge score={lead.aiScore} />
          </div>
          <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-sand-100">
            <p className="text-[10px] text-ink-400 truncate">{lead.owner?.firstName} {lead.owner?.lastName}</p>
            <button
              onClick={() => onScore(lead.id)}
              className="text-[10px] font-medium text-forest-700 hover:text-forest-900 flex items-center gap-0.5 transition-colors flex-shrink-0"
            >
              <Zap size={9} /> Score
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LeadRow({ lead }) {
  return (
    <tr>
      <td>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full avatar text-[10px] flex-shrink-0">
            {lead.firstName?.[0]}{lead.lastName?.[0]}
          </div>
          <div className="min-w-0">
            <Link to={`/leads/${lead.id}`} className="text-ink-800 hover:text-forest-700 font-medium transition-colors">
              {lead.firstName} {lead.lastName}
            </Link>
            <p className="text-xs text-ink-400 truncate">{lead.email}</p>
          </div>
        </div>
      </td>
      <td className="text-ink-600">{lead.company || '—'}</td>
      <td><span className={`badge ${STAGE_BADGE[lead.stage]}`}>{lead.stage}</span></td>
      <td className="font-medium text-ink-800">{lead.value ? `$${lead.value.toLocaleString()}` : '—'}</td>
      <td className="w-36"><ScoreBadge score={lead.aiScore} /></td>
      <td className="text-ink-500 text-xs">{lead.owner?.firstName} {lead.owner?.lastName}</td>
      <td className="text-ink-400 text-xs whitespace-nowrap">{new Date(lead.createdAt).toLocaleDateString()}</td>
    </tr>
  );
}

export default function LeadsPage() {
  const [view, setView] = useState('kanban');
  const [kanban, setKanban] = useState({});
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', company: '', source: 'WEBSITE', stage: 'NEW', value: '' });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const fetchKanban = useCallback(async () => {
    const { data } = await api.get('/leads/kanban');
    setKanban(data);
    setLoading(false);
  }, []);

  const fetchList = useCallback(async () => {
    const { data } = await api.get(`/leads?search=${search}&limit=50`);
    setLeads(data.leads);
    setTotal(data.total);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    if (view === 'kanban') fetchKanban();
    else fetchList();
  }, [view, search]);

  const handleDragEnd = async ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const newStage = over.id;
    if (!STAGES.find(s => s.key === newStage)) return;
    const lead = Object.values(kanban).flat().find(l => l.id === active.id);
    if (!lead || lead.stage === newStage) return;

    setKanban(prev => {
      const updated = { ...prev };
      updated[lead.stage] = updated[lead.stage].filter(l => l.id !== lead.id);
      updated[newStage] = [{ ...lead, stage: newStage }, ...(updated[newStage] || [])];
      return updated;
    });

    try {
      await api.put(`/leads/${lead.id}`, { stage: newStage });
      toast.success(`Moved to ${newStage}`);
    } catch {
      toast.error('Failed to update stage');
      fetchKanban();
    }
  };

  const scoreLeadAI = async (leadId) => {
    try {
      toast.loading('Scoring with AI...', { id: 'score' });
      const { data } = await api.post(`/ai/lead-score/${leadId}`);
      toast.success(`Score: ${data.score} — ${data.label}`, { id: 'score' });
      if (view === 'kanban') fetchKanban(); else fetchList();
    } catch {
      toast.error('Scoring failed', { id: 'score' });
    }
  };

  const createLead = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/leads', form);
      toast.success('Lead created!');
      setShowForm(false);
      navigate(`/leads/${data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create lead');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Pipeline</p>
          <h1 className="page-title">Leads</h1>
          <p className="page-subtitle">{total ? `${total} leads in your pipeline` : 'Track and qualify every opportunity'}</p>
        </div>
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <div className="flex items-center p-1 rounded-lg bg-sand-100 border border-sand-200">
            <button onClick={() => setView('kanban')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${view === 'kanban' ? 'bg-paper text-forest-800 shadow-sm' : 'text-ink-500 hover:text-ink-800'}`}>
              <LayoutGrid size={13} /> Board
            </button>
            <button onClick={() => setView('list')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${view === 'list' ? 'bg-paper text-forest-800 shadow-sm' : 'text-ink-500 hover:text-ink-800'}`}>
              <List size={13} /> List
            </button>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={16} /> Add Lead
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
        <input className="input pl-9" placeholder="Search leads by name or email…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-hidden">
          {STAGES.map(s => <div key={s.key} className="w-72 h-72 skeleton rounded-2xl flex-shrink-0" />)}
        </div>
      ) : view === 'kanban' ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar -mx-1 px-1">
            {STAGES.map(stage => {
              const col = kanban[stage.key] || [];
              return (
                <div key={stage.key} className="kanban-col">
                  <div className="rounded-2xl bg-sand-100/70 border border-sand-200 p-3">
                    <div className="flex items-center gap-2 px-1 mb-3 pb-2.5 border-b border-sand-200">
                      <span className={`w-2 h-2 rounded-full ${stage.dot}`} />
                      <span className="text-sm font-semibold text-ink-800">{stage.label}</span>
                      <span className="ml-auto text-[11px] font-medium text-ink-400 bg-paper border border-sand-200 rounded-full px-2 py-0.5">{col.length}</span>
                    </div>
                    <SortableContext items={[stage.key, ...col.map(l => l.id)]} strategy={verticalListSortingStrategy}>
                      <div id={stage.key} className="space-y-2.5 min-h-16">
                        {col.map(lead => <KanbanCard key={lead.id} lead={lead} onScore={scoreLeadAI} />)}
                        {col.length === 0 && (
                          <div className="h-20 border border-dashed border-sand-300 rounded-xl flex items-center justify-center text-xs text-ink-400">
                            Drop a lead here
                          </div>
                        )}
                      </div>
                    </SortableContext>
                  </div>
                </div>
              );
            })}
          </div>
        </DndContext>
      ) : (
        <div className="panel">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Lead</th><th>Company</th><th>Stage</th><th>Value</th><th>AI Score</th><th>Owner</th><th>Created</th></tr></thead>
              <tbody>
                {leads.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-ink-400"><Users size={28} className="mx-auto mb-2 text-sand-400" />No leads found.</td></tr>
                ) : leads.map(l => <LeadRow key={l.id} lead={l} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Lead Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="bg-paper rounded-2xl border border-sand-200 shadow-float w-full max-w-lg max-h-[90vh] overflow-y-auto" initial={{ scale: 0.96, y: 10, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, y: 10, opacity: 0 }} transition={{ duration: 0.18 }}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-sand-200">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink-900">Create a new lead</h2>
                  <p className="text-xs text-ink-400 mt-0.5">Capture the essentials — refine the rest later.</p>
                </div>
                <button onClick={() => setShowForm(false)} className="text-ink-400 hover:text-ink-700 p-1.5 rounded-lg hover:bg-sand-100 transition-colors"><X size={17} /></button>
              </div>
              <form onSubmit={createLead} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">First Name *</label><input className="input" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} required /></div>
                  <div><label className="label">Last Name *</label><input className="input" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} required /></div>
                </div>
                <div><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Company</label><input className="input" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} /></div>
                  <div><label className="label">Deal Value ($)</label><input className="input" type="number" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Source</label>
                    <select className="input" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}>
                      {['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL_MEDIA', 'TRADE_SHOW', 'OTHER'].map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Stage</label>
                    <select className="input" value={form.stage} onChange={e => setForm(f => ({ ...f, stage: e.target.value }))}>
                      {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary"><Plus size={15} /> Create Lead</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
