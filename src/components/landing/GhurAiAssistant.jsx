import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Loader2, Sparkles, RotateCcw } from 'lucide-react';

/**
 * GhurAi (ঘুরAI) — Bhromon's live Bangladesh travel assistant.
 *
 * The assistant is mounted once at the application level so it is available on
 * every page. It presents itself as a round-edged edge tab — logo, name and a
 * close cross — which can be dismissed with the cross. Dismissing hides the
 * tab for the rest of the session; reopening it is done from the small
 * restore button that replaces the tab.
 *
 * All answers come from the server's /api/assistant endpoint. There are no
 * mock replies here: the component only renders what the API returns.
 */

const MAX_CHARS = 800;

const SUGGESTIONS = {
    en: [
        "Dhaka theke Cox's Bazar jabo",
        'Sylhet e kothay ghura jay?',
        '2 diner tour budget koto?',
        'Cheapest transport to Sajek?',
    ],
    bn: [
        'ঢাকা থেকে কক্সবাজার যাব',
        'সিলেটে কোথায় ঘুরতে যায়?',
        '২ দিনের ভ্রমণে বাজেট কত?',
        'সাজেকে যাওয়ার সস্তা উপায় কী?',
    ],
};

/** Render the assistant's Markdown-lite reply: bold headings, tables and lists. */
function RichText({ text }) {
    const blocks = String(text || '').split(/\n{2,}/);
    return (
        <div className="space-y-2.5">
            {blocks.map((block, index) => {
                const lines = block.split('\n');
                // A table block starts with a header row and a |---|---| rule.
                if (lines.length > 1 && /^\|[\s:-]+\|/.test(lines[1] || '')) {
                    const header = lines[0].split('|').slice(1, -1).map(c => c.trim());
                    const rows = lines.slice(2).filter(Boolean).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
                    return (
                        <table key={index} className="w-full border-collapse text-left text-[0.8rem]">
                            <thead>
                                <tr>
                                    {header.map((cell, i) => (
                                        <th key={i} className="border-b border-charcoal-800/15 pb-1.5 pr-3 font-semibold text-charcoal-900">{renderInline(cell)}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, r) => (
                                    <tr key={r}>
                                        {row.map((cell, c) => (
                                            <td key={c} className="border-b border-charcoal-800/10 py-1.5 pr-3 align-top text-charcoal-600">{renderInline(cell)}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    );
                }
                if (lines.every(line => line.trim().startsWith('- '))) {
                    return (
                        <ul key={index} className="space-y-1">
                            {lines.map((line, i) => (
                                <li key={i} className="flex gap-2">
                                    <span aria-hidden="true" className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-forest-600" />
                                    <span>{renderInline(line.trim().slice(2))}</span>
                                </li>
                            ))}
                        </ul>
                    );
                }
                if (lines.every(line => /^\d+\.\s/.test(line.trim()))) {
                    return (
                        <ol key={index} className="space-y-1">
                            {lines.map((line, i) => (
                                <li key={i} className="flex gap-2">
                                    <span aria-hidden="true" className="shrink-0 font-semibold text-forest-700">{line.trim().split('.')[0]}.</span>
                                    <span>{renderInline(line.trim().replace(/^\d+\.\s/, ''))}</span>
                                </li>
                            ))}
                        </ol>
                    );
                }
                return <p key={index}>{renderInline(block)}</p>;
            })}
        </div>
    );
}

/** Inline **bold**, *italic* and `code` markers inside one block of text. */
function renderInline(text) {
    const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
    return parts.map((part, index) => {
        if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={index} className="font-semibold text-charcoal-900">{part.slice(2, -2)}</strong>;
        if (/^\*[^*]+\*$/.test(part)) return <em key={index}>{part.slice(1, -1)}</em>;
        if (/^`[^`]+`$/.test(part)) return <code key={index} className="rounded bg-charcoal-900/10 px-1 py-0.5 font-mono text-[0.78em]">{part.slice(1, -1)}</code>;
        return <React.Fragment key={index}>{part}</React.Fragment>;
    });
}

export const GhurAiAssistant = ({ lang, t }) => {
    const [dismissed, setDismissed] = useState(false);
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const listRef = useRef(null);
    const inputRef = useRef(null);
    const triggerRef = useRef(null);
    const isBn = lang === 'bn';

    // The dismissal is remembered for the session so the tab does not
    // reappear on every route change.
    useEffect(() => {
        if (sessionStorage.getItem('bv_ghurai_dismissed') === '1') setDismissed(true);
    }, []);

    // Escape closes the panel; focus returns to the trigger.
    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    useEffect(() => {
        if (open) inputRef.current?.focus();
    }, [open]);

    // Keep the newest message in view.
    useEffect(() => {
        const node = listRef.current;
        if (node) node.scrollTop = node.scrollHeight;
    }, [messages, loading]);

    const send = async (rawText) => {
        const text = String(rawText || '').trim();
        if (!text || loading) return;
        const userTurn = { role: 'user', text };
        // Send only the recent turns; the server trims further if needed.
        const history = messages.slice(-12).map(m => ({ role: m.role, text: m.text }));
        setMessages(prev => [...prev, userTurn]);
        setInput('');
        setError(null);
        setLoading(true);
        try {
            const res = await fetch('/api/assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text, history, lang }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok)
                throw new Error(data.error || t.ghuraiError);
            setMessages(prev => [...prev, { role: 'assistant', text: data.reply, source: data.source }]);
        }
        catch (err) {
            setError(err.message || t.ghuraiError);
        }
        finally {
            setLoading(false);
        }
    };

    const handleDismiss = () => {
        setDismissed(true);
        setOpen(false);
        sessionStorage.setItem('bv_ghurai_dismissed', '1');
    };

    const handleReopen = () => {
        setDismissed(false);
        sessionStorage.removeItem('bv_ghurai_dismissed');
    };

    if (dismissed) {
        // A small, quiet way back after the tab was crossed out.
        return (
            <button
                type="button"
                onClick={handleReopen}
                className="no-print fixed bottom-4 right-3 z-40 flex items-center gap-2 rounded-full border border-forest-800 bg-forest-900 px-3 py-2 text-cream-100 shadow-[0_10px_30px_-12px_rgba(16,61,50,0.65)] transition-colors hover:bg-forest-700 cursor-pointer lg:bottom-7 lg:right-7"
                aria-label={t.ghuraiRestore}
            >
                <img src="/brand/ghurai-mascot.svg" alt="" width="24" height="24" loading="lazy" decoding="async" className="h-6 w-6 rounded-full bg-cream-50 p-0.5" />
                <span className="text-[0.78rem] font-semibold">{t.ghuraiName}</span>
            </button>
        );
    }

    return (
        <>
            {/* Edge tab: logo, name, then the close cross. */}
            <div className="no-print fixed bottom-[4.75rem] right-3 z-40 lg:bottom-7 lg:right-7">
                <div className="flex items-stretch overflow-hidden rounded-full border border-forest-800 bg-forest-900 shadow-[0_10px_30px_-12px_rgba(16,61,50,0.65)]">
                    <button
                        ref={triggerRef}
                        type="button"
                        onClick={() => setOpen(value => !value)}
                        aria-expanded={open}
                        aria-haspopup="dialog"
                        aria-label={t.ghuraiOpen}
                        className="group flex items-center gap-2.5 py-2 pl-2.5 pr-3 text-cream-100 transition-colors hover:bg-forest-700 cursor-pointer"
                    >
                        <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-50 transition-transform duration-500 group-hover:rotate-12">
                            <img src="/brand/ghurai-mascot.svg" alt="" width="32" height="32" loading="lazy" decoding="async" className="h-8 w-8" />
                        </span>
                        <span className="text-[0.8rem] font-semibold leading-tight">{t.ghuraiName}</span>
                        <span aria-hidden="true" className="ml-0.5 flex h-2 w-2 rounded-full bg-gold-300" />
                    </button>
                    <button
                        type="button"
                        onClick={handleDismiss}
                        aria-label={t.ghuraiClose}
                        className="flex items-center border-l border-forest-800/70 px-3 text-cream-200/70 transition-colors hover:bg-forest-700 hover:text-gold-300 cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Chat panel */}
            {open && (
                <div
                    className="no-print fixed inset-0 z-[55] flex items-end justify-end bg-forest-950/40 p-4 backdrop-blur-[2px] sm:items-center sm:p-6"
                    onClick={() => setOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={t.ghuraiTitle}
                        onClick={event => event.stopPropagation()}
                        className="flex h-[min(80vh,38rem)] w-full max-w-md flex-col overflow-hidden border border-forest-800 bg-cream-50 shadow-[0_24px_70px_-20px_rgba(10,42,34,0.6)]"
                    >
                        {/* Header */}
                        <div className="flex items-center gap-3 border-b border-charcoal-800/10 bg-forest-900 p-4">
                            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center">
                                <img src="/brand/ghurai-mascot.svg" alt="" width="40" height="40" loading="lazy" decoding="async" className="h-10 w-10" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="eyebrow text-gold-300">{t.ghuraiLabel}</p>
                                <h2 className="mt-0.5 truncate text-[1.05rem] font-semibold text-cream-100">{t.ghuraiName}</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setOpen(false); triggerRef.current?.focus(); }}
                                aria-label={t.ghuraiClose}
                                className="p-1 text-cream-200/60 transition-colors hover:text-gold-300 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Messages */}
                        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
                            {messages.length === 0 && (
                                <div className="space-y-3">
                                    <div className="flex gap-3">
                                        <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center">
                                            <img src="/brand/ghurai-mascot.svg" alt="" width="32" height="32" loading="lazy" decoding="async" className="h-8 w-8" />
                                        </span>
                                        <div className="rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-[0.9rem] leading-relaxed text-charcoal-600 shadow-sm">
                                            {t.ghuraiGreeting}
                                        </div>
                                    </div>
                                    <div className="pt-1">
                                        <p className="mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-charcoal-400">
                                            {t.ghuraiSuggestions}
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {(SUGGESTIONS[isBn ? 'bn' : 'en']).map(prompt => (
                                                <button
                                                    key={prompt}
                                                    type="button"
                                                    onClick={() => send(prompt)}
                                                    className="rounded-full border border-forest-100 bg-white px-3 py-1.5 text-left text-[0.78rem] text-forest-800 transition-colors hover:border-forest-600 hover:bg-forest-50 cursor-pointer"
                                                >
                                                    {prompt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {messages.map((message, index) => (
                                <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex gap-3'}>
                                    {message.role === 'assistant' && (
                                        <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center">
                                            <img src="/brand/ghurai-mascot.svg" alt="" width="32" height="32" loading="lazy" decoding="async" className="h-8 w-8" />
                                        </span>
                                    )}
                                    <div
                                        className={message.role === 'user'
                                            ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-forest-900 px-4 py-2.5 text-[0.9rem] leading-relaxed text-cream-100'
                                            : 'max-w-[88%] rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-[0.9rem] leading-relaxed text-charcoal-600 shadow-sm'}
                                    >
                                        {message.role === 'user' ? message.text : <RichText text={message.text} />}
                                        {message.source === 'calculator' && (
                                            <p className="mt-2 border-t border-charcoal-800/10 pt-2 text-[0.68rem] uppercase tracking-[0.12em] text-charcoal-400">
                                                {t.ghuraiCalculated}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {loading && (
                                <div className="flex gap-3">
                                    <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center">
                                        <img src="/brand/ghurai-mascot.svg" alt="" width="32" height="32" loading="lazy" decoding="async" className="h-8 w-8" />
                                    </span>
                                    <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-[0.85rem] text-charcoal-500 shadow-sm">
                                        <Loader2 className="h-4 w-4 animate-spin text-forest-600" aria-hidden="true" />
                                        {t.ghuraiThinking}
                                    </div>
                                </div>
                            )}

                            {error && (
                                <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.85rem] leading-relaxed text-red-800">
                                    {error}
                                </div>
                            )}
                        </div>

                        {/* Composer */}
                        <div className="border-t border-charcoal-800/10 bg-white p-3">
                            {messages.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => { setMessages([]); setError(null); }}
                                    className="mb-2 inline-flex items-center gap-1.5 text-[0.72rem] font-medium text-charcoal-400 transition-colors hover:text-forest-700 cursor-pointer"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                    {t.ghuraiClear}
                                </button>
                            )}
                            <form
                                onSubmit={event => { event.preventDefault(); send(input); }}
                                className="flex items-end gap-2"
                            >
                                <textarea
                                    ref={inputRef}
                                    rows={1}
                                    value={input}
                                    maxLength={MAX_CHARS}
                                    onChange={event => setInput(event.target.value)}
                                    onKeyDown={event => {
                                        // Enter sends; Shift+Enter inserts a newline.
                                        if (event.key === 'Enter' && !event.shiftKey) {
                                            event.preventDefault();
                                            send(input);
                                        }
                                    }}
                                    placeholder={t.ghuraiPlaceholder}
                                    aria-label={t.ghuraiPlaceholder}
                                    className="max-h-32 min-h-[2.75rem] flex-1 resize-none rounded-2xl border border-charcoal-800/15 bg-cream-50 px-3.5 py-2.5 text-[0.9rem] leading-relaxed text-charcoal-800 outline-none transition-colors placeholder:text-charcoal-400 focus:border-forest-600"
                                />
                                <button
                                    type="submit"
                                    disabled={loading || !input.trim()}
                                    aria-label={t.ghuraiSend}
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest-900 text-cream-100 transition-colors hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {loading
                                        ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                        : <Send className="h-4 w-4" aria-hidden="true" />}
                                </button>
                            </form>
                            <p className="mt-2 flex items-center gap-1.5 text-[0.68rem] text-charcoal-400">
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                {t.ghuraiDisclaimer}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
