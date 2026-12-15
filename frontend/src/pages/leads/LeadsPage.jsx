import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext, closestCenter, DragOverlay, useSensor, useSensors, PointerSensor
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus, Search, LayoutGrid, List, Brain, Zap, Filter,
  TrendingUp, DollarSign, GripVertical, ChevronRight
} from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STAGES = [
  { key: 'NEW', label: 'New', color: 'border-slate-500', badge: 'badge-gray' },
  { key: 'CONTACTED', label: 'Contacted', color: 'border-blue-500', badge: 'badge-blue' },
  { key: 'QUALIFIED', label: 'Qualified', color: 'border-violet-500', badge: 'badge-purple' },
  { key: 'PROPOSAL', label: 'Proposal', color: 'border-amber-500', badge: 'badge-yellow' },
  { key: 'NEGOTIATION', label: 'Negotiation', color: 'border-orange-500', badge: 'badge-orange' },
  { key: 'WON', label: 'Won 🏆', color: 'border-emerald-500', badge: 'badge-green' },
  { key: 'LOST', label: 'Lost', color: 'border-red-500', badge: 'badge-red' },
];

function ScoreBadge({ score }) {
  if (!score) return null;
  const color = score >= 70 ? 'from-emerald-500 to-teal-500' : score >= 45 ? 'from-amber-500 to-orange-500' : 'from-red-500 to-rose-500';
  return (
    <div className="flex items-center gap-1.5">
      <Brain size={10} className="text-slate-400" />
      <div className="flex-1 h-1 rounded-full bg-slate-700">
        <div className={`h-1 rounded-full bg-gradient-to-r ${color} transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-[10px] font-bold text-slate-400">{score}</span>
    </div>
  );
}

function KanbanCard({ lead, onScore }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lead.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`kanban-card ${isDragging ? 'opacity-50 rotate-1' : ''}`}
    >
      <div className="flex items-start gap-2">
        <div {...listeners} {...attributes} className="text-slate-600 hover:text-slate-400 mt-0.5 cursor-grab">
          <GripVertical size={14} />
        </div>
        <div className="flex-1 min-w-0">
          <Link to={`/leads/${lead.id}`}>
            <p className="text-sm font-semibold text-slate-200 hover:text-brand-300 truncate transition-colors">
              {lead.firstName} {lead.lastName}
            </p>
          </Link>
          {lead.company && <p className="text-xs text-slate-500 truncate">{lead.company}</p>}
          {lead.value && (
            <p className="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1">
              <DollarSign size={10} />{lead.value.toLocaleString()}
            </p>
          )}
          <div className="mt-2">
            <ScoreBadge score={lead.aiScore} />
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-[10px] text-slate-600">{lead.owner?.firstName} {lead.owner?.lastName}</p>
            <button
              onClick={() => onScore(lead.id)}
              className="text-[10px] text-brand-400 hover:text-brand-300 flex items-center gap-0.5 transition-colors"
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
  const STAGE_BADGE = { NEW: 'badge-gray', CONTACTED: 'badge-blue', QUALIFIED: 'badge-purple', PROPOSAL: 'badge-yellow', NEGOTIATION: 'badge-orange', WON: 'badge-green', LOST: 'badge-red' };
  return (
    <tr>
      <td>
        <Link to={`/leads/${lead.id}`} className="text-slate-200 hover:text-brand-300 font-medium transition-colors">
          {lead.firstName} {lead.lastName}
        </Link>
        <p className="text-xs text-slate-500">{lead.email}</p>
      </td>
      <td>{lead.company || '—'}</td>
      <td><span className={`badge ${STAGE_BADGE[lead.stage]}`}>{lead.stage}</span></td>
      <td>{lead.value ? `$${lead.value.toLocaleString()}` : '—'}</td>
      <td><ScoreBadge score={lead.aiScore} /></td>
      <td>{lead.owner?.firstName} {lead.owner?.lastName}</td>
      <td className="text-slate-500 text-xs">{new Date(lead.createdAt).toLocaleDateString()}</td>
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
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Leads</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total} total leads in pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setView('kanban')} className={view === 'kanban' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
            <LayoutGrid size={14} /> Kanban
          </button>
          <button onClick={() => setView('list')} className={view === 'list' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
            <List size={14} /> List
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={16} /> Add Lead
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input className="input pl-9 py-2" placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex gap-4">{STAGES.map(s => <div key={s.key} className="w-72 h-64 skeleton rounded-2xl" />)}</div>
      ) : view === 'kanban' ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
            {STAGES.map(stage => {
              const col = kanban[stage.key] || [];
              return (
                <div key={stage.key} className={`kanban-col border-t-2 ${stage.color} pt-3`}>
                  <div className="flex items-center justify-between mb-3 px-1">
                    <span className={`badge ${stage.badge} text-xs`}>{stage.label}</span>
                    <span className="text-xs text-slate-500 font-medium">{col.length}</span>
                  </div>
                  <SortableContext items={[stage.key, ...col.map(l => l.id)]} strategy={verticalListSortingStrategy}>
                    <div id={stage.key} className="space-y-2 min-h-16">
                      {col.map(lead => <KanbanCard key={lead.id} lead={lead} onScore={scoreLeadAI} />)}
                      {col.length === 0 && (
                        <div className="h-16 border-2 border-dashed border-slate-700/50 rounded-xl flex items-center justify-center text-xs text-slate-600">
                          Drop here
                        </div>
                      )}
                    </div>
                  </SortableContext>
                </div>
              );
            })}
          </div>
        </DndContext>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Name</th><th>Company</th><th>Stage</th><th>Value</th><th>AI Score</th><th>Owner</th><th>Created</th></tr></thead>
              <tbody>{leads.map(l => <LeadRow key={l.id} lead={l} />)}</tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Lead Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="card w-full max-w-lg" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}>
              <h2 className="text-lg font-bold text-slate-100 mb-4">Create New Lead</h2>
              <form onSubmit={createLead} className="space-y-3">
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
                      {['WEBSITE','REFERRAL','COLD_CALL','EMAIL_CAMPAIGN','SOCIAL_MEDIA','TRADE_SHOW','OTHER'].map(s => <option key={s}>{s}</option>)}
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
