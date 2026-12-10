/* لعب وهزار — Gawlatek app */
(function () {
'use strict';

var CFG = {
  url: 'https://hcxgznflhxjjrasdpkbq.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhjeGd6bmZsaHhqanJhc2Rwa2JxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MDgzMzMsImV4cCI6MjExMDk4NDMzM30.4VD48Qyc55RVJIbqTTjAfaes0UtWFGVjZx6EhF430wo'
};

var ERRS = {
  auth: 'الجلسة خلصت، سجّل دخول تاني',
  banned: 'الحساب موقوف',
  bad_login: 'الاسم أو كلمة السر غلط',
  username_taken: 'الاسم ده محجوز، جرّب تاني',
  bad_username: 'الاسم من ٣ لـ٢٠ حرف إنجليزي أو رقم',
  bad_password: 'كلمة السر ٦ حروف على الأقل',
  task_cap: 'خلصت المهمة دي النهاردة',
  too_early: 'لسه بدري، كمّل المهمة الأول',
  too_late: 'المهمة اتأخرت، ابدأها من جديد',
  already: 'خدت مكافأة المهمة دي خلاص',
  no_task: 'المهمة مش متاحة',
  no_run: 'ابدأ المهمة من الأول',
  spin_cap: 'العجلة بتلف ٣ مرات في اليوم',
  bad_game: 'اللعبة مش موجودة',
  no_session: 'ابدأ اللعبة من الأول',
  below_min: 'أقل مبلغ للسحب ١٠ جنيه',
  insufficient: 'النقاط مش كفاية',
  pending_exists: 'عندك طلب سحب لسه بيتحول',
  account_too_new: 'الحساب جديد، جرّب بعد ٢٤ ساعة',
  no_earn_yet: 'لازم تخلّص مهمة واحدة الأول',
  bad_phone: 'رقم فودافون كاش غلط',
  bad_method: 'طريقة السحب مش متاحة',
  not_pending: 'الطلب مش معلّق',
  daily_done: 'خدت بونص النهاردة، ارجع بكرة',
  offline: 'مفيش نت، جرّب تاني',
  no_user: 'مفيش حساب بالاسم ده',
  bad_status: 'حالة غلط',
  no_room: 'مفيش جولة بالكود ده',
  room_full: 'الجولة دي كاملة',
  room_done: 'الجولة دي خلصت',
  not_playing: 'الجولة لسه ما بدأتش',
  not_your_turn: 'دور صاحبك',
  cell_taken: 'المربع ده مش فاضي',
  same_player: 'ده اسمك انت',
  too_many_rooms: 'عندك ٣ جولات مفتوحة، اقفل واحدة الأول',
  try_again: 'جرّب تاني'
};

var S = {
  token: localStorage.getItem('fk_tok') || null,
  me: null,
  ref: null,
  route: 'home',
  installEvt: null,
  busy: false
};

function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function nf(n) { return Number(n || 0).toLocaleString('en-US'); }
function api(fn, args) {
  return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {})
  }).then(function (r) {
    return r.text().then(function (t) {
      var j = null;
      try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
      if (!r.ok) {
        var m = (j && j.message) || 'error';
        var e2 = new Error(m); e2.code = m; throw e2;
      }
      return j;
    });
  }, function () { var e = new Error('offline'); e.code = 'offline'; throw e; });
}
function err(e) { return ERRS[e && e.code] || 'حصلت مشكلة، جرّب تاني'; }

var toastT;
function toast(t) {
  var box = $('toast');
  box.innerHTML = '<div>' + esc(t) + '</div>';
  var el = box.firstChild;
  requestAnimationFrame(function () { el.classList.add('on'); });
  clearTimeout(toastT);
  toastT = setTimeout(function () { el.classList.remove('on'); }, 2400);
}

function sheet(html) {
  $('sheet').innerHTML = '<div class="grab"></div>' + html;
  $('sheetWrap').classList.add('on');
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  $('sheetWrap').classList.remove('on');
  $('sheet').innerHTML = '';
  document.body.style.overflow = '';
}
$('sheetWrap').addEventListener('click', function (e) {
  if (e.target === $('sheetWrap')) closeSheet();
});

/* ---------- money helpers ---------- */
function money() { return (S.me && S.me.cfg && S.me.cfg.money) || { points_per_egp: 1000, min_points: 10000, min_egp: 10 }; }
function egp(points) { return Math.round((Number(points || 0) / Number(money().points_per_egp)) * 100) / 100; }
function moneyStr(points) { return nf(egp(points)) + ' جنيه'; }

