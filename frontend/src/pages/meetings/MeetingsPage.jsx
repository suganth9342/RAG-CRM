import { useEffect, useState } from 'react';
import { Calendar as LucideCalendar, Plus, Clock, Video, MapPin, Loader2 } from 'lucide-react';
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
      fetchMeetings();
    } catch {
      toast.error('Failed to schedule meeting');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Meetings</h1>
          <p className="text-sm text-slate-500 mt-0.5">Schedule and track user/lead engagements</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={16} /> Schedule Meeting</button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-brand-400" size={32} /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {meetings.length === 0 ? (
            <div className="md:col-span-2 text-center py-12 card text-slate-500">
              <LucideCalendar size={48} className="mx-auto mb-3 text-slate-600" />
              <p className="text-sm">No scheduled meetings. Click "Schedule Meeting" to get started.</p>
            </div>
          ) : (
            meetings.map(m => (
              <div key={m.id} className="card card-hover flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-slate-200">{m.title}</h3>
                    <span className={`badge ${m.status === 'COMPLETED' ? 'badge-green' : 'badge-blue'}`}>{m.status}</span>
                  </div>
                  {m.description && <p className="text-xs text-slate-400 mb-4">{m.description}</p>}

                  <div className="space-y-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Clock size={13} />
                      <span>{new Date(m.startTime).toLocaleString()} - {new Date(m.endTime).toLocaleTimeString()}</span>
                    </div>
                    {m.meetingUrl && (
                      <div className="flex items-center gap-2">
                        <Video size={13} className="text-brand-400" />
                        <a href={m.meetingUrl} target="_blank" rel="noreferrer" className="text-brand-400 hover:underline truncate">{m.meetingUrl}</a>
                      </div>
                    )}
                    {m.location && (
                      <div className="flex items-center gap-2">
                        <MapPin size={13} />
                        <span>{m.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                {m.lead && (
                  <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs">
                    <span className="text-slate-500">Lead Context:</span>
                    <span className="font-medium text-slate-300">{m.lead.firstName} {m.lead.lastName} ({m.lead.company || 'Nexus Client'})</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-lg">
            <h2 className="text-lg font-bold text-slate-100 mb-4">Schedule Meeting</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">Meeting Title *</label>
                <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input min-h-16" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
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
                  <label className="label">Meeting URL (e.g. Google Meet)</label>
                  <input className="input" value={form.meetingUrl} onChange={e => setForm(f => ({ ...f, meetingUrl: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? <Loader2 size={14} className="animate-spin" /> : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
