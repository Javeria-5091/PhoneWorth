import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MessageSquare, RotateCcw, Send } from 'lucide-react';
import { sendChatMessage } from '../lib/api';
import { createSessionId } from '../lib/format';
import type { ChatMessage } from '../types';

const STARTER_PROMPTS = [
  'What is a fair price for a Samsung Galaxy A54 in good condition?',
  'How much does PTA approval affect used iPhone prices?',
  'Suggest reliable used phones under Rs 70,000 in Pakistan.',
];

interface ChatPageProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  sessionId: string;
  onResetSession: () => void;
}

export function ChatPage({
  messages,
  setMessages,
  sessionId,
  onResetSession,
}: ChatPageProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending]);

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setLastFailedInput(null);
    setInput('');

    const userMessage: ChatMessage = {
      id: createSessionId(),
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsSending(true);

    try {
      const replyText = await sendChatMessage(sessionId, trimmed);
      const assistantMessage: ChatMessage = {
        id: createSessionId(),
        role: 'assistant',
        content: replyText || 'I did not receive any text back. Please try asking again.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      setLastFailedInput(trimmed);
      const errorMessage: ChatMessage = {
        id: createSessionId(),
        role: 'assistant',
        content:
          'Sorry, I could not reach the PhoneWorth chat service right now. Please check your connection and try again in a moment.',
        timestamp: Date.now(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitPrompt(input);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt(input);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Pricing chat
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary mt-1">
            Ask about used phone prices, PTA impact, comparisons, or buying advice in Pakistan.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onResetSession}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-ink-secondary hover:text-ink bg-white border border-line-strong rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            New chat
          </button>
        )}
      </div>

      <section className="bg-white border border-line rounded-xl flex flex-col overflow-hidden h-[68vh] min-h-[420px] max-h-[620px]">
        {/* Scrollable message list */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-6">
              <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                <MessageSquare className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-ink mt-4">
                Ask anything about used phones
              </h2>
              <p className="text-sm text-ink-secondary mt-1.5">
                Start with one of these questions or type your own below.
              </p>

              <div className="mt-6 w-full flex flex-col gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submitPrompt(prompt)}
                    className="w-full text-left px-4 py-3 text-sm text-ink bg-canvas hover:bg-accent-soft hover:text-accent border border-line rounded-lg transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-accent text-white'
                      : msg.isError
                      ? 'bg-red-50 border border-red-200 text-red-900'
                      : 'bg-canvas border border-line text-ink'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  ) : (
                    <div className="markdown-body break-words">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isSending && (
            <div className="flex justify-start" aria-live="polite" aria-label="Assistant is typing">
              <div className="bg-canvas border border-line rounded-xl px-4 py-3.5 inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-ink-muted typing-dot" />
                <span className="w-2 h-2 rounded-full bg-ink-muted typing-dot" />
                <span className="w-2 h-2 rounded-full bg-ink-muted typing-dot" />
                <span className="sr-only">Typing…</span>
              </div>
            </div>
          )}

          {lastFailedInput && !isSending && (
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => void submitPrompt(lastFailedInput)}
                className="text-xs font-medium text-accent hover:underline cursor-pointer"
              >
                Retry last message
              </button>
            </div>
          )}

          <div ref={scrollAnchorRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleFormSubmit}
          className="p-3 sm:p-4 border-t border-line bg-white flex items-end gap-2.5"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about a model, budget, or PTA price…"
            disabled={isSending}
            className="flex-1 resize-none max-h-32 px-3.5 py-2.5 text-sm bg-canvas border border-line-strong rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
