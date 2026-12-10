# Lootably endpoint (Roundora)

Supabase Edge Function. Nothing in the app holds a network key; every secret is an
environment setting on this function.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/functions/v1/lootably/postback` | Lootably conversion postback. Answers the body `1`. |
| POST | `/functions/v1/lootably/webhook` | Conversion lifecycle: `approved` releases the held points, `rejected` reverses them, `pending` does nothing. Header `x-lootably-webhook-secret`. |
| POST | `/functions/v1/lootably/refresh` | Pulls the offer catalog into `fk_offers_cache`, which the app reads through `fk_offers_list`. Header `x-roundora-refresh`. |
| GET | `/functions/v1/lootably/health` | Which settings are present, as booleans only. |

## Environment settings

- `LOOTABLY_POSTBACK_SECRET` - the postback secret from the Lootably dashboard. Used to check `sha256(userID + ip + revenue + currencyReward + secret)`.
- `LOOTABLY_WEBHOOK_SECRET` - the webhook secret, also used as the refresh key.
- `LOOTABLY_API_KEY`, `LOOTABLY_PLACEMENT_ID` - needed only by `refresh`.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` - provided by the platform.

## Database side (already applied)

- `fk_offer_credit_pts(p_network, p_tracking, p_points, p_txid, p_offer, p_chargeback, p_payout)` - service role only. Writes the lead and a **pending** hold. No points move yet.
- `fk_offer_settle(p_network, p_txid, p_state)` - service role only. `approved` releases the hold into the balance and the ledger, `rejected` cancels or reverses it.
- `fk_offer_release_due()` - hourly pg_cron job; releases holds older than `offers.hold_days` (30).
- `fk_offers_put` / `fk_offers_list` - catalog cache write (service role) and read (app token).
- `fk_settings.offers_wall = {"enabled": false, "network": "lootably"}` - the switch. The app shows the offers screen only when this is `true`, and the list stays empty until `refresh` has run.

## Turning it on

1. Deploy this function.
2. Set the four `LOOTABLY_*` settings, then open `/lootably/health` and check every flag is `true`.
3. In the Lootably dashboard set the postback URL to the `/postback` address and the webhook to the `/webhook` address.
4. `POST /lootably/refresh` once, and again on a schedule (30 minutes is plenty).
5. `update fk_settings set val = val || '{"enabled": true}' where key = 'offers_wall';`

Points stay on hold for `offers.hold_days` unless the webhook approves them earlier, and a chargeback reverses them.

## Test

`node core.test.mjs` covers the signature check, status mapping and catalog sanitising.
