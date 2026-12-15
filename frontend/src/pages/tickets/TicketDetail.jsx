import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Send, Brain, Zap, Loader2, Clock } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = { OPEN: 'badge-yellow', IN_PROGRESS: 'badge-blue', RESOLVED: 'badge-green', CLOSED: 'badge-gray', WAITING_ON_CUSTOMER: 'badge-orange' };
const PRIORITY_BADGE = { LOW: 'badge-gray', MEDIUM: 'badge-blue', HIGH: 'badge-yellow', URGENT: 'badge-red' };
const SENTIMENT_EMOJI = { POSITIVE: '😊 Positive', NEUTRAL: '😐 Neutral', NEGATIVE: '😟 Negative' };

export default function TicketDetail() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [replying, setReplying] = useState(false);
  const [generating, setGenerating] = useState(false);

  const fetchTicket = async () => {
    try {
      const { data } = await api.get(`/tickets/${id}`);
      setTicket(data);
    } catch {
      toast.error('Failed to load ticket details');
    }
  };

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setReplying(true);
    try {
      await api.post(`/tickets/${id}/messages`, {
        content: newMessage,
        isFromCustomer: false,
        authorName: 'Agent Support'
      });
      setNewMessage('');
      fetchTicket();
      toast.success('Reply sent');
    } catch {
      toast.error('Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  const handleGenerateReply = async () => {
    setGenerating(true);
    try {
      const context = {
        leadName: ticket.customer?.name || 'Customer',
        company: ticket.customer?.company || 'Nexus Client',
        templateType: 'FOLLOW_UP',
        additionalContext: `The customer has a support ticket regarding: ${ticket.subject}. Ticket description: ${ticket.description}`
      };
      const { data } = await api.post('/ai/email/generate', context);
      setNewMessage(data.body);
      toast.success('AI Draft Generated!');
    } catch {
      toast.error('Failed to generate AI reply');
    } finally {
      setGenerating(false);
    }
  };

  const updateStatus = async (status) => {
    try {
      await api.put(`/tickets/${id}`, { status });
      setTicket(t => ({ ...t, status }));
      toast.success(`Ticket marked as ${status}`);
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (!ticket) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-brand-400" size={32} /></div>;

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div className="flex items-center gap-3">
        <Link to="/tickets" className="btn-ghost btn-sm"><ArrowLeft size={14} /> Tickets</Link>
        <h1 className="text-xl font-bold text-slate-100">{ticket.subject}</h1>
        <span className={`badge ${STATUS_BADGE[ticket.status]}`}>{ticket.status}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* Main Description */}
          <div className="card">
            <div className="flex items-start justify-between mb-4 border-b border-slate-700/50 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100">{ticket.subject}</h2>
                <p className="text-xs text-slate-500 mt-1">Created on {new Date(ticket.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className={`badge ${PRIORITY_BADGE[ticket.priority]}`}>{ticket.priority}</span>
                <span className="badge badge-purple">{ticket.category}</span>
              </div>
            </div>
            <p className="text-slate-300 text-sm whitespace-pre-line leading-relaxed">{ticket.description}</p>
          </div>

          {/* Conversation History */}
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <MessageSquare size={16} /> Conversation History
            </h3>
            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2">
              {ticket.messages?.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">No messages yet. Send a reply below.</p>
              ) : (
                ticket.messages.map(m => (
                  <div key={m.id} className={`flex flex-col p-3.5 rounded-2xl ${m.isFromCustomer ? 'bg-surface-800/40 border-l-2 border-amber-500' : 'bg-brand-500/10 border-l-2 border-brand-500'}`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-slate-300">{m.isFromCustomer ? ticket.customer?.name || 'Customer' : m.authorName || 'Nexus Support'}</span>
                      <span className="text-[10px] text-slate-500 flex items-center gap-1"><Clock size={10} />{new Date(m.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-sm text-slate-300 whitespace-pre-line">{m.content}</p>
                    {m.sentiment && (
                      <span className="text-[10px] text-slate-500 mt-2 block">Sentiment: {SENTIMENT_EMOJI[m.sentiment] || m.sentiment}</span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Reply Composer */}
            <form onSubmit={handleSend} className="mt-4 pt-4 border-t border-slate-700/50 space-y-3">
              <div className="flex justify-between items-center">
                <label className="label">Agent Reply</label>
                <button
                  type="button"
                  onClick={handleGenerateReply}
                  disabled={generating}
                  className="btn-secondary btn-sm text-[11px] py-1 gap-1 text-brand-300 hover:text-brand-200"
                >
                  {generating ? <Loader2 size={12} className="animate-spin" /> : <Brain size={12} />}
                  Auto-generate draft
                </button>
              </div>
              <textarea
                className="input min-h-24 resize-none"
                placeholder="Type your response to the customer..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                required
              />
              <div className="flex justify-end gap-2">
                <button type="submit" disabled={replying} className="btn-primary">
                  {replying ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Send Reply
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Info Sidebar */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-3">AI Support Insights</h3>
            {ticket.sentiment && (
              <div className="mb-4">
                <p className="text-xs text-slate-500 mb-1">Customer Emotion</p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{ticket.sentiment === 'NEGATIVE' ? '😟' : ticket.sentiment === 'POSITIVE' ? '😊' : '😐'}</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-200">{ticket.sentiment} Sentiment</p>
                    <p className="text-[10px] text-slate-500">Confidence Score: {(ticket.sentimentScore * 100).toFixed(0)}%</p>
                  </div>
                </div>
              </div>
            )}
            {ticket.aiSummary && (
              <div className="p-3 rounded-xl bg-surface-800 border border-slate-700/50">
                <p className="text-xs font-semibold text-slate-400 mb-1 flex items-center gap-1"><Brain size={12} /> AI Summary</p>
                <p className="text-xs text-slate-300 leading-relaxed">{ticket.aiSummary}</p>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-3">Actions</h3>
            <div className="space-y-2">
              <button onClick={() => updateStatus('IN_PROGRESS')} className="btn-secondary w-full justify-center text-xs">Mark In Progress</button>
              <button onClick={() => updateStatus('RESOLVED')} className="btn-primary w-full justify-center text-xs">Mark Resolved</button>
              <button onClick={() => updateStatus('CLOSED')} className="btn-secondary w-full justify-center text-xs text-red-400">Close Ticket</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
