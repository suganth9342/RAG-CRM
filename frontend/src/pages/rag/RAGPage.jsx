import { useEffect, useState } from 'react';
import { BookOpen, Upload, Send, Brain, Paperclip, Loader2, Sparkles } from 'lucide-react';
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
      toast.success('Document uploaded successfully! Processing chunks...');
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
        <h1 className="text-2xl font-bold text-slate-100">RAG Knowledge Assistant</h1>
        <p className="text-sm text-slate-500 mt-0.5">Upload PDFs and text files, chunk them, embed, and query with AI</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Upload & Manage Docs */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <Upload size={16} /> Upload Document
            </h3>
            <form onSubmit={handleUpload} className="space-y-3">
              <div>
                <label className="label">Title / Label</label>
                <input className="input" placeholder="e.g. Sales Playbook Q3" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div className="border border-dashed border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center bg-surface-800/40 cursor-pointer relative hover:border-brand-500 transition-colors">
                <input
                  type="file"
                  accept=".txt,.pdf"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={e => setFile(e.target.files[0])}
                  required
                />
                <Paperclip size={24} className="text-slate-500 mb-2" />
                <span className="text-xs text-slate-400 text-center font-medium">
                  {file ? file.name : 'Click or drop text/pdf file here'}
                </span>
                <span className="text-[10px] text-slate-600 mt-1">Maximum size 10MB</span>
              </div>
              <button type="submit" disabled={uploading || !file} className="btn-primary w-full justify-center text-xs py-2.5">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? 'Processing Document...' : 'Upload & Process'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-3">Knowledge Base Catalog</h3>
            {loading ? (
              <div className="skeleton h-24 w-full" />
            ) : docs.length === 0 ? (
              <p className="text-xs text-slate-500">No documents cataloged yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {docs.map(doc => (
                  <div key={doc.id} className="p-2.5 rounded-lg bg-surface-800 border border-slate-700/50 flex justify-between items-center">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-300 truncate">{doc.title}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{doc.chunkCount || 0} chunks · {doc.status}</p>
                    </div>
                    <button onClick={() => handleDelete(doc.id)} className="text-[10px] text-red-400 hover:underline">Delete</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: RAG Chat Assistant */}
        <div className="lg:col-span-2 card flex flex-col justify-between min-h-[500px]">
          <div>
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-700/50">
              <h3 className="font-semibold text-slate-200 flex items-center gap-2">
                <BookOpen size={16} /> Knowledge Chat Room
              </h3>
              <span className="badge badge-purple text-[10px] flex items-center gap-1"><Brain size={12} /> pgvector active</span>
            </div>

            {/* Answer Display */}
            {answer ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-brand-500/10 border border-brand-500/20 text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
                  <p className="font-semibold text-brand-300 text-xs mb-1.5 flex items-center gap-1"><Sparkles size={13} /> Answer</p>
                  {answer}
                </div>
                {sources.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-400 mb-1.5">Cited Sources:</p>
                    <div className="flex gap-2 flex-wrap">
                      {sources.map((s, idx) => (
                        <span key={idx} className="badge badge-gray text-[10px]">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16 text-slate-500 flex flex-col items-center justify-center">
                <Brain size={48} className="text-slate-600 mb-3" />
                <p className="text-sm max-w-sm text-center">Ask a question about your uploaded corporate PDFs and manuals. NexusAI will scan chunks and extract answers with citations.</p>
              </div>
            )}
          </div>

          {/* Question Input */}
          <form onSubmit={handleQuery} className="mt-6 pt-4 border-t border-slate-700/50 flex gap-2">
            <input
              className="input flex-1"
              placeholder="Ask a question about manual, SLA, pricing playbook..."
              value={question}
              onChange={e => setQuestion(e.target.value)}
              required
            />
            <button type="submit" disabled={answering} className="btn-primary">
              {answering ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {answering ? 'Scanning...' : 'Ask AI'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
