import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Send, Brain, Sparkles, Loader2 } from 'lucide-react';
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
        company: 'Nexus Client',
        templateType,
        additionalContext: promptContext
      });
      setSubject(data.subject);
      setBody(data.body);
      toast.success('AI Email drafted successfully!');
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
      // Trigger send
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">AI Email Composer</h1>
          <p className="text-sm text-slate-500 mt-0.5">Automate and customize customer emails using GPT-4o</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Composer Form */}
        <div className="lg:col-span-2 card">
          <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <Mail size={16} /> Compose Email
          </h3>
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="label">To (Recipient Email) *</label>
              <input className="input" type="email" value={to} onChange={e => setTo(e.target.value)} required placeholder="recipient@example.com" />
            </div>
            <div>
              <label className="label">Subject *</label>
              <input className="input" value={subject} onChange={e => setSubject(e.target.value)} required placeholder="Email Subject" />
            </div>
            <div>
              <label className="label">Body *</label>
              <textarea className="input min-h-60 font-sans" value={body} onChange={e => setBody(e.target.value)} required placeholder="Type email body here..." />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={sending} className="btn-primary">
                {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {sending ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </form>
        </div>

        {/* AI Assistant Control Panel */}
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <Brain size={16} className="text-brand-400" />
              <h3 className="font-semibold text-slate-200">AI Draft Assistant</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">Select Template Type</label>
                <select className="input text-xs py-2" value={templateType} onChange={e => setTemplateType(e.target.value)}>
                  <option value="FOLLOW_UP">Follow Up</option>
                  <option value="PROPOSAL">Proposal Detail</option>
                  <option value="THANK_YOU">Thank You Note</option>
                  <option value="REJECTION">Polite Rejection</option>
                  <option value="INTRODUCTION">Outreach Introduction</option>
                </select>
              </div>

              <div>
                <label className="label">Custom Instructions / Context</label>
                <textarea
                  className="input text-xs min-h-24 resize-none"
                  placeholder="e.g. mention the meeting details on Monday, highlight 10% pricing discount..."
                  value={promptContext}
                  onChange={e => setPromptContext(e.target.value)}
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={generating}
                className="btn-primary w-full justify-center text-xs py-2.5 mt-2 gap-1.5"
              >
                {generating ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                {generating ? 'Drafting...' : 'Generate with AI'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
