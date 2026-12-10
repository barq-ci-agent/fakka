/**
 * Pure helpers for the Lootably endpoint. No Deno/Node APIs, so the same code
 * runs in the edge function and in the offline test.
 */

export async function sha256hex(text) {
  const enc = new TextEncoder();
  const buf = await globalThis.crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

/**
 * Lootably signs sha256(userID + ip + revenue + currencyReward + secret).
 * The exact strings they send are used, not re-formatted numbers.
 */
export async function verifyHash(secret, p, hash) {
  if (!secret || typeof hash !== 'string' || hash.length === 0) return false;
  const expect = await sha256hex(
    String(p.userID ?? '') + String(p.ip ?? '') + String(p.revenue ?? '') + String(p.currencyReward ?? '') + secret,
  );
  return safeEqual(expect, hash.toLowerCase());
}

/** Postback status: "1" = completed conversion, "0" = chargeback. */
export function chargebackFlag(status) {
  return String(status ?? '1') === '0' ? 1 : 0;
}

/** Keep only the fields the offers cache stores. */
export function sanitizeOffers(rows) {
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows) {
    if (!r || !r.offerID) continue;
    out.push({
      offerID: String(r.offerID),
      name: String(r.name ?? ''),
      description: String(r.description ?? ''),
      image: String(r.image ?? ''),
      link: String(r.link ?? ''),
      currencyReward: String(r.currencyReward ?? ''),
      type: String(r.type ?? 'singlestep'),
      minutesUntilExpiration: Number(r.minutesUntilExpiration ?? 0) || 0,
      paymentModel: String(r.paymentModel ?? ''),
    });
  }
  return out;
}