/* ---------- router ---------- */
function go(r) {
  S.route = r;
  location.hash = '#/' + r;
}
function route() {
  var h = (location.hash || '').replace(/^#\/?/, '');
  if (h.indexOf('join/') === 0) { S.ref = h.slice(5); S.route = 'auth'; }
  else if (h) { S.route = h; }
  if (!S.token && S.route !== 'auth') S.route = 'auth';
  render();
}
window.addEventListener('hashchange', route);

function render() {
  var tabs = $('tabbar');
  tabs.style.display = S.token ? 'flex' : 'none';
  Array.prototype.forEach.call(tabs.children, function (b) {
    b.classList.toggle('on', b.dataset.r === S.route);
  });
  $('topAct').innerHTML = S.token
    ? '<button class="icon-btn" id="topRefresh" title="تحديث"><svg><use href="#i-bolt"/></svg></button>'
    : '';
  if ($('topRefresh')) $('topRefresh').onclick = function () { loadMe(true); };

  if ((S.offline && !S.me) || (!S.token && navigator.onLine === false)) return renderOffline();
  if (S.route === 'auth' || !S.token) return renderAuth();
  if (!S.me) { $('view').innerHTML = '<div class="empty">لحظة…</div>'; return; }
  if (S.route === 'home') return renderHome();
  if (S.route === 'tasks') return renderTasks();
  if (S.route === 'games') return renderGames();
  if (S.route === 'wallet') return renderWallet();
  if (S.route === 'me') return renderMe();
  return renderHome();
}

/* ---------- auth ---------- */
var authMode = 'login';
function renderAuth() {
  var reg = authMode === 'reg';
  var refTxt = S.ref ? '<div class="hint" style="color:var(--lime)">داخل بكود دعوة: ' + esc(S.ref) + '</div>' : '';
  $('view').innerHTML =
    '<div class="card" style="margin-top:18px">' +
      '<div style="font-size:22px;font-weight:700;letter-spacing:-.4px;margin-bottom:4px">' + (reg ? 'افتح حساب لعب وهزار' : 'أهلاً بيك في لعب وهزار') + '</div>' +
      '<div class="muted" style="margin-bottom:16px">' + (reg ? 'اسم وكلمة سر وبس. من غير إيميل ولا بيانات.' : 'سجّل دخولك وكمّل جمع النقاط.') + '</div>' +
      '<div class="field"><label>اسم المستخدم</label><input id="aUser" autocomplete="username" placeholder="مثال: ahmed_95" inputmode="latin"></div>' +
      '<div class="field"><label>كلمة السر</label><input id="aPass" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" placeholder="٦ حروف على الأقل"></div>' +
      refTxt +
      '<button class="btn primary wide" id="aGo" style="margin-top:8px">' + (reg ? 'إنشاء الحساب' : 'دخول') + '</button>' +
      '<button class="btn ghost wide" id="aSwap" style="margin-top:10px">' + (reg ? 'عندي حساب — دخول' : 'معنديش حساب — اعمل واحد') + '</button>' +
      '<div class="hint" style="margin-top:14px">بالتسجيل انت موافق إن النقاط بتتحوّل كاش من أرباح المهام، وإن التذاكر (فيديوهات وألعاب) للاستخدام جوه التطبيق بس.</div>' +
    '</div>' +
    '<div class="card tight" style="margin-top:14px">' +
      '<div style="display:flex;gap:12px;align-items:flex-start"><div class="tile offer" style="width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:rgba(201,242,76,.12);color:var(--lime)"><svg style="width:19px;height:19px"><use href="#i-bolt"/></svg></div>' +
      '<div><div style="font-weight:600;font-size:14px">إزاي لعب وهزار بيشتغل؟</div><div class="muted" style="margin-top:3px">مهام → نقاط → سحب على فودافون كاش. الفيديوهات والألعاب بتدّي تذاكر تستخدمها جوه التطبيق.</div></div></div>' +
    '</div>' +
    '<a class="card fade dlcard" href="https://barq-ci-agent.github.io/fakka/fakka.apk" download style="margin-top:14px">' +
      '<div class="dlic"><svg style="width:20px;height:20px"><use href="#i-bolt"/></svg></div>' +
      '<div style="flex:1"><div style="font-weight:600;font-size:14px">حمّل تطبيق لعب وهزار</div>' +
      '<div class="muted">ثبّته على الموبايل وافتحه من غير متصفح</div></div>' +
      '<span class="btn primary sm">حمّل التطبيق</span>' +
    '</a>';

  $('aSwap').onclick = function () { authMode = reg ? 'login' : 'reg'; renderAuth(); };
  $('aGo').onclick = function () {
    var u = $('aUser').value.trim(), p = $('aPass').value;
    if (!u || !p) return toast('اكتب الاسم وكلمة السر');
    var b = $('aGo'); b.disabled = true; b.textContent = 'لحظة…';
    var fn = reg ? 'fk_register' : 'fk_login';
    var args = reg ? { p_user: u, p_pass: p, p_ref: S.ref } : { p_user: u, p_pass: p };
    api(fn, args).then(function (r) {
      S.token = r.token; localStorage.setItem('fk_tok', r.token);
      return loadMe(false);
    }).then(function () {
      S.ref = null;
      go('home');
      if (reg) showIntro(0); else maybeIntro();
      toast(reg ? 'الحساب اتفعّل، يلا نبدأ' : 'أهلاً بيك تاني');
    }).catch(function (e) { toast(err(e)); })
      .then(function () { b.disabled = false; b.textContent = reg ? 'إنشاء الحساب' : 'دخول'; });
  };
}

/* ---------- data ---------- */
function loadMe(showToast) {
  if (!S.token) return Promise.resolve();
  return api('fk_me', { p_token: S.token }).then(function (r) {
    S.me = r; S.offline = false;
    render();
    if (showToast) toast('اتحدّث');
  }).catch(function (e) {
    if (e.code === 'auth' || e.code === 'banned') {
      S.token = null; localStorage.removeItem('fk_tok'); S.me = null;
      toast(err(e)); render();
      return;
    }
    try { localStorage.removeItem('fk_cache_me'); } catch (e3) {}
    S.offline = true; S.me = null; render();
    return;
    if (showToast) toast(err(e));
  });
}

/* ---------- first-run intro ---------- */
var INTRO_KEY = 'fk_intro_v1';
function maybeIntro() {
  var done = false;
  try { done = localStorage.getItem(INTRO_KEY) === '1'; } catch (e) {}
  if (!done) showIntro(0);
}
function showIntro(step) {
  var steps = [
    { em: '🎟️', t: 'تيكيت', d: 'من الفيديوهات والألعاب والعجلة بتاخد تذاكر. التذاكر بتتستخدم جوه التطبيق بس — مش فلوس.' },
    { em: '⭐', t: 'نقطة', d: 'المهام والعروض بتدّي نقاط. النقطة هي اللي بتتحول فلوس، وبتنزل رصيدك على طول.' },
    { em: '💸', t: 'فلوس', d: 'لما توصل للحد الأدنى تطلب سحب على فودافون كاش. الإدارة بتراجع الطلب وبتحوّل على رقمك.' }
  ];
  var s = steps[step];
  var dots = steps.map(function (_, i) {
    return '<i style="width:' + (i === step ? 18 : 6) + 'px;height:6px;border-radius:99px;display:inline-block;margin:0 3px;background:' + (i === step ? 'var(--lime)' : 'rgba(255,255,255,.18)') + '"></i>';
  }).join('');
  sheet(
    '<div class="sheet-h"><h3>' + (step === 0 ? 'أهلاً بيك في لعب وهزار' : 'خطوة ' + (step + 1) + ' من ٣') + '</h3>' +
      '<button class="icon-btn" onclick="__fkSkip()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="center" style="padding:12px 0 4px">' +
      '<div class="intro-em">' + s.em + '</div>' +
      '<div class="intro-t">' + s.t + '</div>' +
      '<div class="muted" style="max-width:310px;margin:10px auto 0;line-height:1.9">' + s.d + '</div>' +
    '</div>' +
    '<div class="center" style="margin:18px 0 12px">' + dots + '</div>' +
    '<button class="btn primary wide" id="iNext">' + (step === 2 ? 'يلا نبدأ' : 'اللي بعده') + '</button>' +
    '<button class="btn ghost wide" id="iSkip" style="margin-top:8px">تخطي</button>'
  );
  window.__fkSkip = introDone;
  $('iNext').onclick = function () { if (step === 2) introDone(); else showIntro(step + 1); };
  $('iSkip').onclick = introDone;
}
function introDone() {
  try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
  closeSheet();
  render();
}

/* ---------- home ---------- */
function taskState(t) {
  var runs = (S.me && S.me.today && S.me.today.runs) || {};
  var used = runs[t.id] || 0;
  return { used: used, left: Math.max(0, t.cap - used) };
}
function renderHome() {
  var u = S.me.user, t = S.me.today, cfg = S.me.cfg;
  var tasks = S.me.tasks || [];
  var offers = tasks.filter(function (x) { return x.p > 0; });
  var preview = tasks.filter(function (x) { return taskState(x).left > 0; }).slice(0, 3);
  var bonus = !u.daily_today;

  var lb = S.lb || [];
  $('view').innerHTML =
    '<div class="hero fade">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-lab">رصيدك القابل للسحب</div>' +
          '<div class="hero-num">' + nf(u.points) + '<span>نقطة</span></div>' +
          '<div class="hero-egp">≈ ' + moneyStr(u.points) + '</div>' +
        '</div>' +
        '<div class="hero-side">' +
          '<div style="width:34px;height:34px;border-radius:12px;background:rgba(107,197,255,.14);color:var(--sky);display:grid;place-items:center;margin:0 auto 4px"><svg style="width:17px;height:17px"><use href="#i-ticket"/></svg></div>' +
          '<div style="font-weight:700;font-variant-numeric:tabular-nums;font-size:15px">' + nf(u.tickets) + '</div>' +
          '<div style="font-size:10px;color:var(--mut)">تذكرة</div>' +
        '</div>' +
      '</div>' +
      '<div class="hero-foot">' +
        '<div class="pill-stat"><b>' + nf(t.points) + '</b><small>نقاط النهاردة</small></div>' +
        '<div class="pill-stat"><b>' + nf(t.tickets) + '</b><small>تذاكر النهاردة</small></div>' +
        '<button class="btn primary sm" id="hWithdraw">اسحب</button>' +
      '</div>' +
    '</div>' +

    (bonus
      ? '<div class="card tight fade" style="margin-top:12px;display:flex;align-items:center;gap:12px;background:linear-gradient(150deg,rgba(201,242,76,.12),rgba(21,26,34,.9));border-color:rgba(201,242,76,.25)">' +
          '<div style="width:42px;height:42px;border-radius:14px;background:rgba(201,242,76,.16);color:var(--lime);display:grid;place-items:center"><svg style="width:21px;height:21px"><use href="#i-gift"/></svg></div>' +
          '<div style="flex:1"><div style="font-weight:600;font-size:14px">بونص اليوم مستنيك</div><div class="muted">تذاكر زيادة كل يوم تدخل فيه</div></div>' +
          '<button class="btn primary sm" id="hDaily">خد البونص</button>' +
        '</div>'
      : '') +

    '<div class="quick fade">' +
      '<button class="q b1" data-go="tasks"><i><svg><use href="#i-offer"/></svg></i><span>مهام</span></button>' +
      '<button class="q b2" data-go="games"><i><svg><use href="#i-video"/></svg></i><span>فيديوهات</span></button>' +
      '<button class="q b3" id="qWheel"><i><svg><use href="#i-wheel"/></svg></i><span>عجلة</span></button>' +
      '<button class="q b4" id="qInvite"><i><svg><use href="#i-gift"/></svg></i><span>اعزم صاحبك</span></button>' +
    '</div>' +

    '<div class="card tight fade" id="hJoke" style="margin-top:12px;display:flex;align-items:flex-start;gap:11px;cursor:pointer">' +
      '<div style="font-size:19px;line-height:1.2">😄</div>' +
      '<div style="flex:1"><div style="font-weight:600;font-size:13px;margin-bottom:3px">ضحكة النهاردة</div>' +
      '<div class="muted" id="hJokeTxt" style="line-height:1.75">' + esc(jokeOfDay()) + '</div></div>' +
    '</div>' +

    '<a class="card fade dlcard" href="https://barq-ci-agent.github.io/fakka/fakka.apk" download>' +
      '<div class="dlic"><svg style="width:20px;height:20px"><use href="#i-bolt"/></svg></div>' +
      '<div style="flex:1"><div style="font-weight:600;font-size:14px">حمّل تطبيق لعب وهزار</div>' +
      '<div class="muted">ثبّته على الموبايل وافتحه من غير متصفح</div></div>' +
      '<span class="btn primary sm">حمّل التطبيق</span>' +
    '</a>' +

    '<div class="sec-title"><span class="dot"></span>أقرب مهام ليك<span class="more" data-go="tasks">كل المهام</span></div>' +
    (preview.length
      ? preview.map(taskRow).join('')
      : '<div class="card empty">خلصت مهام النهاردة كلها. ارجع بكرة أو العب شوية.</div>') +

    '<div class="sec-title"><span class="dot"></span>المتصدرين<span class="more">أعلى ٥</span></div>' +
    '<div class="card tight" id="lbBox">' +
      (lb.length ? lb.slice(0, 5).map(lbRow).join('') : '<div class="empty">لسه محدش جمع نقاط</div>') +
    '</div>';

  wireTaskRows();
  if ($('hWithdraw')) $('hWithdraw').onclick = function () { go('wallet'); };
  if ($('hDaily')) $('hDaily').onclick = claimDaily;
  if ($('qWheel')) $('qWheel').onclick = function () { go('games'); setTimeout(openWheel, 120); };
  if ($('qInvite')) $('qInvite').onclick = inviteSheet;
  if ($('hJoke')) $('hJoke').onclick = openJokes;
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (el) {
    el.onclick = function () { go(el.dataset.go); };
  });
  loadLeaderboard();
}

