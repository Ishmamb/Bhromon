import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * GhurAi (ঘুরAI) — Bhromon's travel assistant entry point.
 *
 * The assistant is not live yet. This component is a deliberate, honest
 * product surface: it opens a panel that explains what GhurAi will do and
 * lets a visitor register interest, rather than pretending an AI
 * conversation is happening.
 */
export const GhurAiAssistant = ({ lang, t }) => {
    const [open, setOpen] = useState(false);
    const [registered, setRegistered] = useState(false);
    const panelRef = useRef(null);
    const triggerRef = useRef(null);
    const isBn = lang === 'bn';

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

    // Move focus into the panel when it opens.
    useEffect(() => {
        if (open) panelRef.current?.focus();
    }, [open]);

    return (
        <>
            {/* Trigger */}
            <div className="no-print fixed bottom-[4.75rem] right-3 z-40 lg:bottom-7 lg:right-7">
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={() => setOpen((value) => !value)}
                    aria-expanded={open}
                    aria-haspopup="dialog"
                    aria-label={t.ghuraiOpen}
                    className="group flex items-center gap-3 border border-forest-800 bg-forest-900 p-2.5 text-cream-100 shadow-[0_10px_30px_-12px_rgba(16,61,50,0.65)] transition-all duration-300 hover:bg-forest-700 cursor-pointer sm:p-3 sm:pl-4"
                >
                    <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center transition-transform duration-500 group-hover:rotate-12"
                    >
                        <img
                            src="/brand/ghurai-mascot.svg"
                            alt=""
                            width="32"
                            height="32"
                            loading="lazy"
                            decoding="async"
                            className="h-8 w-8"
                        />
                    </span>
                    {/* The label is hidden on the narrowest screens so the entry
                        point stays out of the way of page content. */}
                    <span className="hidden text-left leading-tight sm:block">
                        <span className="block text-[0.8rem] font-semibold">{t.ghuraiLabel}</span>
                        <span className="block text-[0.62rem] uppercase tracking-[0.16em] text-gold-300">
                            {t.ghuraiComingSoon}
                        </span>
                    </span>
                </button>
            </div>

            {/* Panel */}
            {open && (
                <div
                    className="no-print fixed inset-0 z-[55] flex items-end justify-end bg-forest-950/40 p-4 backdrop-blur-[2px] sm:items-center sm:p-6"
                    onClick={() => setOpen(false)}
                >
                    <div
                        ref={panelRef}
                        tabIndex={-1}
                        role="dialog"
                        aria-modal="true"
                        aria-label={t.ghuraiTitle}
                        onClick={(event) => event.stopPropagation()}
                        className="w-full max-w-md border border-forest-800 bg-cream-50 shadow-[0_24px_70px_-20px_rgba(10,42,34,0.6)] outline-none"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-charcoal-800/10 bg-forest-900 p-6">
                            <div className="flex items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="flex h-10 w-10 items-center justify-center"
                                >
                                    <img
                                        src="/brand/ghurai-mascot.svg"
                                        alt=""
                                        width="40"
                                        height="40"
                                        loading="lazy"
                                        decoding="async"
                                        className="h-10 w-10"
                                    />
                                </span>
                                <div>
                                    <p className="eyebrow text-gold-300">{t.ghuraiComingSoon}</p>
                                    <h2 className="mt-1 flex items-center gap-3">
                                        <img
                                            src="/brand/ghurai-lockup.svg"
                                            alt={`${t.ghuraiNameBn} / ${t.ghuraiName}`}
                                            width="160"
                                            height="48"
                                            loading="lazy"
                                            decoding="async"
                                            className="h-12 w-auto"
                                        />
                                    </h2>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label={t.ghuraiClose}
                                className="p-1 text-cream-200/60 transition-colors hover:text-gold-300 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-6">
                            <p className="text-[0.925rem] leading-[1.85] text-charcoal-600">
                                {t.ghuraiBody}
                            </p>

                            <div className="mt-6 border-t border-charcoal-800/10 pt-5">
                                {registered ? (
                                    <p className="flex items-center gap-2.5 text-sm font-medium text-forest-700">
                                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-forest-600" />
                                        {t.ghuraiNotified}
                                    </p>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setRegistered(true)}
                                        className="btn-editorial btn-editorial--forest w-full justify-center"
                                    >
                                        {t.ghuraiNotify}
                                    </button>
                                )}
                                <p className="mt-3 text-[0.72rem] leading-relaxed text-charcoal-400">
                                    {isBn
                                        ? 'ঘুরAI এখনো চালু নয় — এটি একটি পরিকল্পনা, কোনো চ্যাটবট নয়।'
                                        : 'GhurAi is not live yet — this is a preview, not a working chatbot.'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
