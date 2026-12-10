/**
 * Roundora x Lootably endpoint (Supabase Edge Function).
 *
 *   GET  /lootably/postback   Lootably conversion postback -> must answer the body "1"
 *   POST /lootably/webhook    conversion lifecycle (approved / pending / rejected)
 *   POST /lootably/refresh    pull the offer catalog into the cache the app reads
 *   GET  /lootably/health     which environment settings are present (booleans only)
 *
 * Every secret lives in this function's environment. Nothing here, and nothing
 * in the app, contains a network key. Points are credited by the database
 * functions fk_offer_credit_pts / fk_offer_settle, which only the service role
 * may call, and they keep the points on hold until the conversion is confirmed.
 */
import { verifyHash, safeEqual, chargebackFlag, sanitizeOffers } from './core.js';

const NETWORK = 'lootably';

function env(name: string): string {
  return Deno.env.get(name) ?? '';
}

function rpcUrl(name: string): string {
  return `${env('SUPABASE_URL')}/rest/v1/rpc/${name}`;
}

async function rpc(name: string, body: Record<string, unknown>): Promise<any> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const res = await fetch(rpcUrl(name), {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

const plain = (body: string, status = 200) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*\/lootably\/?/, '').replace(/\/$/, '');

  if (path === 'health') {
    return json({
      postback: Boolean(env('LOOTABLY_POSTBACK_SECRET')),
      webhook: Boolean(env('LOOTABLY_WEBHOOK_SECRET')),
      api: Boolean(env('LOOTABLY_API_KEY')) && Boolean(env('LOOTABLY_PLACEMENT_ID')),
      db: Boolean(env('SUPABASE_URL')) && Boolean(env('SUPABASE_SERVICE_ROLE_KEY')),
    });
  }

  /* ---------------- postback ---------------- */
  if (req.method === 'GET' && (path === '' || path === 'postback')) {
    const p = url.searchParams;
    const userID = p.get('userID') ?? '';
    const txid = p.get('transactionID') ?? '';
    const hash = p.get('hash') ?? '';
    if (!userID || !txid || !hash) return plain('missing params', 400);

    const secret = env('LOOTABLY_POSTBACK_SECRET');
    if (!secret) return plain('not configured', 500);

    const ok = await verifyHash(
      secret,
      { userID, ip: p.get('ip') ?? '', revenue: p.get('revenue') ?? '', currencyReward: p.get('currencyReward') ?? '' },
      hash,
    );
    if (!ok) return plain('bad hash', 403);

    try {
      const out = await rpc('fk_offer_credit_pts', {
        p_network: NETWORK,
        p_tracking: userID,
        p_points: Number(p.get('currencyReward') ?? 0) || 0,
        p_txid: txid,
        p_offer: p.get('offerName') || p.get('offerID') || '',
        p_chargeback: chargebackFlag(p.get('status')),
        p_payout: Number(p.get('revenue') ?? 0) || 0,
      });
      // A duplicate, a zero-value or capped conversion will never succeed on a
      // retry, so acknowledge it; a database error is retried by Lootably.
      const reason = out && typeof out === 'object' ? String(out.reason ?? '') : '';
      if (out && out.ok === false && ['dup', 'zero', 'cap'].includes(reason)) return plain('1', 200);
      return plain('1', 200);
    } catch (e) {
      return plain('credit failed', 500);
    }
  }

  /* ---------------- conversion webhook ---------------- */
  if (req.method === 'POST' && path === 'webhook') {
    const secret = env('LOOTABLY_WEBHOOK_SECRET');
    const got = req.headers.get('x-lootably-webhook-secret') ?? '';
    if (!secret || !safeEqual(secret, got)) return plain('forbidden', 403);

    let body: any = null;
    try {
      body = await req.json();
    } catch {
      return plain('bad json', 400);
    }
    const event = String(body?.event ?? '');
    const txid = String(body?.data?.transactionID ?? body?.data?.transactionId ?? '');
    if (!txid) return plain('missing transaction', 400);
    const state = event === 'approved' ? 'approved' : event === 'rejected' ? 'rejected' : 'pending';

    try {
      await rpc('fk_offer_settle', { p_network: NETWORK, p_txid: txid, p_state: state });
      return plain('ok', 200);
    } catch (e) {
      return plain('settle failed', 500);
    }
  }

  /* ---------------- offer catalog refresh ---------------- */
  if (req.method === 'POST' && path === 'refresh') {
    const secret = env('LOOTABLY_WEBHOOK_SECRET');
    const got = req.headers.get('x-roundora-refresh') ?? '';
    if (!secret || !safeEqual(secret, got)) return plain('forbidden', 403);

    const apiKey = env('LOOTABLY_API_KEY');
    const placement = env('LOOTABLY_PLACEMENT_ID');
    if (!apiKey || !placement) return plain('offers api not configured', 500);

    const res = await fetch('https://api.lootably.com/api/v2/offers/get', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        placementID: placement,
        apiKey,
        userData: { userID: 'roundora-catalog', userAgentHeader: 'Roundora/2.15 (Android)', ipAddress: '' },
        countries: ['EG'],
        devices: ['android'],
      }),
    });
    if (!res.ok) return plain('offers api failed', 502);
    const payload = await res.json().catch(() => null);
    const rows = sanitizeOffers(payload?.data?.offers);
    if (rows.length === 0) return json({ ok: true, offers: 0, note: 'no offers returned' });
    try {
      const out = await rpc('fk_offers_put', { p_network: NETWORK, p_rows: rows });
      return json({ ok: true, offers: rows.length, stored: out });
    } catch (e) {
      return plain('cache write failed', 500);
    }
  }

  return plain('not found', 404);
});
