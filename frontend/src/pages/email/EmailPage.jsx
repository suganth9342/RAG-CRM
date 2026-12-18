import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Send, Brain, Sparkles, Loader2, PenLine, Lightbulb } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function EmailPage() {
  const [searchParams] = useSearchParams();
  const [to, setTo] = useState(searchParams.get('to') || '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templateType, setTemplateType] = useState('FOLLOW_UP');
  const [promptContext, setPromptContext] = useState('');
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);

  const handleGenerateAI = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post('/ai/email/generate', {
        leadName: searchParams.get('name') || to || 'Client',
        company: 'அறம் Client',
        templateType,
        additionalContext: promptContext
      });
      setSubject(data.subject);
      setBody(data.body);
      toast.success('AI email drafted successfully!');
    } catch {
      toast.error('Failed to generate AI email');
    } finally {
      setGenerating(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!to || !subject || !body) return;
    setSending(true);
    try {
      const { data } = await api.post('/emails', {
        to,
        subject,
        body,
        templateType,
        isAiGenerated: true
      });
      await api.put(`/emails/${data.id}/send`);
      toast.success('Email draft sent!');
      setSubject('');
      setBody('');
      setPromptContext('');
    } catch {
      toast.error('Failed to send email');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div>
        <p className="eyebrow mb-2">Outreach</p>
        <h1 className="page-title">Email Studio</h1>
        <p className="page-subtitle">Compose, personalise and send customer emails with the assistant alongside.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Composer */}
        <div className="lg:col-span-2 card p-0">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-sand-200">
            <PenLine size={15} className="text-forest-600" />
            <h3 className="font-semibold text-ink-800 font-sans text-sm">Compose message</h3>
          </div>
          <form onSubmit={handleSend} className="p-6 space-y-4">
            <div>
              <label className="label">To · Recipient Email *</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                <input className="input pl-9" type="email" value={to} onChange={e => setTo(e.target.value)} required placeholder="recipient@example.com" />
              </div>
            </div>
            <div>
              <label className="label">Subject *</label>
              <input className="input" value={subject} onChange={e => setSubject(e.target.value)} required placeholder="Email subject" />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="label">Message body *</label>
                <span className="text-[10px] text-ink-400 mb-1.5">{body.length} characters</span>
              </div>
              <textarea className="input min-h-[260px] font-sans leading-relaxed resize-y" value={body} onChange={e => setBody(e.target.value)} required placeholder="Write your message, or generate a draft using the assistant →" />
            </div>
            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-ink-400 hidden sm:block">Your draft is sent as an AI-assisted email.</p>
              <button type="submit" disabled={sending} className="btn-primary ml-auto">
                {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {sending ? 'Sending…' : 'Send Email'}
              </button>
            </div>
          </form>
        </div>

        {/* AI Assistant */}
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-forest-50 flex items-center justify-center"><Brain size={15} className="text-forest-700" /></div>
              <div>
                <h3 className="font-semibold text-ink-800 font-sans text-sm">Draft assistant</h3>
                <p className="text-[11px] text-ink-400">Generates subject and body</p>
              </div>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="label">Template type</label>
                <select className="input" value={templateType} onChange={e => setTemplateType(e.target.value)}>
                  <option value="FOLLOW_UP">Follow up</option>
                  <option value="PROPOSAL">Proposal detail</option>
                  <option value="THANK_YOU">Thank-you note</option>
                  <option value="REJECTION">Polite rejection</option>
                  <option value="INTRODUCTION">Outreach introduction</option>
                </select>
              </div>
              <div>
                <label className="label">Context & instructions</label>
                <textarea
                  className="input text-xs min-h-28 resize-none leading-relaxed"
                  placeholder="e.g. mention the Monday meeting, highlight the 10% pricing discount…"
                  value={promptContext}
                  onChange={e => setPromptContext(e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={generating}
                className="btn-primary w-full"
              >
                {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {generating ? 'Drafting…' : 'Generate with AI'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-forest-50 border border-forest-100 p-4">
            <p className="text-xs font-semibold text-forest-800 flex items-center gap-1.5 mb-1"><Lightbulb size={13} /> Writing tip</p>
            <p className="text-xs text-forest-700/80 leading-relaxed">Be specific in the context box. Mentioning the recipient’s company, the last conversation, and one clear next step produces the most natural drafts.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