function lbRow(r) {
  return '<div class="lb"><div class="rk ' + (r.rank <= 3 ? 'top' : '') + '">' + r.rank + '</div>' +
    '<div class="nm">' + esc(r.u) + '</div><div class="pt">' + nf(r.p) + '</div></div>';
}
function loadLeaderboard() {
  api('fk_leaderboard').then(function (r) {
    S.lb = r || [];
    var box = $('lbBox');
    if (box) box.innerHTML = S.lb.length ? S.lb.slice(0, 5).map(lbRow).join('') : '<div class="empty">لسه محدش جمع نقاط</div>';
  }).catch(function () {});
}

function claimDaily() {
  api('fk_daily', { p_token: S.token }).then(function (r) {
    toast('+' + nf(r.tickets) + ' تذكرة — يوم ' + r.streak + ' على التوالي');
    return loadMe(false);
  }).catch(function (e) { toast(err(e)); });
}



/* ---------- real offers (CPAGrip wall) ---------- */
var OFFERWALL = 'https://www.cpagrip.com/view.php?id=1923850';
function openOffers() {
  try {
    var ref = (S.me && S.me.user && S.me.user.ref) || '';
    var url = OFFERWALL + (ref ? ('&tracking_id=' + encodeURIComponent(ref)) : '');
    var w = window.open(url, '_blank');
    if (!w) location.href = url;
    toast('خلّص أي عرض، والنقاط بتنزل في رصيدك لوحدها خلال دقيقة');
  } catch (e) { toast('مش قادر أفتح العروض دلوقتي'); }
}

/* ---------- ads ---------- */
var AD = { vig: '12464843', last: 0 };
function showRewardAd() {
  try {
    var now = Date.now();
    if (AD.last && now - AD.last < 120000) return;
    AD.last = now;
    var sc = document.createElement('script');
    sc.src = 'https://n6wxm.com/vignette.min.js';
    sc.dataset.zone = AD.vig;
    sc.async = true;
    document.body.appendChild(sc);
  } catch (e) {}
}

/* ---------- tasks ---------- */
function taskRow(t) {
  var st = taskState(t);
  var isVideo = t.kind === 'video';
  var reward = t.p > 0 ? '<b>+' + nf(t.p) + '</b><small>نقطة</small>' : '<b>+' + nf(t.t) + '</b><small>تذكرة</small>';
  return '<div class="task ' + (st.left ? '' : 'done') + '" data-task="' + t.id + '">' +
    '<div class="tile ' + (isVideo ? 'video' : 'offer') + '"><svg><use href="#' + (isVideo ? 'i-video' : 'i-offer') + '"/></svg></div>' +
    '<div class="tx"><div class="tt">' + esc(t.title) + (t.demo ? '<span class="demo-tag">تجريبي</span>' : '') + '</div>' +
      '<div class="ts">' + (st.left ? esc(t.sub || '') : 'خلصت النهاردة') + '</div></div>' +
    '<div class="rw ' + (t.p > 0 ? 'p' : 't') + '">' + reward + '</div>' +
  '</div>';
}
function wireTaskRows() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-task]'), function (el) {
    el.onclick = function () { startTask(el.dataset.task); };
  });
}
function renderTasks() {
  var tasks = S.me.tasks || [];
  var offers = tasks.filter(function (t) { return t.p > 0; });
  var videos = tasks.filter(function (t) { return t.p <= 0; });
  var demo = (S.me.cfg.app && S.me.cfg.app.demo);
  $('view').innerHTML =
    '<button class="card tight" id="openOffers" style="width:100%;text-align:right;margin-bottom:12px;display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,rgba(201,242,76,.16),rgba(107,197,255,.10));border-color:rgba(201,242,76,.35)">' +
      '<div style="width:42px;height:42px;border-radius:14px;background:rgba(201,242,76,.18);color:var(--lime);display:grid;place-items:center;flex:none"><svg style="width:21px;height:21px"><use href="#i-offer"/></svg></div>' +
      '<div style="flex:1"><div style="font-weight:700;font-size:15px">عروض حقيقية — نقاط تتحوّل فلوس</div><div class="muted" style="margin-top:3px">اختار عرض من اللي بيدفع، خلّصه، والنقاط تنزل في رصيدك لوحدها.</div></div>' +
      '<svg style="width:16px;height:16px;color:var(--lime)"><use href="#i-arrow"/></svg>' +
    '</button>' +
    '<div class="sec-title" style="margin-top:6px"><span class="dot"></span>مهام بتحوّل نقاط لفلوس</div>' +
    (demo ? '<div class="card tight" style="margin-bottom:12px;background:rgba(255,176,32,.08);border-color:rgba(255,176,32,.22)"><div class="muted" style="color:#FFD9A0">المهام اللي عليها علامة «تجريبي» بتفتح مكافأة تجريبية لحد ما نوصّل شبكة العروض الحقيقية. النقاط اللي بتتجمع منها بتتحوّل فلوس عادي.</div></div>' : '') +
    offers.map(taskRow).join('') +
    '<div class="sec-title"><span class="dot"></span>فيديوهات — تذاكر جوه التطبيق</div>' +
    videos.map(taskRow).join('') +
    '<div class="card tight" style="margin-top:14px"><div class="muted">التذاكر مش بتتحول فلوس. بتستخدمها في العجلة، وتفتح بيها جولات الألعاب، وجوا التطبيق بس.</div></div>';
  wireTaskRows();
  var ob = $('openOffers');
  if (ob) ob.onclick = openOffers;
}

function startTask(id) {
  var t = (S.me.tasks || []).filter(function (x) { return x.id === id; })[0];
  if (!t) return;
  var st = taskState(t);
  if (!st.left) return toast('خلصت المهمة دي النهاردة');
  api('fk_task_start', { p_token: S.token, p_task: id }).then(function (r) {
    openTaskRun(t, r);
  }).catch(function (e) { toast(err(e)); });
}

