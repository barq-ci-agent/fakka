/* لعب وهزار — العب مع صاحبك: إكس أو أونلاين بكود/ID + إكس أو اتنين على موبايل واحد (أوفلاين) */
(function () {
'use strict';

function FK() { return window.FK; }
function X() { return '<svg><use href="#i-close"/></svg>'; }

var poll = null, CUR = null;

function stopPoll() { if (poll) { clearInterval(poll); poll = null; } }

/* ---------- شاشة البداية ---------- */
function openFriendGame() {
  var f = FK();
  stopPoll(); CUR = null;
  f.sheet(
    '<div class="sheet-h"><h3>العب مع صاحبك</h3><button class="icon-btn" onclick="__fkClose()">' + X() + '</button></div>' +
    '<div class="muted" style="margin-bottom:12px">إكس أو مع صاحبك. اعمل جولة وابعتله الكود، أو ادخل بكود جالك.</div>' +
    '<button class="btn primary wide" id="frNew">اعمل جولة جديدة</button>' +
    '<button class="btn wide" id="frJoin" style="margin-top:8px;background:rgba(255,255,255,.07)">ادخل بكود</button>' +
    '<div class="sec-title" style="margin:18px 2px 8px"><span class="dot"></span>دوّر على صاحبك بالـID</div>' +
    '<div class="row" style="display:flex;align-items:center;justify-content:space-between;padding:10px 2px;margin-top:6px">' +
      '<span class="k">الـID بتاعك</span>' +
      '<span class="v" id="frMyId" style="direction:ltr;font-weight:800;letter-spacing:2px">···</span></div>' +
    '<button class="btn wide" id="frCopyId" style="background:rgba(255,255,255,.07)">انسخ الـID</button>' +
    '<div class="field"><input id="frQ" placeholder="اكتب الـID (٦ أرقام) أو اسم اللاعب" autocomplete="off" autocapitalize="none"></div>' +
    '<button class="btn wide" id="frFind" style="background:rgba(255,255,255,.07)">دوّر</button>' +
    '<div id="frRes" style="margin-top:10px"></div>' +
    '<div id="frMine" style="margin-top:6px"></div>' +
    '<div class="hint" style="margin-top:14px">الجولات مع الأصحاب للتسلية — مفيش تذاكر ولا نقاط فيها.</div>'
  );
  f.setClose();
  f.$('frNew').onclick = function () { newRoom(null); };
  f.$('frJoin').onclick = joinAsk;
  f.$('frFind').onclick = doFind;
  f.$('frQ').onkeydown = function (e) { if (e.key === 'Enter') doFind(); };
  f.api('fk_my_id', { p_token: f.tok() }).then(function (id) {
    var el = f.$('frMyId');
    if (el) el.textContent = id || '···';
    var cp = f.$('frCopyId');
    if (cp) cp.onclick = function () { if (id) copyText(String(id)); };
  }).catch(function () {});
  loadMine();
}

function loadMine() {
  var f = FK();
  f.api('fk_rooms_mine', { p_token: f.tok() }).then(function (r) {
    var box = f.$('frMine');
    if (!box) return;
    var rooms = r || [];
    if (!rooms.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="sec-title" style="margin:16px 2px 8px"><span class="dot"></span>جولاتك</div>' +
      rooms.map(function (x) {
        var t = x.status === 'open' ? 'مستنية حد يدخل' : (x.turn === x.you ? 'دورك' : 'مستني صاحبك');
        return '<button class="row" data-code="' + f.esc(x.code) + '" style="width:100%;text-align:start;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.07)">' +
          '<span class="k">' + f.esc(x.other || 'جولة مفتوحة') + ' · ' + f.esc(x.code) + '</span>' +
          '<span class="v">' + f.esc(t) + '</span></button>';
      }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-code]'), function (b) {
      b.onclick = function () { enterRoom(b.dataset.code); };
    });
  }).catch(function () {});
}

function doFind() {
  var f = FK();
  var q = (f.$('frQ').value || '').trim();
  var box = f.$('frRes');
  if (q.length < 2) { box.innerHTML = '<div class="hint">اكتب الـID كامل (٦ أرقام) أو حرفين على الأقل من اسم اللاعب.</div>'; return; }
  box.innerHTML = '<div class="hint">بندوّر…</div>';
  f.api('fk_player_find', { p_token: f.tok(), p_q: q }).then(function (r) {
    var list = r || [];
    if (!list.length) { box.innerHTML = '<div class="hint">مفيش لاعب بالاسم ده.</div>'; return; }
    box.innerHTML = list.map(function (x) {
      return '<button class="row" data-g="' + f.esc(x.id || x.u) + '" style="width:100%;text-align:start;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.07)">' +
        '<span class="k">' + f.esc(x.u) + ' <small class="muted" style="direction:ltr">' + f.esc(x.id || '') + '</small></span>' +
        '<span class="v">اعزمه</span></button>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-g]'), function (b) {
      b.onclick = function () { newRoom(b.dataset.g); };
    });
  }).catch(function (e) { box.innerHTML = '<div class="hint">' + f.esc(f.err(e)) + '</div>'; });
}

function joinAsk() {
  var f = FK();
  f.sheet(
    '<div class="sheet-h"><h3>ادخل بكود</h3><button class="icon-btn" onclick="__fkClose()">' + X() + '</button></div>' +
    '<div class="field"><input id="frCode" placeholder="الكود (٥ حروف وأرقام)" autocomplete="off" autocapitalize="characters" style="text-align:center;letter-spacing:3px;font-weight:700"></div>' +
    '<button class="btn primary wide" id="frGo">ادخل</button>' +
    '<div class="hint center" id="frErr" style="margin-top:8px"></div>'
  );
  f.setClose();
  f.$('frGo').onclick = function () {
    var code = (f.$('frCode').value || '').trim().toUpperCase();
    if (code.length < 4) { f.$('frErr').textContent = 'الكود ناقص'; return; }
    f.$('frGo').disabled = true;
    f.api('fk_room_join', { p_token: f.tok(), p_code: code }).then(function (st) {
      enterRoom(st.code);
    }).catch(function (e) { f.$('frGo').disabled = false; f.$('frErr').textContent = f.err(e); });
  };
}

function newRoom(withUser) {
  var f = FK();
  f.api('fk_room_new', { p_token: f.tok(), p_with: withUser || null }).then(function (r) {
    if (withUser) enterRoom(r.code);
    else enterRoom(r.code);
  }).catch(function (e) { f.toast(f.err(e)); });
}

/* ---------- غرفة ---------- */
function enterRoom(code) {
  var f = FK();
  CUR = { code: code, st: null, busy: false };
  stopPoll();
  f.sheet('<div class="sheet-h"><h3>إكس أو مع صاحبك</h3><button class="icon-btn" onclick="leaveRoom()">' + X() + '</button></div><div id="frBox"><div class="hint center">بنفتح الجولة…</div></div>');
  f.setClose(leaveRoom);
  /* لو انت الضيف والجولة لسه مفتوحة (دعوة من صاحبك)، اقعد في مكانك على طول */
  f.api('fk_room_state', { p_token: f.tok(), p_code: code }).then(function (st) {
    if (st && st.status === 'open' && st.you && st.you !== 'X') {
      return f.api('fk_room_join', { p_token: f.tok(), p_code: code }).catch(function () {});
    }
  }).catch(function () {}).then(function () { tick(); poll = setInterval(tick, 1600); });
}

function leaveRoom() {
  var f = FK();
  stopPoll();
  var code = CUR && CUR.code;
  CUR = null;
  f.close();
  if (code) f.api('fk_room_leave', { p_token: f.tok(), p_code: code }).catch(function () {});
}

function tick() {
  var f = FK();
  if (!CUR) return;
  f.api('fk_room_state', { p_token: f.tok(), p_code: CUR.code }).then(function (st) {
    if (!CUR) return;
    var was = CUR.st;
    CUR.st = st;
    var box = f.$('frBox');
    if (!box) return;
    if (!was || was.status !== st.status || was.board !== st.board || was.turn !== st.turn) drawRoom(st);
    if (st.status === 'done') stopPoll();
  }).catch(function () {});
}

function drawRoom(st) {
  var f = FK();
  var you = st.you, other = you === 'X' ? st.guest : st.host;
  var box = f.$('frBox');
  if (!box) return;
  var head;
  if (st.status === 'open') {
    head = '<div class="center" style="padding:6px 0 14px">' +
      '<div class="muted">الكود بتاع الجولة</div>' +
      '<div style="font-size:30px;font-weight:800;letter-spacing:6px;direction:ltr;margin:6px 0 8px">' + f.esc(st.code) + '</div>' +
      '<div class="muted">ابعت الكود لصاحبك، أو استنى لحد ما يدخل.</div></div>' +
      '<button class="btn wide" id="frCopy" style="background:rgba(255,255,255,.07)">انسخ الكود</button>';
  } else if (st.status === 'done') {
    var msg = st.winner === 'draw' ? 'تعادل' : (st.winner === you ? 'كسبت! 🎉' : 'خسرت 😅');
    head = '<div class="center" style="padding:4px 0 14px"><div style="font-size:36px">' + (st.winner === you ? '🏆' : st.winner === 'draw' ? '🤝' : '🙂') + '</div>' +
      '<div style="font-size:20px;font-weight:700;margin-top:6px">' + msg + '</div>' +
      '<div class="muted">' + f.esc(st.host) + ' ضد ' + f.esc(st.guest || '') + '</div></div>';
  } else {
    var mine = st.turn === you;
    head = '<div class="qhead"><span>انت ' + you + ' ضد ' + f.esc(other || 'صاحبك') + '</span>' +
      '<span>' + (mine ? 'دورك' : 'دور صاحبك') + '</span></div>';
  }
  box.innerHTML = head +
    '<div class="xogrid" id="frGrid" style="margin-top:10px">' +
      st.board.split('').map(function (c, i) {
        return '<button class="xocell ' + (c === 'X' ? 'x' : c === 'O' ? 'o' : '') + '" data-i="' + i + '">' + (c === '-' ? '' : c) + '</button>';
      }).join('') +
    '</div>' +
    (st.status === 'done'
      ? '<button class="btn primary wide" id="frAgain" style="margin-top:12px">جولة تانية</button>'
      : '') +
    '<div class="hint center" style="margin-top:10px">' + (st.status === 'open' ? 'لما صاحبك يدخل هتبدأ الجولة' : 'الجولات دي للتسلية، مفيش تذاكر فيها') + '</div>';
  if (f.$('frCopy')) f.$('frCopy').onclick = function () { copyText(st.code); };
  if (f.$('frAgain')) f.$('frAgain').onclick = function () { leaveRoom(); openFriendGame(); };
  Array.prototype.forEach.call(box.querySelectorAll('.xocell'), function (b) {
    b.onclick = function () { move(Number(b.dataset.i)); };
  });
}

function copyText(t) {
  var f = FK();
  try {
    var ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    f.toast('اتنسخ: ' + t);
  } catch (e) { f.toast('الكود: ' + t); }
}

function move(i) {
  var f = FK();
  if (!CUR || !CUR.st || CUR.st.status !== 'playing' || CUR.busy) return;
  if (CUR.st.turn !== CUR.st.you) return;
  if (CUR.st.board[i] !== '-') return;
  CUR.busy = true;
  f.api('fk_room_move', { p_token: f.tok(), p_code: CUR.code, p_cell: i }).then(function (st) {
    CUR.busy = false; CUR.st = st; drawRoom(st);
    if (st.status === 'done') stopPoll();
  }).catch(function (e) {
    CUR.busy = false;
    f.toast(f.err(e));
  });
}

/* ---------- إكس أو اتنين على موبايل واحد (أوفلاين) ---------- */
var X2L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function openXO2() {
  var f = FK();
  var b = ['','','','','','','','',''];
  var turn = 'X', done = false, score = { X: 0, O: 0 };

  function win(p) {
    return X2L.some(function (l) { return b[l[0]] === p && b[l[1]] === p && b[l[2]] === p; });
  }
  function draw() {
    f.sheet(
      '<div class="sheet-h"><h3>إكس أو اتنين</h3><button class="icon-btn" onclick="__fkClose()">' + X() + '</button></div>' +
      '<div class="qhead"><span>X ' + score.X + ' — ' + score.O + ' O</span><span>' + (done ? 'خلصت' : 'دور ' + turn) + '</span></div>' +
      '<div class="xogrid" id="x2g" style="margin-top:10px">' +
        b.map(function (c, i) { return '<button class="xocell ' + (c === 'X' ? 'x' : c === 'O' ? 'o' : '') + '" data-i="' + i + '">' + c + '</button>'; }).join('') +
      '</div>' +
      '<div class="hint center" style="margin-top:10px">' + (done ? 'الجولة خلصت' : 'موبايل واحد، دور ورا دور') + '</div>' +
      '<button class="btn primary wide" id="x2new" style="margin-top:10px">جولة جديدة</button>'
    );
    f.setClose();
    f.$('x2new').onclick = function () { b = ['','','','','','','','','']; turn = 'X'; done = false; draw(); };
    Array.prototype.forEach.call(document.querySelectorAll('#x2g .xocell'), function (el) {
      el.onclick = function () {
        var i = Number(el.dataset.i);
        if (done || b[i]) return;
        b[i] = turn;
        if (win(turn)) { score[turn]++; done = true; f.toast(turn + ' كسب الجولة 🎉'); }
        else if (b.every(function (c) { return c; })) { done = true; f.toast('تعادل'); }
        else turn = turn === 'X' ? 'O' : 'X';
        draw();
      };
    });
  }
  draw();
}

window.openFriendGame = openFriendGame;
window.openXO2 = openXO2;
})();
