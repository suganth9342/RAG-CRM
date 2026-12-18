import { useEffect, useState } from 'react';
import { BookOpen, Upload, Send, Brain, Paperclip, Loader2, Sparkles, Trash2, FileText, MessageSquare } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function RAGPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState([]);
  const [answering, setAnswering] = useState(false);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/rag/documents');
      setDocs(data);
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title || file.name);

    try {
      await api.post('/rag/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Document uploaded! Processing chunks…');
      setFile(null);
      setTitle('');
      fetchDocs();
    } catch {
      toast.error('Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleQuery = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAnswering(true);
    try {
      const { data } = await api.post('/rag/query', { question });
      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch {
      toast.error('Failed to retrieve answer from knowledge base');
    } finally {
      setAnswering(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await api.delete(`/rag/documents/${docId}`);
      toast.success('Document deleted');
      fetchDocs();
    } catch {
      toast.error('Failed to delete document');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      <div>
        <p className="eyebrow mb-2">Knowledge</p>
        <h1 className="page-title">Knowledge Assistant</h1>
        <p className="page-subtitle">Upload PDFs and text files, then ask questions grounded in your own documents.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Upload & catalog */}
        <div className="lg:col-span-1 space-y-5">
          <div className="card">
            <h3 className="font-semibold text-ink-800 font-sans text-sm mb-4 flex items-center gap-2">
              <Upload size={15} className="text-forest-600" /> Upload document
            </h3>
            <form onSubmit={handleUpload} className="space-y-3.5">
              <div>
                <label className="label">Title / label</label>
                <input className="input" placeholder="e.g. Sales Playbook Q3" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div className="border border-dashed border-sand-300 rounded-xl p-5 flex flex-col items-center justify-center bg-sand-50/70 cursor-pointer relative hover:border-forest-400 hover:bg-forest-50/40 transition-colors">
                <input
                  type="file"
                  accept=".txt,.pdf"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={e => setFile(e.target.files[0])}
                  required
                />
                <div className="w-9 h-9 rounded-xl bg-paper border border-sand-200 flex items-center justify-center mb-2">
                  {file ? <FileText size={16} className="text-forest-600" /> : <Paperclip size={16} className="text-ink-400" />}
                </div>
                <span className="text-xs text-ink-600 text-center font-medium max-w-full truncate px-2">
                  {file ? file.name : 'Click or drop a PDF / TXT file'}
                </span>
                <span className="text-[10px] text-ink-400 mt-1">Maximum size 10 MB</span>
              </div>
              <button type="submit" disabled={uploading || !file} className="btn-primary w-full">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? 'Processing…' : 'Upload & Process'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 className="font-semibold text-ink-800 font-sans text-sm mb-3">Document catalog</h3>
            {loading ? (
              <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-12 skeleton" />)}</div>
            ) : docs.length === 0 ? (
              <p className="text-xs text-ink-400 py-3">No documents catalogued yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {docs.map(doc => (
                  <div key={doc.id} className="p-2.5 rounded-xl bg-sand-50 border border-sand-200 flex justify-between items-center gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText size={14} className="text-forest-600 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink-700 truncate">{doc.title}</p>
                        <p className="text-[10px] text-ink-400 mt-0.5">{doc.chunkCount || 0} chunks · {doc.status}</p>
                      </div>
                    </div>
                    <button onClick={() => handleDelete(doc.id)} className="text-ink-300 hover:text-clay-600 transition-colors p-1 flex-shrink-0" title="Delete document">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: chat */}
        <div className="lg:col-span-2 card p-0 flex flex-col min-h-[560px]">
          <div className="flex justify-between items-center px-6 py-4 border-b border-sand-200">
            <h3 className="font-semibold text-ink-800 font-sans text-sm flex items-center gap-2">
              <MessageSquare size={15} className="text-forest-600" /> Ask your knowledge base
            </h3>
            <span className="badge badge-green"><Brain size={11} /> pgvector active</span>
          </div>

          <div className="flex-1 p-6">
            {answer ? (
              <div className="space-y-5">
                <div className="p-5 rounded-2xl bg-forest-50/70 border border-forest-100 text-ink-700 text-sm leading-relaxed whitespace-pre-wrap">
                  <p className="eyebrow !text-forest-700 mb-2 flex items-center gap-1.5"><Sparkles size={13} /> Answer</p>
                  {answer}
                </div>
                {sources.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2">Cited sources</p>
                    <div className="flex gap-2 flex-wrap">
                      {sources.map((s, idx) => (
                        <span key={idx} className="badge badge-gray normal-case tracking-normal">
                          <FileText size={10} /> {typeof s === 'string' ? s : s.title || JSON.stringify(s)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-14 h-14 rounded-2xl bg-sand-100 flex items-center justify-center mb-4">
                  <BookOpen size={24} className="text-forest-700" strokeWidth={1.7} />
                </div>
                <p className="font-display text-xl font-semibold text-ink-800">Ask your documents anything</p>
                <p className="text-sm text-ink-400 max-w-sm mt-2 leading-relaxed">
                  Upload a manual, SLA, or pricing playbook, then ask a question. Answers are grounded in your uploaded chunks with citations.
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleQuery} className="p-4 border-t border-sand-200 bg-sand-50/60 flex gap-2">
            <input
              className="input flex-1"
              placeholder="Ask about a manual, SLA, or pricing playbook…"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              required
            />
            <button type="submit" disabled={answering} className="btn-primary">
              {answering ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {answering ? 'Scanning…' : 'Ask AI'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