function openTaskRun(t, run) {
  var isVideo = t.kind === 'video';
  var left = run.secs;
  var html =
    '<div class="sheet-h"><h3>' + esc(t.title) + '</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
    (isVideo
      ? '<div style="position:relative;border-radius:20px;overflow:hidden;background:linear-gradient(150deg,#16202B,#0E1319);border:1px solid var(--line);height:190px;display:grid;place-items:center;margin-bottom:14px">' +
          '<div id="vFill" style="position:absolute;inset:0;background:linear-gradient(150deg,rgba(107,197,255,.18),rgba(201,242,76,.10));clip-path:inset(100% 0 0 0);transition:clip-path 1s linear"></div>' +
          '<div style="position:relative;text-align:center"><div style="font-size:34px">▶</div><div class="muted" style="margin-top:6px">مساحة الإعلان</div></div>' +
          '<div style="position:absolute;bottom:10px;left:12px;right:12px;display:flex;align-items:center;gap:8px"><div class="bar" style="flex:1"><i id="vBar" style="width:0%"></i></div><span id="vSec" style="font-size:12px;color:var(--mut)">' + left + 'ث</span></div>' +
        '</div>'
      : '<div class="card tight" style="margin-bottom:14px"><div class="muted">افتح المهمة، خلّصها، وارجع هنا واستلم. لو المهمة حقيقية هتتفتح على صفحة الشريك.</div></div>') +
    '<div class="row"><span class="k">المكافأة</span><span class="v" style="color:' + (t.p > 0 ? 'var(--lime)' : 'var(--sky)') + '">' +
      (t.p > 0 ? '+' + nf(t.p) + ' نقطة' : '+' + nf(t.t) + ' تذكرة') + '</span></div>' +
    '<div class="row"><span class="k">الوقت المطلوب</span><span class="v">' + run.secs + ' ثانية</span></div>' +
    '<button class="btn primary wide" id="tClaim" disabled style="margin-top:14px">استلم بعد <span id="tLeft">' + left + '</span>ث</button>' +
    '<div class="hint center" style="margin-top:10px">مفيش استلام قبل ما الوقت يخلص.</div>';
  sheet(html);
  if (isVideo) showRewardAd();

  var started = Date.now();
  var timer = setInterval(function () {
    var el = Math.min(run.secs, Math.floor((Date.now() - started) / 1000));
    var rem = Math.max(0, run.secs - el);
    var pct = Math.round((el / run.secs) * 100);
    if ($('vBar')) $('vBar').style.width = pct + '%';
    if ($('vFill')) $('vFill').style.clipPath = 'inset(' + (100 - pct) + '% 0 0 0)';
    if ($('vSec')) $('vSec').textContent = rem + 'ث';
    if ($('tLeft')) $('tLeft').textContent = rem;
    if (rem === 0) {
      clearInterval(timer);
      var b = $('tClaim');
      if (b) { b.disabled = false; b.innerHTML = 'استلم ' + (t.p > 0 ? nf(t.p) + ' نقطة' : nf(t.t) + ' تذكرة'); b.onclick = function () { claimRun(run.run, t); }; }
    }
  }, 400);
  window.__fkClose = function () { clearInterval(timer); closeSheet(); };
}

function claimRun(runId, t) {
  var b = $('tClaim'); if (b) { b.disabled = true; b.textContent = 'بيتحسب…'; }
  api('fk_task_claim', { p_token: S.token, p_run: runId }).then(function (r) {
    closeSheet();
    toast(t.p > 0 ? '+' + nf(r.points) + ' نقطة اتضافت لرصيدك' : '+' + nf(r.tickets) + ' تذكرة');
    return loadMe(false);
  }).catch(function (e) { toast(err(e)); if (b) { b.disabled = false; } });
}

/* ---------- games ---------- */
function renderGames() {
  var spins = (S.me.today.spins || 0), cap = S.me.cfg.game.spins_per_day;
  $('view').innerHTML =
    '<div class="games" style="margin-top:6px">' +
      '<button class="gcard g3 wide" id="gWheel"><div class="em">🎡</div><div class="l"><h4>عجلة الحظ</h4><p>لف واخد تذاكر — ' + Math.max(0, cap - spins) + ' لفات فاضلة النهاردة</p></div><div class="go">يلا</div></button>' +
      '<button class="gcard g1" id="gQuiz"><div><div class="em">🧠</div><h4>تحدي المعرفة</h4><p>١٠ أسئلة — كل إجابة صح تذاكر</p></div><div class="go">العب <svg style="width:13px;height:13px"><use href="#i-arrow"/></svg></div></button>' +
      '<button class="gcard g2" id="gMatch"><div><div class="em">🃏</div><h4>لعبة الذاكرة</h4><p>لمّ الأزواج بأقل حركات</p></div><div class="go">العب <svg style="width:13px;height:13px"><use href="#i-arrow"/></svg></div></button>' +
      '<button class="gcard g4 wide" id="gXO"><div class="em">❌</div><div class="l"><h4>إكس أو — تحدي اليوم</h4><p>٣ جولات ضد البوت، كل جولة تكسبها تذاكر</p></div><div class="go">العب</div></button>' +
      '<button class="gcard g1 wide" id="gFriend"><div class="em">👥</div><div class="l"><h4>العب مع صاحبك</h4><p>إكس أو بكود أو بالـID — واتنين على موبايل واحد</p></div><div class="go">يلا</div></button>' +
    '</div>' +
    '<div class="sec-title"><span class="dot"></span>ضحك وفرفشة<span class="more">من غير تذاكر</span></div>' +
    '<div class="card tight" id="gJoke" style="display:flex;align-items:flex-start;gap:12px;cursor:pointer">' +
      '<div style="font-size:22px;line-height:1.2">😄</div>' +
      '<div style="flex:1"><div style="font-weight:600;font-size:13.5px;margin-bottom:4px">ضحكة النهاردة</div>' +
      '<div class="muted" id="gJokeTxt" style="line-height:1.8">' + esc(jokeOfDay()) + '</div>' +
      '<div class="go" style="margin-top:8px;color:var(--lime);font-weight:600;font-size:11.5px">هات غيرها</div></div>' +
    '</div>' +
    '<div class="sec-title"><span class="dot"></span>ألعاب من غير نت</div>' +
    '<div class="games">' +
      '<button class="gcard g1" id="gGuess"><div><div class="em">🔢</div><h4>خمّن الرقم</h4><p>بتشتغل أوفلاين — للتسلية</p></div></button>' +
      '<button class="gcard g2" id="gMath"><div><div class="em">➕</div><h4>حساب سريع</h4><p>بتشتغل أوفلاين — للتسلية</p></div></button>' +
      '<button class="gcard g3" id="gRiddle"><div><div class="em">🧩</div><h4>فوازير</h4><p>بتشتغل أوفلاين — للتسلية</p></div></button>' +
      '<button class="gcard g4" id="gJokes"><div><div class="em">😂</div><h4>فرفشة</h4><p>بتشتغل أوفلاين — للتسلية</p></div></button>' +
      '<button class="gcard g3 wide" id="gXO2"><div class="em">👬</div><div class="l"><h4>إكس أو اتنين</h4><p>اتنين على موبايل واحد — أوفلاين</p></div><div class="go">العب</div></button>' +
    '</div>' +
    '<div class="card tight" style="margin-top:14px"><div class="muted">ألعاب الأونلاين (العجلة، المعرفة، الذاكرة، إكس أو) بتدّي <b>تذاكر</b> — مش نقاط فلوس. سقف التذاكر من الألعاب ' + nf(S.me.cfg.game.games_daily_tickets) + ' في اليوم، وجمعت النهاردة ' + nf(S.me.today.game_tickets || 0) + '. ألعاب «من غير نت» (خمّن الرقم، حساب سريع، فوازير، فرفشة) للتسلية بس ومبتدّيش تذاكر.</div></div>';
  $('gWheel').onclick = openWheel;
  $('gQuiz').onclick = openQuiz;
  $('gMatch').onclick = openMatch;
  if ($('gXO')) $('gXO').onclick = openXO;
  $('gGuess').onclick = openGuess; $('gMath').onclick = openMath2;
  if ($('gRiddle')) $('gRiddle').onclick = openRiddle;
  if ($('gJokes')) $('gJokes').onclick = openJokes;
  if ($('gJoke')) $('gJoke').onclick = openJokes;
  if ($('gFriend')) $('gFriend').onclick = function () { window.openFriendGame(); };
  if ($('gXO2')) $('gXO2').onclick = function () { window.openXO2(); };
}

