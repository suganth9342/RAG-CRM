import { useEffect, useState } from 'react';
import { Calendar as LucideCalendar, Plus, Clock, Video, MapPin, Loader2, X, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', startTime: '', endTime: '', location: '', meetingUrl: '', leadId: '' });
  const [creating, setCreating] = useState(false);

  const fetchMeetings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/meetings');
      setMeetings(data);
    } catch {
      toast.error('Failed to fetch meetings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/meetings', form);
      toast.success('Meeting scheduled successfully');
      setShowModal(false);
      setForm({ title: '', description: '', startTime: '', endTime: '', location: '', meetingUrl: '', leadId: '' });
      fetchMeetings();
    } catch {
      toast.error('Failed to schedule meeting');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Calendar</p>
          <h1 className="page-title">Meetings</h1>
          <p className="page-subtitle">Schedule and track engagements with leads and customers</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary self-start md:self-auto"><Plus size={16} /> Schedule Meeting</button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-forest-600" size={30} /></div>
      ) : meetings.length === 0 ? (
        <div className="card text-center py-16">
          <div className="w-14 h-14 rounded-2xl bg-sand-100 flex items-center justify-center mx-auto mb-4">
            <LucideCalendar size={24} className="text-ink-400" />
          </div>
          <p className="font-display text-lg font-semibold text-ink-800">No meetings scheduled</p>
          <p className="text-sm text-ink-400 mt-1">Click “Schedule Meeting” to plan your first engagement.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {meetings.map(m => {
            const start = new Date(m.startTime);
            const end = new Date(m.endTime);
            return (
              <div key={m.id} className="card card-hover p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start gap-3.5">
                    {/* Date block */}
                    <div className="w-12 flex-shrink-0 rounded-xl bg-forest-50 border border-forest-100 text-center py-2">
                      <p className="text-[9px] uppercase tracking-[0.12em] font-semibold text-forest-600">{start.toLocaleDateString('en-US', { month: 'short' })}</p>
                      <p className="font-display text-lg font-semibold text-forest-800 leading-none">{start.getDate()}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold text-ink-900 leading-snug">{m.title}</h3>
                        <span className={`badge flex-shrink-0 ${m.status === 'COMPLETED' ? 'badge-green' : 'badge-blue'}`}>{m.status}</span>
                      </div>
                      {m.description && <p className="text-xs text-ink-500 mt-1.5 leading-relaxed line-clamp-2">{m.description}</p>}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-ink-500 pl-1">
                    <div className="flex items-center gap-2">
                      <Clock size={13} className="text-ink-400" />
                      <span>{start.toLocaleString()} – {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    {m.meetingUrl && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Video size={13} className="text-forest-600 flex-shrink-0" />
                        <a href={m.meetingUrl} target="_blank" rel="noreferrer" className="text-forest-700 hover:text-forest-900 font-medium truncate hover:underline">{m.meetingUrl}</a>
                      </div>
                    )}
                    {m.location && (
                      <div className="flex items-center gap-2">
                        <MapPin size={13} className="text-ink-400" />
                        <span>{m.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                {m.lead && (
                  <div className="mt-4 pt-3 border-t border-sand-200 flex items-center gap-2 text-xs">
                    <span className="w-6 h-6 rounded-full avatar text-[9px] flex-shrink-0"><User size={11} /></span>
                    <span className="text-ink-400">Lead context</span>
                    <span className="ml-auto font-medium text-ink-700 truncate">{m.lead.firstName} {m.lead.lastName}{m.lead.company ? ` · ${m.lead.company}` : ''}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="bg-paper rounded-2xl border border-sand-200 shadow-float w-full max-w-lg max-h-[90vh] overflow-y-auto" initial={{ scale: 0.96, y: 10, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, y: 10, opacity: 0 }} transition={{ duration: 0.18 }}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-sand-200">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink-900">Schedule a meeting</h2>
                  <p className="text-xs text-ink-400 mt-0.5">Reserve time and attach it to a lead.</p>
                </div>
                <button onClick={() => setShowModal(false)} className="text-ink-400 hover:text-ink-700 p-1.5 rounded-lg hover:bg-sand-100 transition-colors"><X size={17} /></button>
              </div>
              <form onSubmit={handleCreate} className="p-6 space-y-4">
                <div>
                  <label className="label">Meeting Title *</label>
                  <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Description</label>
                  <textarea className="input min-h-20 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Start Time *</label>
                    <input className="input" type="datetime-local" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="label">End Time *</label>
                    <input className="input" type="datetime-local" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Location / Room</label>
                    <input className="input" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Meeting URL</label>
                    <input className="input" value={form.meetingUrl} onChange={e => setForm(f => ({ ...f, meetingUrl: e.target.value }))} placeholder="https://meet.google.com/…" />
                  </div>
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={creating} className="btn-primary">
                    {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                    {creating ? 'Scheduling…' : 'Schedule'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
