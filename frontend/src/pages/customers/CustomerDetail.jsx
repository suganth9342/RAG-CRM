import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Brain, Zap, Loader2, Mail, Phone, Building, AlertTriangle } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = { OPEN: 'badge-yellow', IN_PROGRESS: 'badge-blue', RESOLVED: 'badge-green', CLOSED: 'badge-gray', WAITING_ON_CUSTOMER: 'badge-orange' };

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

  if (!customer) return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-brand-400" size={32} /></div>;

  const CHURN_BADGE = { LOW: 'badge-green', MEDIUM: 'badge-yellow', HIGH: 'badge-red' };
  const riskColor = customer.churnRisk === 'HIGH' ? 'from-red-500 to-rose-400' : customer.churnRisk === 'MEDIUM' ? 'from-amber-500 to-orange-400' : 'from-emerald-500 to-teal-400';

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div className="flex items-center gap-3">
        <Link to="/customers" className="btn-ghost btn-sm"><ArrowLeft size={14} /> Customers</Link>
        <h1 className="text-xl font-bold text-slate-100">{customer.name}</h1>
        <span className={`badge ${CHURN_BADGE[customer.churnRisk]}`}>{customer.churnRisk} Risk</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-4">Contact Information</h3>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Mail, label: 'Email', v: customer.email },
                { icon: Phone, label: 'Phone', v: customer.phone || '—' },
                { icon: Building, label: 'Company', v: customer.company || '—' },
                { icon: Building, label: 'Industry', v: customer.industry || '—' },
              ].map(({ icon: Icon, label, v }) => (
                <div key={label} className="flex gap-2">
                  <Icon size={14} className="text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase tracking-wide">{label}</p>
                    <p className="text-sm text-slate-200">{v}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent tickets */}
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-4">Recent Support Tickets</h3>
            {customer.tickets?.length === 0 ? <p className="text-sm text-slate-500">No tickets found.</p> : (
              <div className="space-y-2">
                {customer.tickets?.map(t => (
                  <Link key={t.id} to={`/tickets/${t.id}`}>
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-800/50 hover:bg-surface-800 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-200 truncate">{t.subject}</p>
                        <p className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`badge ${STATUS_BADGE[t.status]} text-[10px]`}>{t.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Churn Risk Panel */}
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <Brain size={16} className="text-brand-400" />
              <h3 className="font-semibold text-slate-200">Churn Risk Analysis</h3>
            </div>
            {customer.churnScore > 0 && (
              <>
                <div className="text-center py-2">
                  <div className={`text-4xl font-black bg-gradient-to-r ${riskColor} bg-clip-text text-transparent`}>{customer.churnScore}%</div>
                  <p className="text-sm text-slate-400 mt-1">{customer.churnRisk} Risk</p>
                </div>
                <div className="h-2 rounded-full bg-slate-700 mt-2">
                  <div className={`h-2 rounded-full bg-gradient-to-r ${riskColor} transition-all`} style={{ width: `${customer.churnScore}%` }} />
                </div>
              </>
            )}
            {churnData && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-slate-400 font-medium">Risk Factors:</p>
                {churnData.factors?.map((f, i) => (
                  <div key={i} className="flex gap-2 text-xs text-slate-500"><AlertTriangle size={10} className="text-amber-400 mt-0.5 flex-shrink-0" />{f}</div>
                ))}
                {churnData.recommendation && (
                  <div className="mt-3 p-3 rounded-xl bg-brand-500/10 border border-brand-500/20">
                    <p className="text-xs text-brand-300">💡 {churnData.recommendation}</p>
                  </div>
                )}
              </div>
            )}
            <button onClick={analyzeChurn} disabled={analyzing} className="btn-primary w-full mt-4 justify-center">
              {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              {analyzing ? 'Analyzing...' : 'Analyze Churn Risk'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