/* wheel */
function openWheel() {
  var prizes = (S.me.cfg.wheel || []);
  var n = prizes.length, seg = 360 / n;
  var colors = ['#C9F24C', '#8FD8FF', '#FFC861', '#B9E86A', '#7FC4F0', '#FFD98A'];
  var stops = prizes.map(function (p, i) { return colors[i % colors.length] + ' ' + (i * seg) + 'deg ' + ((i + 1) * seg) + 'deg'; }).join(',');
  var labels = prizes.map(function (p, i) {
    var a = i * seg + seg / 2;
    return '<div class="lab" style="transform:rotate(' + a + 'deg)"><span style="display:inline-block;transform:rotate(' + (-a) + 'deg);margin-top:6px;max-width:74px;text-align:center;font-size:10.5px;line-height:1.25">' + esc(p.l) + '</span></div>';
  }).join('');
  var spins = S.me.today.spins || 0, cap = S.me.cfg.game.spins_per_day;
  sheet(
    '<div class="sheet-h"><h3>عجلة الحظ</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="wheel-box"><div class="needle">🔻</div>' +
      '<div class="wheel" id="wheel" style="background:conic-gradient(' + stops + ')">' + labels + '</div>' +
      '<div class="wheel-center" id="wCenter">لف<br>العجلة</div>' +
    '</div>' +
    '<button class="btn primary wide" id="wSpin" style="margin-top:6px">لف العجلة (' + Math.max(0, cap - spins) + ' متاح)</button>' +
    '<div class="hint center" style="margin-top:10px">التذاكر بتتستخدم جوه التطبيق. مفيش فلوس من العجلة.</div>'
  );
  window.__fkClose = closeSheet;
  var spinning = false;
  $('wSpin').onclick = function () {
    if (spinning) return;
    spinning = true;
    var b = $('wSpin'); b.disabled = true; b.textContent = 'بتلف…';
    api('fk_spin', { p_token: S.token }).then(function (r) {
      var idx = 0;
      prizes.forEach(function (p, i) { if (p.l === r.label) idx = i; });
      var target = 360 * 5 + (360 - (idx * seg + seg / 2));
      var w = $('wheel');
      w.style.transform = 'rotate(' + target + 'deg)';
      setTimeout(function () {
        $('wCenter').innerHTML = r.tickets > 0 ? '+' + nf(r.tickets) + '<br>تذكرة' : 'حظ<br>أوفر';
        toast(r.tickets > 0 ? 'مبروك! ' + r.label : r.label);
        spinning = false;
        loadMe(false);
      }, 3700);
    }).catch(function (e) { spinning = false; b.disabled = false; b.textContent = 'لف العجلة'; toast(err(e)); });
  };
}

/* quiz */
var QZ = null;
function openQuiz() {
  var all = (window.QBANK || []).slice();
  if (all.length < 10) return toast('بنك الأسئلة مش متاح');
  var fun = all.filter(function (q) { return q.c === 'fun'; });
  var main = all.filter(function (q) { return q.c !== 'fun'; });
  main.sort(function () { return Math.random() - 0.5; });
  fun.sort(function () { return Math.random() - 0.5; });
  var pool = main.slice(0, 7).concat(fun.slice(0, 3));
  pool.sort(function () { return Math.random() - 0.5; });
  QZ = { qs: pool.slice(0, 10), i: 0, score: 0, session: null, timer: null };
  api('fk_game_start', { p_token: S.token, p_game: 'quiz' }).then(function (r) {
    QZ.session = r.session; drawQuiz();
  }).catch(function (e) { toast(err(e)); });
}
function drawQuiz() {
  if (!QZ) return;
  if (QZ.i >= QZ.qs.length) return endQuiz();
  var q = QZ.qs[QZ.i];
  var opts = q.o.map(function (t, i) { return { t: t, ok: i === 0 }; });
  opts.sort(function () { return Math.random() - 0.5; });
  QZ.cur = opts;
  sheet(
    '<div class="sheet-h"><h3>تحدي المعرفة</h3><button class="icon-btn" onclick="__fkQuit()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="qhead"><span>سؤال ' + (QZ.i + 1) + ' من ' + QZ.qs.length + '</span><span>' + QZ.score + ' صح</span></div>' +
    '<div class="qbar"><i style="width:' + ((QZ.i / QZ.qs.length) * 100) + '%"></i></div>' +
    '<div class="qtext">' + esc(q.q) + '</div>' +
    opts.map(function (o, i) { return '<button class="opt" data-i="' + i + '"><span class="n">' + (i + 1) + '</span>' + esc(o.t) + '</button>'; }).join('') +
    '<div class="hint center" style="margin-top:8px">٢٠ ثانية للسؤال</div>'
  );
  window.__fkQuit = function () { clearInterval(QZ.timer); QZ = null; closeSheet(); };
  var left = 20;
  clearInterval(QZ.timer);
  QZ.timer = setInterval(function () { if (--left <= 0) { clearInterval(QZ.timer); nextQuiz(-1); } }, 1000);
  Array.prototype.forEach.call(document.querySelectorAll('.opt'), function (b) {
    b.onclick = function () { clearInterval(QZ.timer); nextQuiz(Number(b.dataset.i)); };
  });
}
function nextQuiz(pick) {
  var btns = document.querySelectorAll('.opt');
  var okIdx = QZ.cur.findIndex(function (o) { return o.ok; });
  if (pick >= 0) {
    Array.prototype.forEach.call(btns, function (b, i) {
      b.disabled = true;
      if (i === okIdx) b.classList.add('ok');
      if (i === pick && pick !== okIdx) b.classList.add('bad');
    });
    if (pick === okIdx) QZ.score++;
  }
  setTimeout(function () { QZ.i++; drawQuiz(); }, pick >= 0 ? 700 : 200);
}
function endQuiz() {
  var score = QZ.score, session = QZ.session;
  QZ = null;
  api('fk_game_end', { p_token: S.token, p_session: session, p_score: score }).then(function (r) {
    sheet(
      '<div class="sheet-h"><h3>خلصت التحدي</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
      '<div class="center" style="padding:8px 0 16px"><div style="font-size:44px">' + (score >= 7 ? '🏆' : score >= 4 ? '👏' : '💪') + '</div>' +
      '<div style="font-size:26px;font-weight:700;margin-top:6px">' + score + ' / 10</div>' +
      '<div class="muted">' + (r.tickets > 0 ? 'خدت ' + nf(r.tickets) + ' تذكرة' : 'مفيش تذاكر المرة دي') + (r.capped ? ' (وصلت سقف اليوم)' : '') + '</div></div>' +
      '<button class="btn primary wide" onclick="__fkClose()">تمام</button>'
    );
    window.__fkClose = closeSheet;
    loadMe(false);
  }).catch(function (e) { toast(err(e)); closeSheet(); });
}

/* memory match */
var MM = null;
function openMatch() {
  var em = ['🍋', '🍉', '🍇', '🍒', '🥝', '🍑', '🥑', '🌽'];
  var deck = em.concat(em).map(function (e, i) { return { e: e, id: i }; });
  deck.sort(function () { return Math.random() - 0.5; });
  MM = { deck: deck, open: [], done: 0, moves: 0, session: null, busy: false };
  api('fk_game_start', { p_token: S.token, p_game: 'match' }).then(function (r) { MM.session = r.session; drawMatch(); })
    .catch(function (e) { toast(err(e)); });
}
function drawMatch() {
  sheet(
    '<div class="sheet-h"><h3>لعبة الذاكرة</h3><button class="icon-btn" onclick="__fkQuitM()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="qhead"><span>الأزواج: ' + MM.done + ' / 8</span><span>حركات: ' + MM.moves + '</span></div>' +
    '<div class="mgrid" id="mgrid">' + MM.deck.map(function (c, i) {
      return '<button class="mcard" data-i="' + i + '"></button>';
    }).join('') + '</div>' +
    '<div class="hint center" style="margin-top:12px">كل زوج بتلمّه = تذاكر. اخلّص الأزواج كلها.</div>'
  );
  window.__fkQuitM = function () { MM = null; closeSheet(); };
  Array.prototype.forEach.call(document.querySelectorAll('.mcard'), function (b) { b.onclick = function () { flipMatch(Number(b.dataset.i)); }; });
}
function flipMatch(i) {
  if (!MM || MM.busy) return;
  var b = document.querySelector('.mcard[data-i="' + i + '"]');
  if (!b || b.classList.contains('open') || b.classList.contains('gone')) return;
  b.classList.add('open'); b.textContent = MM.deck[i].e;
  MM.open.push(i);
  if (MM.open.length === 2) {
    MM.moves++;
    var a = MM.open[0], c = MM.open[1];
    if (MM.deck[a].e === MM.deck[c].e) {
      MM.open = [];
      document.querySelector('.mcard[data-i="' + a + '"]').classList.add('gone');
      document.querySelector('.mcard[data-i="' + c + '"]').classList.add('gone');
      MM.done++;
      if (MM.done === 8) finishMatch();
    } else {
      MM.busy = true;
      setTimeout(function () {
        [a, c].forEach(function (k) { var x = document.querySelector('.mcard[data-i="' + k + '"]'); if (x) { x.classList.remove('open'); x.textContent = ''; } });
        MM.open = []; MM.busy = false;
      }, 620);
    }
  }
}
function finishMatch() {
  var pairs = MM.done, session = MM.session, moves = MM.moves;
  MM = null;
  api('fk_game_end', { p_token: S.token, p_session: session, p_score: pairs }).then(function (r) {
    sheet(
      '<div class="sheet-h"><h3>خلصت الأزواج</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
      '<div class="center" style="padding:8px 0 16px"><div style="font-size:44px">🎉</div>' +
      '<div style="font-size:22px;font-weight:700;margin-top:6px">٨ أزواج في ' + moves + ' حركة</div>' +
      '<div class="muted">' + (r.tickets > 0 ? 'خدت ' + nf(r.tickets) + ' تذكرة' : 'وصلت سقف تذاكر الألعاب النهاردة') + '</div></div>' +
      '<button class="btn primary wide" onclick="__fkClose()">تمام</button>'
    );
    window.__fkClose = closeSheet;
    loadMe(false);
  }).catch(function (e) { toast(err(e)); });
}

