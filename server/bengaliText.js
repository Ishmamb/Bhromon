// Shared Bengali text normalisation.
//
// Bengali has visually identical letters that are NOT canonically equivalent,
// so neither NFC nor NFKC makes them equal:
//   "ঢ" (U+09A2, used by the catalogue) vs "ড়" (U+09DC, commonly typed)
//   "ড়" (U+09A1 + U+09BC) vs "ঢ" + "ড়"
// Mapping every such letter onto one canonical codepoint, and dropping the
// nukta, lets a district match regardless of which form was typed.

const cp = (...codes) => String.fromCodePoint(...codes);
const NUKTA = 0x09bc;

const BENGALI_EQUIVALENTS = new Map([
    [cp(0x09a1), cp(0x09a2)],  // ড় -> ঢ
    [cp(0x09dc), cp(0x09a2)],  // ড় -> ঢ
    [cp(0x09df), cp(0x09af)],  // য় -> য়
]);

export function normalizeBengali(value) {
    let out = '';
    for (const ch of String(value ?? '').normalize('NFC')) {
        if (ch.codePointAt(0) === NUKTA) continue;
        out += BENGALI_EQUIVALENTS.get(ch) ?? ch;
    }
    return out;
}
