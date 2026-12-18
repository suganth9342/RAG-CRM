import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Brain, Zap, Mail, Phone, Building, Calendar,
  DollarSign, User, Plus, Loader2, Clock, MessageSquare
} from 'lucide-react';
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

  if (!lead) return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-forest-600" size={30} /></div>;

  const scoreColor = lead.aiScore >= 70 ? 'from-forest-600 to-forest-400' : lead.aiScore >= 45 ? 'from-amber-500 to-orange-400' : 'from-clay-600 to-clay-400';

  const info = [
    { icon: Mail, label: 'Email', value: lead.email },
    { icon: Phone, label: 'Phone', value: lead.phone || '—' },
    { icon: Building, label: 'Industry', value: lead.industry || '—' },
    { icon: User, label: 'Company Size', value: lead.companySize || '—' },
    { icon: DollarSign, label: 'Deal Value', value: lead.value ? `$${lead.value.toLocaleString()}` : '—' },
    { icon: Calendar, label: 'Last Contact', value: lead.lastContactAt ? new Date(lead.lastContactAt).toLocaleDateString() : '—' },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link to="/leads" className="btn-ghost btn-sm -ml-1"><ArrowLeft size={14} /> Leads</Link>
        <span className="text-ink-300">/</span>
        <h1 className="text-lg font-semibold text-ink-900">{lead.firstName} {lead.lastName}</h1>
        <span className={`badge ${STAGE_BADGE[lead.stage]}`}>{lead.stage}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left */}
        <div className="xl:col-span-2 space-y-5">
          {/* Hero */}
          <div className="card p-0 overflow-hidden">
            <div className="p-6 flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl avatar text-lg flex-shrink-0">
                {lead.firstName?.[0]}{lead.lastName?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-3xl font-semibold text-ink-900 leading-tight">{lead.firstName} {lead.lastName}</h2>
                {lead.company && <p className="text-ink-500 flex items-center gap-1.5 mt-1 text-sm"><Building size={14} />{lead.company}</p>}
              </div>
              {lead.aiScore && (
                <div className="text-right flex-shrink-0 pl-4 border-l border-sand-200">
                  <div className={`font-display text-4xl font-semibold bg-gradient-to-br ${scoreColor} bg-clip-text text-transparent leading-none`}>{lead.aiScore}</div>
                  <div className="text-[10px] uppercase tracking-[0.12em] text-ink-400 mt-1.5">{lead.aiScoreLabel || 'AI Score'}</div>
                </div>
              )}
            </div>

            <div className="border-t border-sand-200 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 px-6 py-5 bg-sand-50/50">
              {info.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-paper border border-sand-200 flex items-center justify-center flex-shrink-0">
                    <Icon size={14} className="text-forest-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400 font-semibold">{label}</p>
                    <p className="text-sm text-ink-800 truncate">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pipeline stages */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-ink-800 font-sans">Pipeline stage</h3>
              <span className="text-xs text-ink-400">Click to update</span>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {STAGES.map((s, i) => (
                <button key={s} onClick={() => updateStage(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  lead.stage === s
                    ? 'bg-forest-700 border-forest-700 text-white shadow-sm'
                    : 'bg-paper border-sand-200 text-ink-500 hover:border-forest-300 hover:text-forest-800'
                }`}>
                  {i + 1}. {s}
                </button>
              ))}
            </div>
          </div>

          {/* Activity log */}
          <div className="card">
            <h3 className="text-sm font-semibold text-ink-800 font-sans mb-4 flex items-center gap-2">
              <MessageSquare size={15} className="text-forest-600" /> Activity log
            </h3>
            <form onSubmit={addActivity} className="flex gap-2 mb-5">
              <select className="input input-sm w-28" value={actType} onChange={e => setActType(e.target.value)}>
                {['note', 'call', 'email', 'meeting'].map(t => <option key={t}>{t}</option>)}
              </select>
              <input className="input input-sm flex-1" placeholder="Log a note, call, or meeting…" value={activity} onChange={e => setActivity(e.target.value)} />
              <button type="submit" className="btn-primary btn-sm px-3"><Plus size={14} /></button>
            </form>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {lead.activities?.length === 0 && (
                <p className="text-sm text-ink-400 text-center py-6">No activity yet. Log the first touchpoint above.</p>
              )}
              {lead.activities?.map(a => (
                <div key={a.id} className="flex gap-3 p-3 rounded-xl bg-sand-50 border border-sand-100">
                  <div className="w-1 rounded-full bg-forest-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-ink-700">{a.content}</p>
                    <p className="text-[10px] text-ink-400 mt-1 uppercase tracking-wide flex items-center gap-1">
                      <Clock size={9} /> {a.type} · {new Date(a.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-forest-50 flex items-center justify-center"><Brain size={15} className="text-forest-700" /></div>
              <h3 className="font-semibold text-ink-800 font-sans text-sm">AI lead score</h3>
            </div>
            {lead.aiScore ? (
              <>
                <div className="h-2 rounded-full bg-sand-200 mb-2 overflow-hidden">
                  <div className={`h-2 rounded-full bg-gradient-to-r ${scoreColor} transition-all duration-700`} style={{ width: `${lead.aiScore}%` }} />
                </div>
                <p className="text-xs text-ink-500">{lead.aiScoreLabel}</p>
              </>
            ) : (
              <p className="text-sm text-ink-400">Not scored yet. Run the assistant to estimate conversion likelihood.</p>
            )}
            <button onClick={scoreWithAI} disabled={scoring} className="btn-primary w-full mt-4">
              {scoring ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              {scoring ? 'Scoring…' : 'Score with AI'}
            </button>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-ink-800 font-sans mb-3">Quick actions</h3>
            <div className="space-y-2">
              <Link to={`/email?to=${lead.email}&name=${lead.firstName} ${lead.lastName}`} className="btn-secondary w-full !justify-start text-sm">
                <Mail size={14} className="text-forest-700" /> Send email
              </Link>
              <Link to={`/meetings?leadId=${lead.id}`} className="btn-secondary w-full !justify-start text-sm">
                <Calendar size={14} className="text-forest-700" /> Schedule meeting
              </Link>
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-ink-800 font-sans mb-3">Details</h3>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-ink-400">Source</dt><dd><span className="badge badge-blue">{lead.source}</span></dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-400">Owner</dt><dd className="text-ink-800 font-medium">{lead.owner?.firstName} {lead.owner?.lastName}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-400">Created</dt><dd className="text-ink-800 font-medium">{new Date(lead.createdAt).toLocaleDateString()}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