/* فرفشة — jokes and riddles (offline, no tickets, no account data) */
function jokeList() { return (window.JOKES || []); }
function jokeOfDay() {
  var j = jokeList();
  if (!j.length) return 'الضحك مش متاح دلوقتي.';
  var d = new Date();
  var day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  return j[day % j.length];
}
function openJokes() {
  var j = jokeList();
  if (!j.length) return toast('الضحك مش متاح دلوقتي');
  var i = Math.floor(Math.random() * j.length);
  sheet('<div class="sheet-h"><h3>فرفشة</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="card tight" style="margin-bottom:12px"><div style="font-size:15px;line-height:1.9">' + esc(j[i]) + '</div></div>' +
    '<button class="btn primary wide" id="jokeNext">واحدة تانية</button>' +
    '<div class="hint center" style="margin-top:8px">ضحك للتسلية — مفيش تذاكر هنا</div>');
  window.__fkClose = closeSheet;
  $('jokeNext').onclick = openJokes;
}

function openRiddle() {
  var all = (window.QBANK || []).filter(function (q) { return q.c === 'fun'; });
  if (!all.length) return toast('الفوازير مش متاحة');
  var q = all[Math.floor(Math.random() * all.length)];
  var opts = q.o.map(function (t, i) { return { t: t, ok: i === 0 }; });
  opts.sort(function () { return Math.random() - 0.5; });
  var okIdx = opts.findIndex(function (o) { return o.ok; });
  sheet('<div class="sheet-h"><h3>فزورة</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="qtext">' + esc(q.q) + '</div>' +
    opts.map(function (o, i) { return '<button class="opt" data-i="' + i + '"><span class="n">' + (i + 1) + '</span>' + esc(o.t) + '</button>'; }).join('') +
    '<div class="hint center" id="rHint" style="margin-top:8px">اختار إجابتك</div>' +
    '<button class="btn primary wide" id="rNext" style="margin-top:10px;display:none">فزورة تانية</button>');
  window.__fkClose = closeSheet;
  var answered = false;
  Array.prototype.forEach.call(document.querySelectorAll('.opt'), function (b, i) {
    b.onclick = function () {
      if (answered) return;
      answered = true;
      Array.prototype.forEach.call(document.querySelectorAll('.opt'), function (x, k) {
        x.disabled = true;
        if (k === okIdx) x.classList.add('ok');
      });
      if (i !== okIdx) b.classList.add('bad');
      $('rHint').textContent = i === okIdx ? 'صح! عليك نور 😄' : 'الإجابة الصح اللي ملوّنة. الفزورة اللي جاية هتيجي.';
      var n = $('rNext'); n.style.display = 'inline-flex';
      n.onclick = openRiddle;
    };
  });
}

/* offline games (no tickets, no account data) */
function renderOffline() {
  $('view').innerHTML =
    '<div class="offbar">مفيش نت دلوقتي. حسابك والمحفظة مش بيتحفظوا على الموبايل، فهتظهر أول ما النت يرجع. لحد ما يرجع العب ألعاب الأوفلاين (للتسلية، من غير تذاكر).</div>' +
    '<div class="games">' +
      '<button class="gcard g1" id="gGuess"><div><div class="em">🔢</div><h4>خمّن الرقم</h4><p>من ١ لـ ١٠٠</p></div></button>' +
      '<button class="gcard g2" id="gMath"><div><div class="em">➕</div><h4>حساب سريع</h4><p>١٠ مسائل</p></div></button>' +
      '<button class="gcard g3" id="gRiddle"><div><div class="em">🧩</div><h4>فوازير</h4><p>أسئلة وضحك</p></div></button>' +
      '<button class="gcard g4" id="gJokes"><div><div class="em">😂</div><h4>فرفشة</h4><p>ضحكة وواحدة تانية</p></div></button>' +
      '<button class="gcard g3 wide" id="gXO2"><div class="em">👬</div><div class="l"><h4>إكس أو اتنين</h4><p>اتنين على موبايل واحد</p></div></button>' +
    '</div>' +
    '<button class="btn primary wide" id="oRetry" style="margin-top:14px">جرّب النت تاني</button>';
  $('gGuess').onclick = openGuess; $('gMath').onclick = openMath2;
  $('gRiddle').onclick = openRiddle; $('gJokes').onclick = openJokes;
  $('gXO2').onclick = function () { window.openXO2(); };
  $('oRetry').onclick = function () { S.offline = false; if (S.token) loadMe(true); else render(); };
}
function openGuess() {
  var n = 1 + Math.floor(Math.random() * 100), tries = 0;
  sheet('<div class="sheet-h"><h3>خمّن الرقم</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="muted center" id="gHint">أنا مفكر في رقم من ١ لـ ١٠٠</div>' +
    '<div class="field" style="margin-top:12px"><input id="gIn" inputmode="numeric" placeholder="رقمك"></div>' +
    '<button class="btn primary wide" id="gOk">خمّن</button>');
  window.__fkClose = closeSheet;
  $('gOk').onclick = function () {
    var v = Number($('gIn').value.replace(/[^\d]/g, '')); if (!v) return;
    tries++;
    $('gHint').textContent = v === n ? 'صح! ' + n + ' في ' + tries + ' محاولة 🎉' : (v < n ? 'أكبر من كده' : 'أصغر من كده');
    $('gIn').value = '';
    if (v === n) { $('gOk').textContent = 'تمام'; $('gOk').onclick = closeSheet; }
  };
}
function openMath2() {
  var q = 0, ok = 0, a, b, op, ans;
  function next() {
    if (q >= 10) {
      sheet('<div class="sheet-h"><h3>خلصت</h3></div><div class="center" style="padding:10px"><div style="font-size:40px">🧮</div><div style="font-size:20px;font-weight:700">' + ok + ' من ١٠</div></div><button class="btn primary wide" id="mDone">تمام</button>');
      $('mDone').onclick = closeSheet; return;
    }
    q++; a = 2 + Math.floor(Math.random() * 18); b = 2 + Math.floor(Math.random() * 12);
    op = ['+', '-', '×'][Math.floor(Math.random() * 3)];
    ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
    sheet('<div class="sheet-h"><h3>حساب سريع ' + q + '/١٠</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
      '<div class="center" style="font-size:34px;font-weight:700;direction:ltr;margin:10px 0">' + a + ' ' + op + ' ' + b + '</div>' +
      '<div class="field"><input id="mIn" inputmode="numeric" placeholder="الناتج"></div><button class="btn primary wide" id="mOk">التالي</button>');
    window.__fkClose = closeSheet;
    $('mOk').onclick = function () { if (Number($('mIn').value) === ans && $('mIn').value !== '') ok++; next(); };
  }
  next();
}

