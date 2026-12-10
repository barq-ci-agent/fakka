import { verifyHash, safeEqual, chargebackFlag, sanitizeOffers, sha256hex } from './core.js';
let pass = 0, fail = 0;
const check = (ok, msg) => { ok ? pass++ : (fail++, console.log('FAIL: ' + msg)); };

const SECRET = 'postback-secret';
const p = { userID: 'ab12cd34', ip: '41.33.10.5', revenue: '0.5000', currencyReward: '1250.00' };

// the documented signature: sha256(userID + ip + revenue + currencyReward + secret)
const good = await sha256hex(p.userID + p.ip + p.revenue + p.currencyReward + SECRET);
check(good.length === 64, 'hash is 64 hex chars');
check(await verifyHash(SECRET, p, good), 'valid hash accepted');
check(await verifyHash(SECRET, p, good.toUpperCase()), 'uppercase hash accepted');
check(!(await verifyHash(SECRET, p, 'deadbeef')), 'wrong hash rejected');
check(!(await verifyHash(SECRET, { ...p, revenue: '0.5001' }, good)), 'tampered revenue rejected');
check(!(await verifyHash(SECRET, { ...p, ip: '1.2.3.4' }, good)), 'tampered ip rejected');
check(!(await verifyHash('other-secret', p, good)), 'wrong secret rejected');
check(!(await verifyHash('', p, good)), 'missing secret rejected');
check(!(await verifyHash(SECRET, p, '')), 'missing hash rejected');

check(safeEqual('abc', 'abc') && !safeEqual('abc', 'abd') && !safeEqual('abc', 'ab'), 'safeEqual');

check(chargebackFlag('1') === 0 && chargebackFlag(undefined) === 0, 'status 1 = conversion');
check(chargebackFlag('0') === 1, 'status 0 = chargeback');

const rows = sanitizeOffers([
  { offerID: 'o1', name: 'A', currencyReward: '500', link: 'https://x/?u={userID}', type: 'singlestep', junk: 1 },
  { name: 'no id' },
  null,
]);
check(rows.length === 1, 'rows without offerID dropped');
check(rows[0].offerID === 'o1' && rows[0].currencyReward === '500', 'fields kept');
check(!('junk' in rows[0]), 'unknown fields stripped');
check(sanitizeOffers(null).length === 0, 'null payload safe');

console.log(fail === 0 ? `ALL CORE TESTS PASSED (${pass} checks)` : `${fail} FAILED, ${pass} passed`);
process.exit(fail === 0 ? 0 : 1);
