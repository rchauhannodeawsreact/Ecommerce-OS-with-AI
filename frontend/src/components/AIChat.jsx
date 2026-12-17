import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Sparkles } from 'lucide-react';
import API from '../api/axios';

export default function AIChat({ productId }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! I\'m Meenakshi AI Commerce ✨ How can I help you find the perfect product today?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: 'user', content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const { data } = await API.post('/ai/chat', {
        messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        productId,
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Sorry, I\'m having trouble connecting right now. Please try again later.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="ai-chat-toggle" onClick={() => setOpen(!open)} title="Chat with Meenakshi AI Commerce">
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {open && (
        <div className="ai-chat-panel">
          <div
            style={{
              padding: '1rem',
              background: 'linear-gradient(135deg, var(--primary), #a855f7)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Sparkles size={18} />
            <strong>Meenakshi AI Commerce Assistant</strong>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '0.6rem 0.9rem',
                  borderRadius: 12,
                  background: m.role === 'user' ? 'var(--primary)' : 'var(--bg-elevated)',
                  fontSize: '0.9rem',
                  lineHeight: 1.45,
                }}
              >
                {m.content}
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: 'flex-start', padding: '0.6rem 0.9rem', background: 'var(--bg-elevated)', borderRadius: 12, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Thinking...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Ask about products, shipping..."
              style={{
                flex: 1,
                padding: '0.6rem 0.9rem',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--text)',
                outline: 'none',
                fontSize: '0.9rem',
              }}
            />
            <button className="btn btn-primary btn-sm" onClick={send} disabled={loading}>
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
