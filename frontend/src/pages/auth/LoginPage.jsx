import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Brain, Eye, EyeOff, Loader2, Zap } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@aicrm.com');
  const [password, setPassword] = useState('password123');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const DEMO_ACCOUNTS = [
    { label: 'Admin', email: 'admin@aicrm.com', role: 'Full access' },
    { label: 'Manager', email: 'manager@aicrm.com', role: 'Sales manager' },
    { label: 'Sales', email: 'john@aicrm.com', role: 'Sales employee' },
    { label: 'Support', email: 'support@aicrm.com', role: 'Support agent' },
  ];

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
    <div className="min-h-screen bg-surface-950 flex">
      {/* Left panel */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-surface-900 via-surface-950 to-brand-900/30 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background orbs */}
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-0 w-60 h-60 bg-violet-500/10 rounded-full blur-3xl" />

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-xl shadow-brand-500/30">
            <Brain size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-white text-lg">NexusAI CRM</h1>
            <p className="text-xs text-slate-500">Intelligent CRM Platform</p>
          </div>
        </div>

        <div className="space-y-6 relative z-10">
          <h2 className="text-4xl font-bold text-white leading-tight">
            AI-Powered CRM<br />
            <span className="gradient-text">for modern teams</span>
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            Manage leads, predict conversions, automate emails, and delight customers — all powered by artificial intelligence.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: '🎯', label: 'Lead Scoring', desc: 'AI predicts conversion' },
              { icon: '💬', label: 'Smart Chatbot', desc: 'GPT-4 powered support' },
              { icon: '📊', label: 'Analytics', desc: 'Real-time insights' },
              { icon: '📚', label: 'RAG Knowledge', desc: 'Chat with your docs' },
            ].map(f => (
              <div key={f.label} className="card-sm flex gap-3 items-start">
                <span className="text-xl">{f.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-slate-200">{f.label}</p>
                  <p className="text-xs text-slate-500">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">Final Year Project · AI CRM Platform · Built with React + Node.js + OpenAI</p>
      </div>

      {/* Right panel — Login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center lg:text-left">
            <div className="flex items-center gap-2 justify-center lg:justify-start mb-6 lg:hidden">
              <Brain size={24} className="text-brand-400" />
              <span className="font-bold text-white">NexusAI CRM</span>
            </div>
            <h2 className="text-3xl font-bold text-white">Welcome back</h2>
            <p className="text-slate-400 mt-2">Sign in to your account to continue</p>
          </div>

          {/* Demo account quick-select */}
          <div className="space-y-2">
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Quick Demo Login</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(a => (
                <button
                  key={a.email}
                  onClick={() => setEmail(a.email)}
                  className={`text-left p-3 rounded-xl border text-xs transition-all ${
                    email === a.email
                      ? 'border-brand-500/60 bg-brand-500/10 text-brand-300'
                      : 'border-slate-700/50 bg-surface-800/50 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <span className="font-semibold block">{a.label}</span>
                  <span className="text-slate-500">{a.role}</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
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
              <label className="label">Password</label>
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">Demo password: <code className="text-brand-400">password123</code></p>
            </div>

            <button id="login-btn" type="submit" className="btn-primary w-full justify-center py-3" disabled={loading}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
