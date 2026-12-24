'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SearchResult } from '@/types/search';
import { getExternalUrl } from './get-external-url';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean;
}

interface AiAnswerPanelProps {
  query: string;
  sources: SearchResult[];
  userCity?: string;
  onSourceClick?: (source: SearchResult) => void;
  onClose?: () => void;
}

/** Durée lisible : « 3 minutes », « 2 heures ». */
function formatWait(seconds: number): string {
  if (seconds < 90) return 'une minute';
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? 'une heure' : `${hours} heures`;
}

/** Explication affichée quand l'IA ne peut pas répondre ; la recherche, elle, marche toujours. */
function explainFailure(code?: string, retryAfterSeconds?: number): string {
  const wait = retryAfterSeconds ? ` dans environ ${formatWait(retryAfterSeconds)}` : ' un peu plus tard';
  switch (code) {
    case 'quota':
      return `L'IA a atteint sa limite d'utilisation. Elle sera de nouveau disponible${wait}. Les résultats de votre recherche restent affichés ci-dessous.`;
    default:
      return "L'IA est momentanément indisponible. Les résultats de votre recherche restent affichés ci-dessous.";
  }
}

/** Seules les informations utiles à la réponse sont envoyées au modèle. */
function toContextDoc(item: SearchResult) {
  const { title, name, category, city, street, rating, openingHours, phone, website, collection } = item;
  return { title, name, category, city, street, rating, openingHours, phone, website, collection };
}

// ── Markdown léger ────────────────────────────────────────────────
function parseBold(text: string) {
  const parts = text.split(/\*\*([^*]+)\*\*/g);
  return parts.map((p, i) =>
    i % 2 === 1
      ? <strong key={i} className="font-semibold text-gray-900 dark:text-white">{p}</strong>
      : p
  );
}

function Prose({ text }: { text: string }) {
  if (!text) return null;
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];
  let ulBuffer: string[] = [];

  const flushUl = (key: string) => {
    if (!ulBuffer.length) return;
    nodes.push(
      <ul key={key} className="my-3 space-y-2">
        {ulBuffer.map((item, j) => (
          <li key={j} className="flex gap-3 text-[15px] text-gray-700 dark:text-gray-300 leading-7">
            <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex-shrink-0" />
            <span>{parseBold(item)}</span>
          </li>
        ))}
      </ul>
    );
    ulBuffer = [];
  };

  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) { flushUl(`ul${i}`); return; }

    if (line.startsWith('- ') || line.startsWith('• ')) {
      ulBuffer.push(line.slice(2));
      return;
    }
    const numbered = line.match(/^(\d+)\.\s+(.*)/);
    if (numbered) {
      flushUl(`ul${i}`);
      nodes.push(
        <div key={i} className="flex gap-3 items-baseline text-[15px] text-gray-700 dark:text-gray-300 leading-7 mb-1">
          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600 dark:bg-blue-500 text-white text-[11px] font-bold flex items-center justify-center translate-y-0.5">
            {numbered[1]}
          </span>
          <span>{parseBold(numbered[2])}</span>
        </div>
      );
      return;
    }
    flushUl(`ul${i}`);
    nodes.push(
      <p key={i} className="text-[15px] text-gray-700 dark:text-gray-300 leading-7 mb-2 last:mb-0">
        {parseBold(line)}
      </p>
    );
  });
  flushUl('ul-final');
  return <div className="space-y-0.5">{nodes}</div>;
}

// ── Favicon helper ────────────────────────────────────────────────
function SourceFavicon({ website, title }: { website?: string; title?: string }) {
  const [err, setErr] = useState(false);
  if (website && !err) {
    try {
      const host = new URL(website.startsWith('http') ? website : 'https://' + website).hostname;
      return (
        <img
          src={`https://www.google.com/s2/favicons?domain=${host}&sz=32`}
          onError={() => setErr(true)}
          alt=""
          className="w-4 h-4 rounded-sm object-contain flex-shrink-0"
        />
      );
    } catch {}
  }
  const letter = (title?.[0] ?? '?').toUpperCase();
  return (
    <span className="w-4 h-4 rounded-sm bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-[9px] font-bold flex items-center justify-center flex-shrink-0">
      {letter}
    </span>
  );
}

