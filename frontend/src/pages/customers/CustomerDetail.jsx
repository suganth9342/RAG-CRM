import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Brain, Zap, Loader2, Mail, Phone, Building, AlertTriangle, Ticket, ChevronRight, Lightbulb } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = { OPEN: 'badge-yellow', IN_PROGRESS: 'badge-blue', RESOLVED: 'badge-green', CLOSED: 'badge-gray', WAITING_ON_CUSTOMER: 'badge-orange' };
const CHURN_BADGE = { LOW: 'badge-green', MEDIUM: 'badge-yellow', HIGH: 'badge-red' };

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [churnData, setChurnData] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => { api.get(`/customers/${id}`).then(r => setCustomer(r.data)); }, [id]);

  const analyzeChurn = async () => {
    setAnalyzing(true);
    try {
      const { data } = await api.post(`/ai/churn-risk/${id}`);
      setChurnData(data);
      const updated = await api.get(`/customers/${id}`);
      setCustomer(updated.data);
      toast.success(`Churn risk: ${data.risk}`);
    } catch { toast.error('Analysis failed'); }
    setAnalyzing(false);
  };

  if (!customer) return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-forest-600" size={30} /></div>;

  const riskColor = customer.churnRisk === 'HIGH' ? 'from-clay-600 to-clay-400' : customer.churnRisk === 'MEDIUM' ? 'from-amber-600 to-amber-400' : 'from-forest-600 to-forest-400';
  const riskBar = customer.churnRisk === 'HIGH' ? 'bg-clay-500' : customer.churnRisk === 'MEDIUM' ? 'bg-amber-500' : 'bg-forest-500';

  const contacts = [
    { icon: Mail, label: 'Email', v: customer.email },
    { icon: Phone, label: 'Phone', v: customer.phone || '—' },
    { icon: Building, label: 'Company', v: customer.company || '—' },
    { icon: Building, label: 'Industry', v: customer.industry || '—' },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div className="flex items-center gap-3 flex-wrap">
        <Link to="/customers" className="btn-ghost btn-sm -ml-1"><ArrowLeft size={14} /> Customers</Link>
        <span className="text-ink-300">/</span>
        <h1 className="text-lg font-semibold text-ink-900">{customer.name}</h1>
        <span className={`badge ${CHURN_BADGE[customer.churnRisk]}`}>{customer.churnRisk} risk</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-5">
          {/* Identity */}
          <div className="card">
            <div className="flex items-start gap-4 pb-5 border-b border-sand-200">
              <div className="w-14 h-14 rounded-2xl avatar text-lg flex-shrink-0">
                {customer.name?.split(' ').map(w => w[0]).slice(0, 2).join('')}
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold text-ink-900 leading-tight">{customer.name}</h2>
                <p className="text-sm text-ink-500 mt-0.5">{customer.company || 'Independent'} {customer.industry ? `· ${customer.industry}` : ''}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-5">
              {contacts.map(({ icon: Icon, label, v }) => (
                <div key={label} className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-sand-100 flex items-center justify-center flex-shrink-0">
                    <Icon size={14} className="text-forest-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400 font-semibold">{label}</p>
                    <p className="text-sm text-ink-800 truncate">{v}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent tickets */}
          <div className="card p-0">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-sand-200">
              <Ticket size={15} className="text-forest-600" />
              <h3 className="text-sm font-semibold text-ink-800 font-sans">Recent support tickets</h3>
            </div>
            {customer.tickets?.length === 0 ? (
              <p className="text-sm text-ink-400 px-5 py-8 text-center">No tickets found.</p>
            ) : (
              <div className="divide-y divide-sand-100">
                {customer.tickets?.map(t => (
                  <Link key={t.id} to={`/tickets/${t.id}`}>
                    <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-sand-50/70 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink-800 truncate">{t.subject}</p>
                        <p className="text-xs text-ink-400 mt-0.5">{new Date(t.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`badge ${STATUS_BADGE[t.status]}`}>{t.status}</span>
                      <ChevronRight size={15} className="text-ink-300" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Churn Risk Panel */}
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-clay-50 flex items-center justify-center"><Brain size={15} className="text-clay-700" /></div>
              <h3 className="font-semibold text-ink-800 font-sans text-sm">Churn risk analysis</h3>
            </div>

            {customer.churnScore > 0 && (
              <>
                <div className="text-center py-2">
                  <div className={`font-display text-5xl font-semibold bg-gradient-to-br ${riskColor} bg-clip-text text-transparent leading-none`}>{customer.churnScore}%</div>
                  <p className="text-xs uppercase tracking-[0.14em] text-ink-400 mt-2">{customer.churnRisk} risk</p>
                </div>
                <div className="h-2 rounded-full bg-sand-200 mt-3 overflow-hidden">
                  <div className={`h-2 rounded-full ${riskBar} transition-all`} style={{ width: `${customer.churnScore}%` }} />
                </div>
              </>
            )}

            {churnData && (
              <div className="mt-5 space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400 font-semibold">Risk factors</p>
                {churnData.factors?.map((f, i) => (
                  <div key={i} className="flex gap-2 text-xs text-ink-500 leading-relaxed">
                    <AlertTriangle size={11} className="text-amber-500 mt-0.5 flex-shrink-0" />{f}
                  </div>
                ))}
                {churnData.recommendation && (
                  <div className="mt-3 p-3.5 rounded-xl bg-forest-50 border border-forest-100">
                    <p className="text-xs text-forest-800 leading-relaxed flex gap-1.5"><Lightbulb size={13} className="flex-shrink-0 mt-0.5" />{churnData.recommendation}</p>
                  </div>
                )}
              </div>
            )}

            <button onClick={analyzeChurn} disabled={analyzing} className="btn-primary w-full mt-5">
              {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              {analyzing ? 'Analyzing…' : 'Analyze churn risk'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
