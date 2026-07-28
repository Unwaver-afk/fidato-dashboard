import { useState, useRef, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';

const API = 'http://localhost:8000';

export default function AIQuery() {
  const { messages, setMessages } = useOutletContext();
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function handleSubmit(e) {
    e.preventDefault();
    const question = inputVal.trim();
    if (!question || loading) return;

    setInputVal('');
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: 'ai', text: data.answer, sources: data.sources || [] },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'ai', text: `Error: ${err.message}`, sources: [] },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] w-full max-w-4xl mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex-shrink-0 mb-6 text-center">
        <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 tracking-tight">AI Query</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 font-bold">Chat securely with your ingested cybersecurity data</p>
      </div>

      {/* Main Chat Container */}
      <div className="flex-1 bg-white/60 dark:bg-gray-900/50 backdrop-blur-2xl border border-white dark:border-white/10 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden relative transition-colors duration-300">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 dark:via-white/10 to-transparent opacity-50" />
        
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto min-h-0 p-6 space-y-6 scroll-smooth">
          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center h-full text-center animate-in slide-in-from-bottom-4 duration-700">
              <div className="w-20 h-20 rounded-[2rem] bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-gray-800/30 dark:to-gray-700/30 border border-blue-200 dark:border-white/10 shadow-md flex items-center justify-center mb-6">
                <svg className="w-10 h-10 text-blue-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                </svg>
              </div>
              <p className="text-gray-600 dark:text-gray-300 text-sm max-w-sm font-bold leading-relaxed">
                I am your Fidato AI assistant. Ask me anything about your assets, users, risks, or compliance data.
              </p>
              <div className="flex flex-wrap justify-center gap-3 mt-8 max-w-2xl">
                {[
                  'How many high-risk assets do we have?',
                  'List all inactive user accounts',
                  'Which devices are running Windows?',
                  'Are there any anomalies?',
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => { setInputVal(q); inputRef.current?.focus(); }}
                    className="px-4 py-2.5 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-white/10 text-xs font-extrabold text-gray-600 dark:text-gray-300 hover:bg-blue-50/50 dark:hover:bg-gray-700 hover:border-blue-300 dark:hover:border-white/20 hover:text-blue-600 dark:hover:text-white hover:shadow-md transition-all duration-300"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} />
          ))}

          {loading && (
            <div className="flex justify-start animate-in fade-in duration-300">
              <div className="bg-white/80 dark:bg-gray-800/90 backdrop-blur-md border border-gray-100 dark:border-white/5 rounded-3xl rounded-bl-sm px-5 py-4 shadow-sm flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 dark:bg-gray-400 rounded-full animate-bounce shadow-sm" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-blue-500 dark:bg-gray-400 rounded-full animate-bounce shadow-sm" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-blue-500 dark:bg-gray-400 rounded-full animate-bounce shadow-sm" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white/40 dark:bg-gray-950/40 border-t border-gray-200/50 dark:border-white/5 backdrop-blur-lg">
          <form onSubmit={handleSubmit} className="flex gap-3 relative">
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Type your message..."
              disabled={loading}
              className="flex-1 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-full pl-6 pr-14 py-4 text-sm font-bold text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-white/20 focus:border-transparent focus:bg-white dark:focus:bg-gray-900 disabled:opacity-50 transition-all shadow-sm"
            />
            <button
              type="submit"
              disabled={loading || !inputVal.trim()}
              className="absolute right-2 top-2 bottom-2 aspect-square rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:from-gray-300 dark:disabled:from-gray-800 disabled:to-gray-200 dark:disabled:to-gray-700 disabled:text-gray-400 dark:disabled:text-gray-500 text-white flex items-center justify-center transition-all duration-300 shadow-md disabled:shadow-none"
            >
              <svg className="w-4 h-4 ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ msg }) {
  const [showSources, setShowSources] = useState(false);
  const isUser = msg.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
      <div className={`max-w-[85%] ${isUser ? '' : 'space-y-3'}`}>
        <div
          className={`px-5 py-3.5 text-sm font-bold leading-relaxed shadow-md border ${
            isUser
              ? 'bg-gradient-to-tr from-blue-600 to-cyan-500 text-white rounded-3xl rounded-br-sm border-blue-400/20'
              : 'bg-white/90 dark:bg-gray-800/90 backdrop-blur-md text-gray-700 dark:text-gray-200 rounded-3xl rounded-bl-sm border-gray-200 dark:border-white/10'
          }`}
        >
          {msg.text}
        </div>

        {!isUser && msg.sources?.length > 0 && (
          <div className="ml-2">
            <button
              onClick={() => setShowSources((v) => !v)}
              className="text-xs font-extrabold text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors flex items-center gap-1.5 bg-white/80 dark:bg-gray-800/80 px-3 py-1.5 rounded-full border border-gray-200 dark:border-white/10 hover:bg-white dark:hover:bg-gray-800 shadow-sm"
            >
              <svg
                className={`w-3.5 h-3.5 transition-transform duration-300 ${showSources ? 'rotate-90' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
              {msg.sources.length} Sources
            </button>
            
            {/* Sources Expandable Area */}
            <div className={`grid transition-all duration-300 ease-in-out ${showSources ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0 mt-0'}`}>
              <div className="overflow-hidden">
                <div className="flex flex-wrap gap-2">
                  {msg.sources.map((s, j) => (
                    <div
                      key={j}
                      className="bg-gray-50/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200 dark:border-white/10 rounded-2xl p-3 text-xs text-gray-600 dark:text-gray-400 max-w-sm leading-relaxed shadow-sm"
                      title={s.text}
                    >
                      <div className="font-extrabold text-blue-600 dark:text-gray-300 mb-1 uppercase tracking-wider text-[10px]">Source: {s.type}</div>
                      {s.text.length > 150 ? s.text.slice(0, 150) + '…' : s.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
