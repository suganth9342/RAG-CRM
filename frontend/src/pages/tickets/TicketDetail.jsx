import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Send, Brain, Loader2, Clock, Sparkles, Smile, Meh, Frown, CheckCircle2, CircleDot, XCircle } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = { OPEN: 'badge-yellow', IN_PROGRESS: 'badge-blue', RESOLVED: 'badge-green', CLOSED: 'badge-gray', WAITING_ON_CUSTOMER: 'badge-orange' };
const PRIORITY_BADGE = { LOW: 'badge-gray', MEDIUM: 'badge-blue', HIGH: 'badge-yellow', URGENT: 'badge-red' };
const SENTIMENT_META = {
  POSITIVE: { label: 'Positive', Icon: Smile, tone: 'text-forest-600 bg-forest-50' },
  NEUTRAL: { label: 'Neutral', Icon: Meh, tone: 'text-ink-500 bg-sand-100' },
  NEGATIVE: { label: 'Negative', Icon: Frown, tone: 'text-clay-600 bg-clay-50' },
};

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
        company: ticket.customer?.company || 'அறம் Client',
        templateType: 'FOLLOW_UP',
        additionalContext: `The customer has a support ticket regarding: ${ticket.subject}. Ticket description: ${ticket.description}`
      };
      const { data } = await api.post('/ai/email/generate', context);
      setNewMessage(data.body);
      toast.success('AI draft generated!');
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

  if (!ticket) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-forest-600" size={30} /></div>;

  const sentiment = SENTIMENT_META[ticket.sentiment] || SENTIMENT_META.NEUTRAL;
  const SentimentIcon = sentiment.Icon;

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div className="flex items-center gap-3 flex-wrap">
        <Link to="/tickets" className="btn-ghost btn-sm -ml-1"><ArrowLeft size={14} /> Tickets</Link>
        <span className="text-ink-300">/</span>
        <h1 className="text-lg font-semibold text-ink-900 truncate max-w-md">{ticket.subject}</h1>
        <span className={`badge ${STATUS_BADGE[ticket.status]}`}>{ticket.status.replace(/_/g, ' ')}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-5">
          {/* Description */}
          <div className="card">
            <div className="flex items-start justify-between gap-4 mb-4 pb-4 border-b border-sand-200">
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold text-ink-900 leading-snug">{ticket.subject}</h2>
                <p className="text-xs text-ink-400 mt-1.5 flex items-center gap-1.5"><Clock size={11} /> Created {new Date(ticket.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                <span className={`badge ${PRIORITY_BADGE[ticket.priority]}`}>{ticket.priority}</span>
                <span className="badge badge-purple">{ticket.category}</span>
              </div>
            </div>
            <p className="text-ink-700 text-sm whitespace-pre-line leading-relaxed">{ticket.description}</p>
          </div>

          {/* Conversation */}
          <div className="card">
            <h3 className="font-semibold text-ink-800 font-sans mb-4 flex items-center gap-2">
              <MessageSquare size={16} className="text-forest-600" /> Conversation
            </h3>
            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1.5">
              {ticket.messages?.length === 0 ? (
                <p className="text-sm text-ink-400 text-center py-6">No messages yet. Send the first reply below.</p>
              ) : (
                ticket.messages.map(m => (
                  <div key={m.id} className={`flex flex-col p-4 rounded-2xl border-l-[3px] ${m.isFromCustomer ? 'bg-sand-50 border-amber-400' : 'bg-forest-50/70 border-forest-500'}`}>
                    <div className="flex justify-between items-center mb-1.5 gap-3">
                      <span className="text-xs font-semibold text-ink-700">{m.isFromCustomer ? ticket.customer?.name || 'Customer' : m.authorName || 'அறம் Support'}</span>
                      <span className="text-[10px] text-ink-400 flex items-center gap-1 flex-shrink-0"><Clock size={10} />{new Date(m.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-sm text-ink-700 whitespace-pre-line leading-relaxed">{m.content}</p>
                    {m.sentiment && (
                      <span className="text-[10px] text-ink-400 mt-2">Sentiment: {m.sentiment}</span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="mt-5 pt-5 border-t border-sand-200 space-y-3">
              <div className="flex justify-between items-center gap-3">
                <label className="label !mb-0">Agent reply</label>
                <button
                  type="button"
                  onClick={handleGenerateReply}
                  disabled={generating}
                  className="btn-secondary btn-sm text-forest-700 border-forest-200 bg-forest-50 hover:bg-forest-100"
                >
                  {generating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  Auto-generate draft
                </button>
              </div>
              <textarea
                className="input min-h-28 resize-none"
                placeholder="Type your response to the customer…"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                required
              />
              <div className="flex justify-end">
                <button type="submit" disabled={replying} className="btn-primary">
                  {replying ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Send Reply
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-forest-50 flex items-center justify-center"><Brain size={15} className="text-forest-700" /></div>
              <h3 className="font-semibold text-ink-800 font-sans text-sm">Assistant insights</h3>
            </div>

            {ticket.sentiment && (
              <div className="mb-4 p-3.5 rounded-xl bg-sand-50 border border-sand-100 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${sentiment.tone}`}>
                  <SentimentIcon size={19} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-800">{sentiment.label} sentiment</p>
                  <p className="text-[11px] text-ink-400">Confidence {(ticket.sentimentScore * 100).toFixed(0)}%</p>
                </div>
              </div>
            )}

            {ticket.aiSummary && (
              <div className="p-3.5 rounded-xl bg-paper border border-sand-200">
                <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-ink-400 mb-1.5 flex items-center gap-1"><Sparkles size={11} className="text-forest-600" /> AI summary</p>
                <p className="text-xs text-ink-600 leading-relaxed">{ticket.aiSummary}</p>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="font-semibold text-ink-800 font-sans text-sm mb-3">Actions</h3>
            <div className="space-y-2">
              <button onClick={() => updateStatus('IN_PROGRESS')} className="btn-secondary w-full !justify-start text-sm">
                <CircleDot size={14} className="text-sky-600" /> Mark in progress
              </button>
              <button onClick={() => updateStatus('RESOLVED')} className="btn-primary w-full !justify-start text-sm">
                <CheckCircle2 size={14} /> Mark resolved
              </button>
              <button onClick={() => updateStatus('CLOSED')} className="btn-secondary w-full !justify-start text-sm text-clay-700 hover:bg-clay-50 hover:border-clay-200">
                <XCircle size={14} /> Close ticket
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
