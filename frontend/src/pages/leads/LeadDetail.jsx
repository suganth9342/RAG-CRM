import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Brain, Zap, Mail, Phone, Building, Calendar, DollarSign, User, Plus, Loader2 } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STAGE_BADGE = { NEW: 'badge-gray', CONTACTED: 'badge-blue', QUALIFIED: 'badge-purple', PROPOSAL: 'badge-yellow', NEGOTIATION: 'badge-orange', WON: 'badge-green', LOST: 'badge-red' };
const STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];

export default function LeadDetail() {
  const { id } = useParams();
  const [lead, setLead] = useState(null);
  const [scoring, setScoring] = useState(false);
  const [activity, setActivity] = useState('');
  const [actType, setActType] = useState('note');

  useEffect(() => { api.get(`/leads/${id}`).then(r => setLead(r.data)); }, [id]);

  const scoreWithAI = async () => {
    setScoring(true);
    try {
      const { data } = await api.post(`/ai/lead-score/${id}`);
      toast.success(`AI Score: ${data.score} — ${data.label}`);
      const updated = await api.get(`/leads/${id}`);
      setLead(updated.data);
    } catch { toast.error('Scoring failed'); }
    setScoring(false);
  };

  const addActivity = async (e) => {
    e.preventDefault();
    if (!activity.trim()) return;
    try {
      await api.post(`/leads/${id}/activities`, { type: actType, content: activity });
      setActivity('');
      const updated = await api.get(`/leads/${id}`);
      setLead(updated.data);
      toast.success('Activity logged');
    } catch { toast.error('Failed to log activity'); }
  };

  const updateStage = async (stage) => {
    try {
      await api.put(`/leads/${id}`, { stage });
      setLead(l => ({ ...l, stage }));
      toast.success(`Moved to ${stage}`);
    } catch { toast.error('Update failed'); }
  };

  if (!lead) return <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin text-brand-400" size={32} /></div>;

  const scoreColor = lead.aiScore >= 70 ? 'from-emerald-500 to-teal-400' : lead.aiScore >= 45 ? 'from-amber-500 to-orange-400' : 'from-red-500 to-rose-400';

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      {/* Back + title */}
      <div className="flex items-center gap-3">
        <Link to="/leads" className="btn-ghost btn-sm"><ArrowLeft size={14} /> Leads</Link>
        <span className="text-slate-600">/</span>
        <h1 className="text-xl font-bold text-slate-100">{lead.firstName} {lead.lastName}</h1>
        <span className={`badge ${STAGE_BADGE[lead.stage]}`}>{lead.stage}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left — Lead info */}
        <div className="xl:col-span-2 space-y-4">
          {/* Info card */}
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-100">{lead.firstName} {lead.lastName}</h2>
                {lead.company && <p className="text-slate-400 flex items-center gap-1 mt-1"><Building size={14} />{lead.company}</p>}
              </div>
              {lead.aiScore && (
                <div className="text-right">
                  <div className={`text-3xl font-black bg-gradient-to-r ${scoreColor} bg-clip-text text-transparent`}>{lead.aiScore}</div>
                  <div className="text-xs text-slate-500">{lead.aiScoreLabel || 'AI Score'}</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Mail, label: 'Email', value: lead.email },
                { icon: Phone, label: 'Phone', value: lead.phone || '—' },
                { icon: Building, label: 'Industry', value: lead.industry || '—' },
                { icon: User, label: 'Company Size', value: lead.companySize || '—' },
                { icon: DollarSign, label: 'Deal Value', value: lead.value ? `$${lead.value.toLocaleString()}` : '—' },
                { icon: Calendar, label: 'Last Contact', value: lead.lastContactAt ? new Date(lead.lastContactAt).toLocaleDateString() : '—' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-2">
                  <Icon size={14} className="text-slate-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase tracking-wide">{label}</p>
                    <p className="text-sm text-slate-200">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pipeline stages */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Pipeline Stage</h3>
            <div className="flex gap-1 flex-wrap">
              {STAGES.map((s, i) => (
                <button key={s} onClick={() => updateStage(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  lead.stage === s
                    ? 'bg-brand-500/30 border-brand-500/60 text-brand-300'
                    : 'bg-surface-800 border-slate-700/50 text-slate-400 hover:border-slate-500'
                }`}>
                  {i + 1}. {s}
                </button>
              ))}
            </div>
          </div>

          {/* Activity log */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Activity Log</h3>
            <form onSubmit={addActivity} className="flex gap-2 mb-4">
              <select className="input input-sm w-32" value={actType} onChange={e => setActType(e.target.value)}>
                {['note', 'call', 'email', 'meeting'].map(t => <option key={t}>{t}</option>)}
              </select>
              <input className="input input-sm flex-1" placeholder="Log an activity..." value={activity} onChange={e => setActivity(e.target.value)} />
              <button type="submit" className="btn-primary btn-sm"><Plus size={13} /></button>
            </form>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {lead.activities?.map(a => (
                <div key={a.id} className="flex gap-3 p-2.5 rounded-lg bg-surface-800/50">
                  <div className="w-1 rounded-full bg-brand-500/50 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">{a.content}</p>
                    <p className="text-[10px] text-slate-600 mt-0.5">{a.type} · {new Date(a.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right — AI panel */}
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Brain size={16} className="text-brand-400" />
              <h3 className="font-semibold text-slate-200">AI Lead Score</h3>
            </div>
            {lead.aiScore ? (
              <>
                <div className="h-2 rounded-full bg-slate-700 mb-2">
                  <div className={`h-2 rounded-full bg-gradient-to-r ${scoreColor} transition-all duration-700`} style={{ width: `${lead.aiScore}%` }} />
                </div>
                <p className="text-xs text-slate-400">{lead.aiScoreLabel}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Not scored yet. Click below to score.</p>
            )}
            <button onClick={scoreWithAI} disabled={scoring} className="btn-primary w-full mt-4 justify-center">
              {scoring ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              {scoring ? 'Scoring...' : 'Score with AI'}
            </button>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Link to={`/email?to=${lead.email}&name=${lead.firstName} ${lead.lastName}`} className="btn-secondary w-full justify-center">
                <Mail size={14} /> Send Email
              </Link>
              <Link to={`/meetings?leadId=${lead.id}`} className="btn-secondary w-full justify-center">
                <Calendar size={14} /> Schedule Meeting
              </Link>
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Lead Source</h3>
            <span className="badge badge-blue">{lead.source}</span>
            <p className="text-xs text-slate-500 mt-2">Created {new Date(lead.createdAt).toLocaleDateString()}</p>
            <p className="text-xs text-slate-500">Owner: {lead.owner?.firstName} {lead.owner?.lastName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