// ── Sparkle icon (Google AI style) ───────────────────────────────
function SparkleIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2L13.5 9.5L21 12L13.5 14.5L12 22L10.5 14.5L3 12L10.5 9.5L12 2Z"
        fill="url(#ai-grad)" />
      <defs>
        <linearGradient id="ai-grad" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4285F4" />
          <stop offset="0.5" stopColor="#9B5DE5" />
          <stop offset="1" stopColor="#F15BB5" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// ── Main component ────────────────────────────────────────────────
export function AiAnswerPanel({ query, sources, userCity, onSourceClick, onClose }: AiAnswerPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const startedRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (expanded) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, expanded]);

  /** Demande la suite de la conversation ; `history` vide = premier aperçu. */
  const askAi = useCallback(
    async (history: ChatMessage[]) => {
      setLoading(true);
      setFailure(null);
      setMessages([...history, { role: 'assistant', content: '', streaming: true }]);
      let answer = '';

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query,
            context: sources.slice(0, 12).map(toContextDoc),
            history: history.map(({ role, content }) => ({ role, content })),
            userCity,
          }),
        });
        if (!res.ok || !res.body) {
          const error = await res.json().catch(() => null);
          setFailure(explainFailure(error?.code, error?.retryAfterSeconds));
          setMessages(history);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          answer += decoder.decode(value, { stream: true });
          setMessages([...history, { role: 'assistant', content: answer, streaming: true }]);
        }
        setMessages([...history, { role: 'assistant', content: answer }]);
      } catch {
        // Coupure en cours de route : on garde ce qui est déjà arrivé.
        setMessages(answer ? [...history, { role: 'assistant', content: answer }] : history);
        setFailure(answer ? 'La réponse a été interrompue.' : explainFailure());
      } finally {
        setLoading(false);
      }
    },
    [query, sources, userCity]
  );

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    askAi([]);
  }, [askAi]);

  /** Relance la dernière demande restée sans réponse complète. */
  const handleRetry = () => askAi(messages[messages.length - 1]?.role === 'user' ? messages : messages.slice(0, -1));

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    setExpanded(true);
    await askAi([...messages, { role: 'user', content: text }]);
    inputRef.current?.focus();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const firstMessage = messages[0];
  const chatMessages = messages.slice(1); // follow-ups après la première réponse
  const hasFollowUps = chatMessages.length > 0;

  return (
    <div className="mb-6 rounded-2xl border border-[#dde3ea] dark:border-gray-700 bg-white dark:bg-[#1e1e2e] overflow-hidden shadow-sm">

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div className="flex items-center gap-2">
          {/* Mini logo YowYob : cercle bleu + "b" blanc + roues dorées + anse noire */}
          <svg width="22" height="22" viewBox="0 0 100 105" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Anse noire */}
            <path d="M28 8 Q28 2 36 2 Q44 2 44 10 L44 28" stroke="#1a1a1a" strokeWidth="11" strokeLinecap="round" fill="none"/>
            {/* Cercle bleu principal */}
            <circle cx="55" cy="55" r="42" fill="#3A6DB5"/>
            {/* "b" blanc découpé : corps vertical + ventre circulaire */}
            <rect x="38" y="20" width="12" height="58" rx="6" fill="white"/>
            <circle cx="58" cy="63" r="18" fill="white"/>
            <circle cx="58" cy="63" r="10" fill="#3A6DB5"/>
            {/* Roues dorées */}
            <circle cx="38" cy="94" r="7" fill="#D4A017"/>
            <circle cx="70" cy="94" r="7" fill="#D4A017"/>
          </svg>
          <span className="text-[15px] font-medium text-gray-800 dark:text-gray-200 tracking-tight">
            Aperçu IA
          </span>
          {userCity && (
            <span className="text-[12px] text-gray-400 dark:text-gray-500">· {userCity}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-lg leading-none"
              aria-label="Fermer"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* ── Réponse initiale ── */}
      <div className="px-5 pb-2">
        {loading && !firstMessage?.content ? (
          <div className="flex gap-2 items-center py-3 px-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/20">
            <div className="flex gap-1">
              {[0, 120, 240].map(d => (
                <span key={d}
                  className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 animate-bounce"
                  style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
            <span className="text-[13px] text-blue-500 dark:text-blue-400">L&apos;IA analyse les résultats…</span>
          </div>
        ) : firstMessage?.role === 'assistant' && (
          <div className="font-roboto rounded-xl bg-gradient-to-br from-blue-50/40 to-transparent dark:from-blue-950/10 dark:to-transparent px-4 py-3 border border-blue-100/60 dark:border-blue-900/20">
            <Prose text={firstMessage?.content ?? ''} />
            {firstMessage?.streaming && (
              <span className="inline-block w-[3px] h-[15px] bg-blue-500 ml-0.5 animate-pulse rounded-sm align-middle" />
            )}
          </div>
        )}
      </div>

      {/* ── Sources ── */}
      {sources.length > 0 && (
        <div className="px-5 py-3">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {sources.slice(0, 8).map(src => (
              <button
                key={src.id}
                onClick={() => {
                  onSourceClick?.(src);
                  const url = getExternalUrl(src);
                  if (url) window.open(url, '_blank', 'noopener,noreferrer');
                  else window.location.href = `/search/${src.id}`;
                }}
                className="flex-shrink-0 flex items-center gap-1.5 bg-[#f0f4f9] dark:bg-gray-800 hover:bg-[#e3eaf4] dark:hover:bg-gray-700 rounded-full px-3 py-1.5 transition-colors border border-transparent hover:border-blue-100 dark:hover:border-blue-900/40 group"
              >
                <SourceFavicon website={src.website} title={src.title || src.name} />
                <span className="text-[12px] text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate max-w-[130px] transition-colors">
                  {src.title || src.name}
                </span>
              </button>
            ))}
            {sources.length > 8 && (
              <span className="flex-shrink-0 flex items-center text-[12px] text-gray-400 px-2">
                +{sources.length - 8}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Thread de suivi (affiché si questions posées) ── */}
      {hasFollowUps && (
        <div className="border-t border-[#dde3ea] dark:border-gray-700 mx-4 mb-3" />
      )}
      {hasFollowUps && (
        <div className="px-5 space-y-4 pb-3 max-h-[360px] overflow-y-auto">
          {chatMessages.map((msg, i) => (
            <div key={i}>
              {msg.role === 'user' ? (
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-[10px] font-bold">U</span>
                  </div>
                  <p className="text-[15px] font-medium text-gray-800 dark:text-gray-200 pt-0.5">{msg.content}</p>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 pl-1">
                  <SparkleIcon size={16} />
                  <div className="text-[15px] leading-relaxed text-gray-700 dark:text-gray-300 flex-1">
                    <Prose text={msg.content || '…'} />
                    {msg.streaming && (
                      <span className="inline-block w-[3px] h-[14px] bg-blue-500 ml-0.5 animate-pulse rounded-sm align-middle" />
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}

      {failure && (
        <div
          role="status"
          className="mx-5 mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm"
        >
          <span className="flex-1 min-w-[220px]">{failure}</span>
          <button onClick={handleRetry} className="font-medium underline underline-offset-2">
            Réessayer
          </button>
        </div>
      )}

      {/* ── Barre de question de suivi (style Google) ── */}
      <div className="px-4 pb-4 pt-1">
        <div className="flex items-center gap-3 rounded-full border border-[#dde3ea] dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2.5 hover:border-blue-300 dark:hover:border-blue-700 focus-within:border-blue-400 dark:focus-within:border-blue-500 focus-within:shadow-[0_0_0_2px_rgba(66,133,244,0.12)] transition-all">
          <SparkleIcon size={16} />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Poser une question de suivi"
            disabled={loading || firstMessage?.role !== 'assistant'}
            className="flex-1 text-[14px] text-gray-700 dark:text-gray-300 bg-transparent outline-none placeholder-gray-400 dark:placeholder-gray-500 disabled:opacity-40"
          />
          {input.trim() && (
            <button
              onClick={handleSend}
              disabled={loading}
              className="flex-shrink-0 text-blue-600 hover:text-blue-700 disabled:opacity-40 transition-colors"
              aria-label="Envoyer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
