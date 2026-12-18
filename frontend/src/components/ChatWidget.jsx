import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Sparkles, User, Loader2, ArrowUp } from 'lucide-react';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your CRM assistant. Ask me anything about leads, customers, or sales strategy." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ws, setWs] = useState(null);
  const bottomRef = useRef(null);
  const sessionId = useRef(`chat-${Date.now()}`);

  useEffect(() => {
    if (!open) return;
    const socket = new WebSocket(`ws://${window.location.host}/ws?sessionId=${sessionId.current}`);
    socket.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'chat_response') {
        setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
        setLoading(false);
      }
    };
    setWs(socket);
    return () => socket.close();
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setInput('');
    setLoading(true);
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'chat', message: msg }));
    } else {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `Thanks for your message! In demo mode I can't reach the full assistant, but "${msg}" is a great question. Connect the backend for complete AI responses.`
        }]);
        setLoading(false);
      }, 1000);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <motion.button
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-2xl bg-forest-800 hover:bg-forest-700 shadow-float flex items-center justify-center text-sand-50 z-50 transition-colors"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={open ? 'Close assistant' : 'Open assistant'}
      >
        {open ? <X size={21} /> : <MessageCircle size={21} />}
        {!open && (
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-forest-400 rounded-full border-2 border-canvas" />
        )}
      </motion.button>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-6 w-[380px] max-w-[calc(100vw-3rem)] h-[540px] max-h-[calc(100vh-8rem)] z-50 flex flex-col rounded-2xl overflow-hidden shadow-float border border-sand-200 bg-paper"
          >
            {/* Header */}
            <div className="bg-forest-900 px-4 py-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-forest-700 flex items-center justify-center flex-shrink-0">
                <Sparkles size={16} className="text-sand-50" />
              </div>
              <div>
                <p className="text-sm font-semibold text-sand-50">அறம் Assistant</p>
                <p className="text-[10px] text-forest-200 flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 bg-forest-300 rounded-full inline-block" />
                  Online · here to help
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="ml-auto text-forest-200 hover:text-sand-50 transition-colors p-1">
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-paper">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    m.role === 'assistant' ? 'bg-forest-50 text-forest-700 border border-forest-100' : 'bg-sand-200 text-ink-600'
                  }`}>
                    {m.role === 'assistant' ? <Sparkles size={12} /> : <User size={12} />}
                  </div>
                  <div className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === 'assistant'
                      ? 'bg-sand-100 text-ink-700 rounded-tl-md'
                      : 'bg-forest-700 text-sand-50 rounded-tr-md'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-forest-50 border border-forest-100 flex items-center justify-center flex-shrink-0">
                    <Sparkles size={12} className="text-forest-700" />
                  </div>
                  <div className="bg-sand-100 rounded-2xl rounded-tl-md px-4 py-3">
                    <div className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-1.5 h-1.5 bg-forest-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="bg-sand-50 border-t border-sand-200 p-3 flex gap-2">
              <input
                className="input flex-1 !py-2.5 text-sm bg-paper"
                placeholder="Ask anything…"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
              />
              <button
                onClick={send}
                disabled={!input.trim() || loading}
                className="btn-primary px-3.5 !rounded-lg flex-shrink-0"
                aria-label="Send message"
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <ArrowUp size={16} />}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
