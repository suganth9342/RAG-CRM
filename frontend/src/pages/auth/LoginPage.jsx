import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@aicrm.com', role: 'Full access' },
  { label: 'Manager', email: 'manager@aicrm.com', role: 'Sales manager' },
  { label: 'Sales', email: 'john@aicrm.com', role: 'Sales employee' },
  { label: 'Support', email: 'support@aicrm.com', role: 'Support agent' },
];

const HIGHLIGHTS = [
  { n: '01', title: 'Lead intelligence', desc: 'Predict conversion before the first call.' },
  { n: '02', title: 'Customer care', desc: 'Every ticket, sentiment and reply in one thread.' },
  { n: '03', title: 'Revenue clarity', desc: 'Pipeline, velocity and forecast at a glance.' },
  { n: '04', title: 'Knowledge', desc: 'Ask your own documents, with citations.' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('admin@aicrm.com');
  const [password, setPassword] = useState('password123');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.user, data.accessToken, data.refreshToken);
      toast.success(`Welcome back, ${data.user.firstName}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* ── Brand panel ── */}
      <div className="hidden lg:flex w-[46%] xl:w-1/2 relative overflow-hidden bg-forest-900 text-sand-50 flex-col justify-between p-12 xl:p-16">
        {/* texture */}
        <div className="absolute inset-0 opacity-[0.14]" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-forest-700/40 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[380px] h-[380px] rounded-full bg-clay-500/10 blur-3xl" />

        {/* Wordmark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sand-50 flex items-center justify-center">
            <span className="font-display text-xl font-semibold text-forest-900 leading-none">அ</span>
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-semibold text-sand-50">அறம் <span className="text-forest-200">AI</span></span>
            <span className="block text-[10px] uppercase tracking-[0.22em] text-forest-200/80">Revenue Workspace</span>
          </div>
        </div>

        {/* Headline */}
        <div className="relative z-10 max-w-lg">
          <p className="eyebrow !text-forest-300 mb-5">Intelligent CRM</p>
          <h1 className="font-display text-[42px] xl:text-[52px] leading-[1.06] font-medium text-sand-50">
            The considered way to grow customer relationships.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-forest-100/75 max-w-md">
            A calm, focused workspace where your team plans pipeline, resolves support, and turns conversations into revenue — with an assistant quietly doing the heavy lifting.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6">
            {HIGHLIGHTS.map(h => (
              <div key={h.n} className="border-t border-sand-50/15 pt-3">
                <span className="font-display text-xs text-sand-300/70">{h.n}</span>
                <p className="mt-1 text-sm font-semibold text-sand-50">{h.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-forest-100/60">{h.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-[11px] text-forest-200/60">
          <ShieldCheck size={13} />
          <span>Final Year Project · React · Node.js · pgvector · OpenAI</span>
        </div>
      </div>

      {/* ── Form panel ── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 paper-texture">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-[440px]"
        >
          {/* Mobile brand */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-forest-700 flex items-center justify-center">
              <span className="font-display text-lg font-semibold text-sand-50 leading-none">அ</span>
            </div>
            <span className="font-display text-lg font-semibold text-ink-900">அறம் <span className="text-forest-700">AI</span></span>
          </div>

          <div className="card p-8 sm:p-9">
            <div className="mb-7">
              <p className="eyebrow mb-3 flex items-center gap-1.5"><Sparkles size={12} /> Welcome back</p>
              <h2 className="font-display text-[28px] font-semibold text-ink-900 leading-tight">Sign in to your workspace</h2>
              <p className="text-sm text-ink-500 mt-1.5">Use a demo account below, or enter your credentials.</p>
            </div>

            {/* Demo account quick-select */}
            <div className="mb-6">
              <p className="label">Quick demo access</p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map(a => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => setEmail(a.email)}
                    className={`text-left p-3 rounded-xl border text-xs transition-all ${
                      email === a.email
                        ? 'border-forest-500 bg-forest-50 ring-1 ring-forest-500/20'
                        : 'border-sand-200 bg-paper hover:border-sand-300 hover:bg-sand-50'
                    }`}
                  >
                    <span className={`font-semibold block ${email === a.email ? 'text-forest-800' : 'text-ink-800'}`}>{a.label}</span>
                    <span className="text-ink-400">{a.role}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    className="input pr-10"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 transition-colors"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-xs text-ink-400 mt-2">Demo password: <code className="text-forest-700 font-medium">password123</code></p>
              </div>

              <button id="login-btn" type="submit" className="btn-primary w-full py-3 mt-1" disabled={loading}>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-ink-400 mt-6">
            அறம் AI · Demo environment · Built with care
          </p>
        </motion.div>
      </div>
    </div>
  );
}