/* xo */
var XO = null;
var XOL = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function openXO() {
  XO = { b: ['','','','','','','','',''], round: 1, wins: 0, session: null, busy: false, t0: Date.now() };
  api('fk_game_start', { p_token: S.token, p_game: 'xo' }).then(function (r) { XO.session = r.session; drawXO(); })
    .catch(function (e) { toast(err(e)); });
}
function drawXO() {
  sheet(
    '<div class="sheet-h"><h3>إكس أو — تحدي اليوم</h3><button class="icon-btn" onclick="__fkQuitX()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="qhead"><span>الجولة ' + XO.round + ' من ٣</span><span>كسبت ' + XO.wins + '</span></div>' +
    '<div class="xogrid" id="xog">' + XO.b.map(function (c, i) {
      return '<button class="xocell ' + (c === 'X' ? 'x' : c === 'O' ? 'o' : '') + '" data-i="' + i + '">' + c + '</button>';
    }).join('') + '</div>' +
    '<div class="hint center" style="margin-top:12px">دورك — دوس على أي مربع فاضي. انت X، وكل جولة تكسبها = تذاكر.</div>'
  );
  window.__fkQuitX = function () { XO = null; closeSheet(); };
  Array.prototype.forEach.call(document.querySelectorAll('.xocell'), function (el) {
    el.onclick = function () { xoPlay(Number(el.dataset.i)); };
  });
}
function xoWin(b, p) {
  return XOL.some(function (l) { return b[l[0]] === p && b[l[1]] === p && b[l[2]] === p; });
}
function xoPlay(i) {
  if (!XO || XO.busy || XO.b[i]) return;
  XO.b[i] = 'X';
  if (xoWin(XO.b, 'X')) return xoRound('win');
  if (XO.b.every(function (c) { return c; })) return xoRound('draw');
  XO.busy = true; drawXO();
  setTimeout(function () {
    var b = XO.b, pick = -1;
    XOL.forEach(function (l) {
      var v = l.map(function (k) { return b[k]; });
      if (pick < 0 && v.filter(function (x) { return x === 'O'; }).length === 2 && v.indexOf('') >= 0) pick = l[v.indexOf('')];
    });
    if (pick < 0) XOL.forEach(function (l) {
      var v = l.map(function (k) { return b[k]; });
      if (pick < 0 && v.filter(function (x) { return x === 'X'; }).length === 2 && v.indexOf('') >= 0) pick = l[v.indexOf('')];
    });
    if (pick < 0 || Math.random() < 0.35) {
      var free = b.map(function (c, k) { return c ? -1 : k; }).filter(function (k) { return k >= 0; });
      if (free.length) pick = free[Math.floor(Math.random() * free.length)];
    }
    b[pick] = 'O';
    XO.busy = false;
    if (xoWin(b, 'O')) return xoRound('lose');
    if (b.every(function (c) { return c; })) return xoRound('draw');
    drawXO();
  }, 430);
}
var XOW = ['جولة ليك 💪 البوت بيقولك ماشي يا معلم', 'كسبت الجولة 😎 البوت بيسأل: إنت بتغش؟', 'جولة ليك، والبوت قرر ياخد بريك'];
var XOL2 = ['جولة عليّا 😅 شد حيلك', 'البوت كسب الجولة وقال: مش وحش', 'جولة للبوت، بس متزعلش'];
function xoRound(res) {
  toast(res === 'win' ? XOW[Math.floor(Math.random() * XOW.length)] : res === 'lose' ? XOL2[Math.floor(Math.random() * XOL2.length)] : 'تعادل — ولا حد كسب');
  if (res === 'win') XO.wins++;
  XO.b = ['','','','','','','','',''];
  if (XO.round >= 3) return xoFinish();
  XO.round++;
  drawXO();
}
function xoFinish() {
  var wins = XO.wins, session = XO.session, t0 = XO.t0;
  XO = null;
  var wait = Math.max(0, 26000 - (Date.now() - t0));
  setTimeout(function () {
    api('fk_game_end', { p_token: S.token, p_session: session, p_score: wins }).then(function (r) {
      sheet(
        '<div class="sheet-h"><h3>خلصت التلات جولات</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
        '<div class="center" style="padding:8px 0 16px"><div style="font-size:44px">' + (wins >= 2 ? '🏆' : '🎮') + '</div>' +
        '<div style="font-size:20px;font-weight:700;margin-top:6px">كسبت ' + wins + ' من ٣</div>' +
        '<div class="muted">' + (r.tickets > 0 ? 'خدت ' + nf(r.tickets) + ' تذكرة' : (r.capped ? 'وصلت سقف تذاكر الألعاب النهاردة' : 'مكسبتش جولة النهاردة — جرّب تاني بعد شوية')) + '</div></div>' +
        '<button class="btn primary wide" onclick="__fkClose()">تمام</button>'
      );
      window.__fkClose = closeSheet;
      loadMe(false);
    }).catch(function (e) { toast(err(e)); });
  }, wait);
}

/* ---------- wallet ---------- */
function renderWallet() {
  var u = S.me.user, m = money();
  var wd = S.me.withdrawals || [];
  var canWithdraw = u.points >= Number(m.min_points);
  $('view').innerHTML =
    '<div class="hero fade" style="padding:18px">' +
      '<div class="hero-lab">الرصيد القابل للسحب</div>' +
      '<div class="hero-num">' + nf(u.points) + '<span>نقطة</span></div>' +
      '<div class="hero-egp">≈ ' + moneyStr(u.points) + '</div>' +
      '<div style="margin-top:14px" class="bar"><i style="width:' + Math.min(100, Math.round((u.points / Number(m.min_points)) * 100)) + '%"></i></div>' +
      '<div class="muted" style="margin-top:6px">الحد الأدنى ' + nf(m.min_points) + ' نقطة (' + nf(m.min_egp) + ' جنيه)</div>' +
    '</div>' +

    '<div class="sec-title"><span class="dot"></span>اسحب على فودافون كاش</div>' +
    '<div class="card">' +
      '<div class="field"><label>المبلغ بالنقاط</label><input id="wPoints" inputmode="numeric" placeholder="' + nf(m.min_points) + '" value="' + (canWithdraw ? u.points : '') + '"></div>' +
      '<div class="amt-chips">' +
        '<button class="amt-chip" data-amt="' + Number(m.min_points) + '">الحد الأدنى ' + nf(m.min_points) + '</button>' +
        '<button class="amt-chip" data-amt="' + Number(m.min_points) * 2 + '">' + nf(Number(m.min_points) * 2) + '</button>' +
        '<button class="amt-chip" data-amt="' + Number(u.points) + '">كل الرصيد</button>' +
      '</div>' +
      '<div class="field"><label>رقم فودافون كاش</label><input id="wPhone" inputmode="numeric" placeholder="01xxxxxxxxx" value="' + esc(u.phone || '') + '"></div>' +
      '<div class="field"><label>طريقة التحويل</label><select id="wMethod"><option value="vodafone">فودافون كاش</option><option value="instapay">إنستا باي</option></select></div>' +
      '<button class="btn primary wide" id="wGo">اطلب سحب</button>' +
      '<div class="hint">الطلب بيتراجع من الإدارة وبيتحول على الرقم اللي بتكتبه. النقاط بتتخصم وقت الطلب، ولو اترفض الطلب بترجعلك.</div>' +
    '</div>' +

    '<div class="sec-title"><span class="dot"></span>طلباتي</div>' +
    '<div class="card tight">' + (wd.length ? wd.map(function (w) {
      var lbl = { pending: 'قيد المراجعة', paid: 'تم التحويل', rejected: 'مرفوض', cancelled: 'ملغي' }[w.status] || w.status;
      return '<div class="wd-item"><span class="badge ' + w.status + '">' + lbl + '</span>' +
        '<span style="flex:1">' + nf(w.points) + ' نقطة</span><b>' + nf(w.egp) + ' ج</b>' +
        '<span class="muted">' + (w.created || '').slice(0, 10) + '</span></div>';
    }).join('') : '<div class="empty">مفيش طلبات لسه</div>') + '</div>' +

    '<div class="sec-title"><span class="dot"></span>آخر الحركات</div>' +
    '<div class="card tight">' + ((S.me.ledger || []).length ? S.me.ledger.map(function (l) {
      var t = { 'daily': 'بونص يومي', 'wheel': 'عجلة الحظ', 'invite': 'دعوة صاحب', 'welcome': 'بونص ترحيب', 'withdraw_hold': 'طلب سحب', 'withdraw_refund': 'استرجاع نقاط', 'withdraw_paid': 'تحويل تم', 'admin_grant': 'إضافة من الإدارة' }[l.kind] || (l.kind.indexOf('task:') === 0 ? 'مهمة' : l.kind.indexOf('game:') === 0 ? 'لعبة' : l.kind);
      var amt = l.p ? (l.p > 0 ? '+' + nf(l.p) + ' نقطة' : nf(l.p) + ' نقطة') : (l.t > 0 ? '+' + nf(l.t) + ' تذكرة' : '');
      return '<div class="wd-item"><span style="flex:1">' + esc(t) + '</span><b style="color:' + (l.p < 0 ? 'var(--rose)' : 'var(--txt)') + '">' + amt + '</b>' +
        '<span class="muted">' + (l.at || '').slice(5, 16).replace('T', ' ') + '</span></div>';
    }).join('') : '<div class="empty">لسه مفيش حركات</div>') + '</div>';

  Array.prototype.forEach.call(document.querySelectorAll('.amt-chip'), function (c) {
    c.onclick = function () { $('wPoints').value = nf(Number(c.dataset.amt)); };
  });
  if (!canWithdraw) {
    var wb = $('wGo');
    wb.textContent = 'لسه فاضل ' + nf(Number(m.min_points) - Number(u.points)) + ' نقطة';
    wb.disabled = true;
    wb.style.opacity = '.55';
  }
  $('wGo').onclick = function () {
    var pts = Number($('wPoints').value.replace(/[^\d]/g, ''));
    var ph = $('wPhone').value.trim();
    if (!pts) return toast('اكتب عدد النقاط');
    var b = $('wGo'); b.disabled = true; b.textContent = 'بيبعت…';
    api('fk_withdraw', { p_token: S.token, p_points: pts, p_phone: ph, p_method: $('wMethod').value })
      .then(function (r) { toast('الطلب اتسجل — ' + nf(r.egp) + ' جنيه في الانتظار'); return loadMe(false); })
      .catch(function (e) { toast(err(e)); b.disabled = false; b.textContent = 'اطلب سحب'; });
  };
}

