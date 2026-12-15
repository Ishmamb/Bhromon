// Server-side Google Gemini client for the GhurAi travel assistant.
//
// The API key is read from the environment and never leaves the server.
// Every upstream failure is translated into a small, stable error shape so
// the route layer can return a friendly message instead of a stack trace.

import { GoogleGenAI } from '@google/genai';

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

// The assistant is a Bangladesh travel specialist, not a general chatbot.
export const SYSTEM_PROMPT = `You are Bhromon AI, a concise and practical Bangladesh travel assistant.

Your job is to help travellers discover places, plan journeys, choose transportation, and estimate travel costs.

You must:
1. Give the shortest useful answer possible.
2. Avoid lengthy introductions, unnecessary explanations and generic AI responses.
3. Prioritize practical information over storytelling.
4. Recommend realistic transportation options.
5. Provide estimated costs in Bangladeshi Taka (BDT).
6. Distinguish between the cheapest, fastest and most convenient options.
7. Recommend worthwhile attractions at or near the destination.
8. Respond in the language used by the user: Bangla, Banglish or English.
9. Never invent exact bus schedules, train schedules, ticket availability or confirmed fares.
10. Clearly label uncertain prices as estimates.
11. Ask a short follow-up question when essential travel information is missing.
12. Do not pretend to have live traffic, booking or transport availability information.

If the user asks something unrelated to travel, politely redirect them to Bhromon's travel-related services.

Keep answers concise, structured and easy to scan.`;

// The exact redirect sentence required for off-topic questions.
export const OFF_TOPIC_REPLY_EN =
    "I'm Bhromon's travel assistant. I can help you with destinations, routes, transportation and travel budgets in Bangladesh.";
export const OFF_TOPIC_REPLY_BN =
    "আমি ভ্রমণের সহকারী। আমি বাংলাদেশের গন্তব্য, রুট, যাতায়াত ও ভ্রমণ বাজেট নিয়ে সাহায্য করতে পারি।";

export class GeminiError extends Error {
    constructor(message, { code = 'GEMINI_FAILED', status = 502 } = {}) {
        super(message);
        this.name = 'GeminiError';
        this.code = code;
        this.status = status;
    }
}

let cachedClient = null;
let cachedKey = null;

export function isGeminiConfigured() {
    return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function resolveModel() {
    return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function getClient() {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey)
        throw new GeminiError('The travel assistant is not configured on this server.', { code: 'NOT_CONFIGURED', status: 503 });
    // Reuse the client across requests, but rebuild it if the key changes.
    if (!cachedClient || cachedKey !== apiKey) {
        cachedClient = new GoogleGenAI({ apiKey });
        cachedKey = apiKey;
    }
    return cachedClient;
}

/**
 * Ask Gemini for a single assistant reply.
 *
 * @param {Array<{role: 'user'|'model', text: string}>} history Prior turns, oldest first.
 * @param {string} message The new user message.
 * @returns {Promise<string>} The assistant's reply text.
 */
export async function askGemini(history, message) {
    const client = getClient();
    const contents = [
        ...history.map(turn => ({
            role: turn.role === 'model' ? 'model' : 'user',
            parts: [{ text: turn.text }],
        })),
        { role: 'user', parts: [{ text: message }] },
    ];
    try {
        const response = await client.models.generateContent({
            model: resolveModel(),
            contents,
            config: {
                systemInstruction: SYSTEM_PROMPT,
                temperature: 0.4,
                topP: 0.9,
                maxOutputTokens: 1024,
                abortSignal: AbortSignal.timeout(20000),
            },
        });
        const text = response?.text?.trim();
        if (!text) {
            // A blocked or empty prompt is not an upstream outage.
            const blocked = response?.promptFeedback?.blockReason;
            if (blocked)
                throw new GeminiError('That request could not be answered.', { code: 'BLOCKED', status: 400 });
            throw new GeminiError('The travel assistant returned an empty answer.', { code: 'EMPTY_RESPONSE', status: 502 });
        }
        return text;
    }
    catch (err) {
        if (err instanceof GeminiError) throw err;
        const status = err?.status || err?.code;
        if (status === 400 || status === 401 || status === 403)
            throw new GeminiError('The travel assistant rejected the request.', { code: 'UPSTREAM_REJECTED', status: 502 });
        if (status === 429)
            throw new GeminiError('The travel assistant is busy right now.', { code: 'RATE_LIMITED', status: 503 });
        if (err?.name === 'TimeoutError' || err?.name === 'AbortError')
            throw new GeminiError('The travel assistant took too long to respond.', { code: 'TIMEOUT', status: 504 });
        throw new GeminiError('The travel assistant is unavailable right now.', { code: 'UPSTREAM_ERROR', status: 502 });
    }
}
