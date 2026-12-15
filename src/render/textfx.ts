/**
 * The corruption filter (docs/00 §5.5, docs/09 §5).
 *
 * Length-preserving by construction: one source glyph becomes exactly one noise glyph,
 * so line breaks, spacing and every layout that was built before the EYE was taken
 * still hold. That is the point — the player keeps recognising the shape of sentences
 * they can no longer read.
 */

const NOISE = ['▓', '▒', '░'];

export function corrupt(text: string, seed = 1): string {
  let out = '';
  let h = seed >>> 0 || 1;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ' || ch === '\n') {
      out += ch;
      continue;
    }
    h = (Math.imul(h ^ ch.charCodeAt(0), 16777619) + i * 2654435761) >>> 0;
    out += NOISE[h % NOISE.length];
  }
  return out;
}

/** Route every player-facing string through the filter when reading is revoked. */
export function readable(text: string, canRead: boolean, seed = 7): string {
  return canRead ? text : corrupt(text, seed);
}

/** Static for the gate inscription: the text exists but will not resolve. */
export function staticText(length: number, seed = 3): string {
  return corrupt('X'.repeat(length), seed);
}