/* ---------- me ---------- */
function renderMe() {
  var u = S.me.user;
  var link = location.origin + location.pathname + '#/join/' + u.ref;
  $('view').innerHTML =
    '<div class="card fade" style="text-align:center;padding:22px">' +
      '<div style="width:64px;height:64px;border-radius:22px;background:linear-gradient(150deg,var(--lime),#7FB62A);color:#0A0D12;display:grid;place-items:center;font-size:26px;font-weight:700;margin:0 auto 10px">' + esc((u.username || 'ف')[0].toUpperCase()) + '</div>' +
      '<div style="font-size:19px;font-weight:700">' + esc(u.username) + '</div>' +
      '<div class="muted">عضو من ' + (u.created || '').slice(0, 10) + ' · ' + (u.streak || 0) + ' يوم متتالي</div>' +
      '<div class="kv" style="justify-content:center;margin-top:12px">' +
        '<span class="tag">' + nf(u.points) + ' نقطة</span>' +
        '<span class="tag">' + nf(u.tickets) + ' تذكرة</span>' +
        '<span class="tag">' + nf(u.invites) + ' دعوة</span>' +
      '</div>' +
    '</div>' +

    '<div class="card" style="margin-top:12px">' +
      '<div style="font-weight:600;margin-bottom:6px">كود الدعوة</div>' +
      '<div class="muted" style="margin-bottom:10px">صاحبك يسجل بكودك ويكمّل أول مهمة أو عرض، وتاخد <b style="color:var(--lime)">٥٠٠ نقطة</b>. هو بياخد ١٠٠ تذكرة ترحيب على طول. بحد أقصى ٥ دعوات في اليوم.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch"><input id="refInput" value="' + esc(u.ref) + '" readonly style="flex:1 1 auto;min-width:0;width:100%;background:var(--ink2);border:1px solid var(--line);border-radius:14px;padding:12px 14px;color:var(--txt)">' +
      '<button class="btn ghost" id="copyRef" style="flex:0 0 auto;white-space:nowrap"><svg><use href="#i-copy"/></svg>كوبي</button></div>' +
      '<button class="btn ghost wide" id="shareRef" style="margin-top:10px">ابعت اللينك لصاحبك</button>' +
    '</div>' +

    '<div class="card" style="margin-top:12px">' +
      '<div style="font-weight:600;margin-bottom:8px">قواعد مهمة</div>' +
      '<div class="muted" style="line-height:1.9">• النقاط بتيجي من المهام، وهي اللي بتتحول فلوس.<br>• التذاكر بتيجي من الفيديوهات والألعاب، وتتستخدم جوه التطبيق بس.<br>• السحب على فودافون كاش بعد ٢٤ ساعة من فتح الحساب وبعد أول مهمة.<br>• أي محاولة تلاعب = وقف الحساب.</div>' +
    '</div>' +

    '<button class="btn ghost wide" id="howBtn" style="margin-top:12px">إزاي لعب وهزار بيشتغل؟ (تيكيت ← نقطة ← فلوس)</button>' +
    '<button class="btn ghost wide" id="installBtn" style="margin-top:12px;display:none">ثبّت لعب وهزار على الشاشة</button>' +
    '<button class="btn ghost wide" id="logout" style="margin-top:12px;color:var(--rose)">خروج</button>' +
    '<div class="center muted" style="margin-top:16px;font-size:11px">لعب وهزار — نسخة تجريبية ١.٠</div>';

  $('copyRef').onclick = function () {
    var v = $('refInput').value;
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { toast('اتنسخ'); });
    else { $('refInput').select(); document.execCommand('copy'); toast('اتنسخ'); }
  };
  $('shareRef').onclick = function () {
    var txt = 'جرّب لعب وهزار: ألعاب وتحديات وضحك مع أصحابك. كود الدعوة ' + u.ref;
    if (navigator.share) navigator.share({ text: txt, url: link }).catch(function () {});
    else { navigator.clipboard && navigator.clipboard.writeText(txt + ' ' + link); toast('اللينك اتنسخ'); }
  };
  $('howBtn').onclick = function () { showIntro(0); };
  if (S.installEvt) $('installBtn').style.display = 'block';
  $('installBtn').onclick = function () { if (S.installEvt) S.installEvt.prompt(); };
  $('logout').onclick = function () {
    api('fk_logout', { p_token: S.token }).catch(function () {});
    S.token = null; S.me = null; localStorage.removeItem('fk_tok');
    location.hash = ''; render();
  };
}

function inviteSheet() {
  var u = S.me.user;
  sheet(
    '<div class="sheet-h"><h3>اعزم صاحبك</h3><button class="icon-btn" onclick="__fkClose()"><svg><use href="#i-close"/></svg></button></div>' +
    '<div class="center" style="padding:6px 0 10px"><div style="font-size:40px">🤝</div>' +
    '<div style="font-weight:600;margin-top:8px">كودك: ' + esc(u.ref) + '</div>' +
    '<div class="muted" style="margin-top:6px;line-height:1.8">تاخد <b style="color:var(--lime)">٥٠٠ نقطة</b> بعد ما صاحبك يسجل بكودك ويكمّل أول مهمة أو عرض.<br>صاحبك بياخد ١٠٠ تذكرة ترحيب على طول. بحد أقصى ٥ دعوات في اليوم.<br>عندك ' + nf(u.invites) + ' دعوة اتحسبت لحد دلوقتي.</div></div>' +
    '<button class="btn primary wide" id="iShare">ابعت الكود لصاحبك</button>' +
    '<button class="btn ghost wide" onclick="__fkClose()" style="margin-top:8px">تمام</button>'
  );
  window.__fkClose = closeSheet;
  $('iShare').onclick = function () {
    var link = location.origin + location.pathname + '#/join/' + u.ref;
    var txt = 'جرّب لعب وهزار: ألعاب وتحديات وضحك مع أصحابك. كود الدعوة ' + u.ref;
    if (navigator.share) navigator.share({ text: txt, url: link }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(txt + ' ' + link).then(function () { toast('اللينك اتنسخ'); });
    else toast('كودك: ' + u.ref);
  };
}

/* ---------- app shell behaviour ---------- */
var INAPP = /FakkaApp/i.test(navigator.userAgent);
try { if (INAPP) document.documentElement.classList.add('inapp'); } catch (e) {}

function offlineBanner() {
  var v = $('view');
  if (!v || v.querySelector('.offbar')) return;
  var d = document.createElement('div');
  d.className = 'offbar';
  d.innerHTML = 'مفيش نت دلوقتي — بتشوف آخر بيانات محفوظة. جرّب تحديث أول ما النت يرجع.';
  v.insertBefore(d, v.firstChild);
}

function swUpdate() {
  if (!('serviceWorker' in navigator)) return;
  var hadController = !!navigator.serviceWorker.controller;
  var reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').then(function (reg) {
    try { reg.update(); } catch (e) {}
    setInterval(function () { try { reg.update(); } catch (e) {} }, 15 * 60 * 1000);
  }).catch(function () {});
}

window.addEventListener('offline', function () { if (!S.token) render(); });
window.addEventListener('online', function () { if (S.offline || !S.token) { S.offline = false; if (S.token) loadMe(false); else render(); } });
/* ---------- boot ---------- */
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvt = e; });

function boot() {
  swUpdate();
  if (!location.hash) location.hash = S.token ? '#/home' : '#/auth';
  if (S.token) {
    loadMe(false).then(function () { route(); maybeIntro(); });
    route();
  } else {
    route();
  }
}
window.FK = {
  api: api, sheet: sheet, close: closeSheet, toast: toast, esc: esc, err: err, nf: nf, $: $,
  tok: function () { return S.token; },
  setClose: function (fn) { window.__fkClose = fn || closeSheet; },
  me: function () { return S.me; }
};

boot();
})();
