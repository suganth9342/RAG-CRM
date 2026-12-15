import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Building, AlertTriangle, TrendingUp } from 'lucide-react';
import api from '../../lib/api';

const CHURN_BADGE = { LOW: 'badge-green', MEDIUM: 'badge-yellow', HIGH: 'badge-red' };

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/customers?search=${search}&limit=30`)
      .then(r => { setCustomers(r.data.customers); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Customers</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total} total customers</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input className="input pl-9 py-2" placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="h-36 skeleton rounded-2xl" />)}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map(c => (
            <Link key={c.id} to={`/customers/${c.id}`}>
              <div className="card card-hover">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-slate-200">{c.name}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Building size={11} />{c.company || '—'}</p>
                    <p className="text-xs text-slate-600 mt-1">{c.email}</p>
                  </div>
                  <span className={`badge ${CHURN_BADGE[c.churnRisk]}`}>
                    {c.churnRisk === 'HIGH' ? <AlertTriangle size={10} /> : null}
                    {c.churnRisk}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Users size={11} />{c._count?.tickets || 0} tickets</span>
                  <span className="flex items-center gap-1"><TrendingUp size={11} />{c._count?.leads || 0} leads</span>
                </div>
                {c.churnScore > 0 && (
                  <div className="mt-3">
                    <div className="h-1 rounded-full bg-slate-700">
                      <div
                        className={`h-1 rounded-full transition-all ${c.churnRisk === 'HIGH' ? 'bg-red-500' : c.churnRisk === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${c.churnScore}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-600 mt-1">Churn risk: {c.churnScore}%</p>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
