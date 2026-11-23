import React, { useState } from 'react';
import { MessageSquare, Send, Sparkles, Shield, Bot, User } from 'lucide-react';

const SUGGESTED_QUERIES = [
  'Show top 5 overdue invoices by risk score',
  'What is our expected cash recovery this week?',
  'Which payment promises are pending?',
  'Simulate +10% collection recovery scenario'
];

export function CashRecoveryCopilot({ onInquire }) {
  const [messages, setMessages] = useState([
    {
      sender: 'copilot',
      message: 'Hello! I am your Cash Recovery Copilot. Grounded strictly in your authorized financial data, I can evaluate debtor risk, forecast cash flow, and answer collection questions across your Indian B2B portfolio.'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);

  const handleSend = async (textToSend) => {
    const q = textToSend || input;
    if (!q.trim() || loading) return;

    const userMsg = { sender: 'user', message: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await onInquire(q, conversationId);
      if (res?.data) {
        setConversationId(res.data.conversationId);
        setMessages((prev) => [
          ...prev,
          {
            sender: 'copilot',
            message: res.data.reply,
            groundedData: res.data.groundedData,
            suggestedFollowUps: res.data.suggestedFollowUps
          }
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'copilot',
          message: `Apologies, I encountered an error: ${err.message}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[650px]">
      {/* Header */}
      <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Cash Recovery Copilot</h2>
            <p className="text-[11px] text-slate-400">Grounded financial inquiry & explainable analysis</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
          <Shield className="w-3.5 h-3.5" />
          <span>Strictly Read-Only</span>
        </div>
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-6 py-2.5 bg-slate-800/20 border-b border-slate-800 flex gap-2 overflow-x-auto text-[11px]">
        {SUGGESTED_QUERIES.map((sq, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(sq)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white whitespace-nowrap transition-colors flex items-center gap-1.5 border border-slate-700/60"
          >
            <Sparkles className="w-3 h-3 text-indigo-400" />
            <span>{sq}</span>
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-3 text-xs ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.sender === 'copilot' && (
              <div className="w-7 h-7 rounded-lg bg-indigo-600/30 text-indigo-400 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-xl rounded-xl p-3.5 whitespace-pre-wrap leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-sky-600 text-white rounded-br-none'
                  : 'bg-slate-800 text-slate-200 border border-slate-700/60 rounded-bl-none'
              }`}
            >
              {m.message}

              {m.suggestedFollowUps && m.suggestedFollowUps.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-700/50 flex flex-wrap gap-1.5">
                  {m.suggestedFollowUps.map((sfu, sidx) => (
                    <button
                      key={sidx}
                      onClick={() => handleSend(sfu)}
                      className="text-[10px] bg-slate-900/60 hover:bg-slate-900 px-2 py-0.5 rounded text-sky-400 border border-slate-700"
                    >
                      {sfu}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {m.sender === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3 text-xs text-slate-400 items-center">
            <div className="w-7 h-7 rounded-lg bg-indigo-600/30 text-indigo-400 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <span>Analyzing financial data...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-4 bg-slate-800/40 border-t border-slate-800 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Copilot about overdue accounts, cash forecasts, or debtor risk..."
          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
