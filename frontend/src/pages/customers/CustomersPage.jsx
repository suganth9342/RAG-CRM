import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Building, AlertTriangle, TrendingUp, Mail } from 'lucide-react';
import api from '../../lib/api';

const CHURN_BADGE = { LOW: 'badge-green', MEDIUM: 'badge-yellow', HIGH: 'badge-red' };
const CHURN_BAR = { LOW: 'bg-forest-500', MEDIUM: 'bg-amber-500', HIGH: 'bg-clay-500' };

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
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="eyebrow mb-2">Accounts</p>
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">{total} total customers · health and retention at a glance</p>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
        <input className="input pl-9" placeholder="Search customers by name…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-48 skeleton rounded-2xl" />)}
        </div>
      ) : customers.length === 0 ? (
        <div className="card text-center py-16 text-ink-400">
          <Users size={32} className="mx-auto mb-3 text-sand-400" />
          <p className="text-sm">No customers found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map(c => (
            <Link key={c.id} to={`/customers/${c.id}`}>
              <div className="card card-hover p-5 h-full flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl avatar text-xs flex-shrink-0">
                      {c.name?.split(' ').map(w => w[0]).slice(0, 2).join('')}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-800 truncate">{c.name}</p>
                      <p className="text-xs text-ink-400 flex items-center gap-1 mt-0.5"><Building size={11} className="flex-shrink-0" />{c.company || '—'}</p>
                    </div>
                  </div>
                  <span className={`badge ${CHURN_BADGE[c.churnRisk] || 'badge-gray'} flex-shrink-0`}>
                    {c.churnRisk === 'HIGH' ? <AlertTriangle size={10} /> : null}
                    {c.churnRisk}
                  </span>
                </div>

                <p className="text-xs text-ink-400 flex items-center gap-1.5 mt-3 truncate"><Mail size={11} className="flex-shrink-0" />{c.email}</p>

                <div className="mt-4 pt-3 border-t border-sand-100 flex items-center gap-4 text-xs text-ink-500">
                  <span className="flex items-center gap-1.5"><Users size={12} className="text-forest-600" />{c._count?.tickets || 0} tickets</span>
                  <span className="flex items-center gap-1.5"><TrendingUp size={12} className="text-forest-600" />{c._count?.leads || 0} leads</span>
                </div>

                {c.churnScore > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px] text-ink-400 mb-1">
                      <span>Churn risk</span>
                      <span className="font-semibold text-ink-600">{c.churnScore}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-sand-200 overflow-hidden">
                      <div className={`h-1.5 rounded-full ${CHURN_BAR[c.churnRisk] || 'bg-forest-500'} transition-all`} style={{ width: `${c.churnScore}%` }} />
                    </div>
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
