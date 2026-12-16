(function () {
  'use strict';
  var C = window.CFG, KEY = 'system.v1', S, tab = 'status', flashId = '', AC = null, pend = '', PW = {}, Q = [], showing = false, el = {};

  /* ---------- helpers ---------- */
  function h(tag, a) {
    var e = document.createElement(tag), k, i;
    a = a || {};
    for (k in a) {
      if (k === 'class') e.className = a[k];
      else if (k === 'value') e.value = a[k];
      else if (k.slice(0, 2) === 'on') e[k] = a[k];
      else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]);
    }
    for (i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) {
    var i;
    if (c == null || c === false) return;
    if (c instanceof Array) { for (i = 0; i < c.length; i++) add(e, c[i]); }
    else e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function fmt(n) { return Math.floor(n).toLocaleString(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function K() { var d = new Date(), m = d.getFullYear() + '-' + pad(d.getMonth() + 1); return { d: m + '-' + pad(d.getDate()), m: m, y: '' + d.getFullYear() }; }
  function dayDiff(a, b) { var p = a.split('-'), q = b.split('-'); return Math.round((Date.UTC(q[0], q[1] - 1, q[2]) - Date.UTC(p[0], p[1] - 1, p[2])) / 864e5); }
  function find(a, id) { for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function need(l) { return Math.round(C.level.base * Math.pow(C.level.growth, l - 1)); }
  function sneed(l) { return Math.round(C.skill.base * Math.pow(C.skill.growth, l - 1)); }
  function rankOf(l) { var r = C.ranks[0], i; for (i = 0; i < C.ranks.length; i++) if (l >= C.ranks[i].min) r = C.ranks[i]; return r; }

  /* ---------- data (missing fields are filled in, so older saves never break) ---------- */
  function def() {
    var st = {}, i;
    for (i = 0; i < C.stats.length; i++) st[C.stats[i]] = C.startStat;
    return { lvl: 1, exp: 0, sp: 0, stats: st, skills: [], daily: [], monthly: [], yearly: [], penalty: [], pen: false, skipDay: '', claimDay: '', day: '', month: '', year: '', snd: { on: true, vol: 0.7 } };
  }
  function norm(s) {
    var d = def(), k, i;
    if (s && typeof s === 'object') for (k in s) d[k] = s[k];
    if (!d.stats || typeof d.stats !== 'object') d.stats = def().stats;
    for (i = 0; i < C.stats.length; i++) if (typeof d.stats[C.stats[i]] !== 'number') d.stats[C.stats[i]] = C.startStat;
    ['skills', 'daily', 'monthly', 'yearly', 'penalty'].forEach(function (a) { if (!(d[a] instanceof Array)) d[a] = []; });
    if (!(d.lvl >= 1)) d.lvl = 1;
    if (!(d.exp >= 0)) d.exp = 0;
    if (!(d.sp >= 0)) d.sp = 0;
    if (!d.snd || typeof d.snd !== 'object') d.snd = { on: true, vol: 0.7 };
    if (typeof d.snd.vol !== 'number') d.snd.vol = 0.7;
    d.skills.forEach(function (s) { if (!(s.lvl >= 1)) s.lvl = 1; if (!(s.exp >= 0)) s.exp = 0; });
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- sound (Web Audio, no files) ---------- */
  var SND = {
    tap: [[880, 0, .05, 'square', .4]],
    quest: [[523, 0, .09, 'triangle'], [784, .09, .18, 'triangle']],
    all: [[523, 0, .1, 'triangle'], [659, .1, .1, 'triangle'], [784, .2, .1, 'triangle'], [1047, .3, .35, 'triangle']],
    sp: [[660, 0, .06, 'sine'], [990, .06, .12, 'sine']],
    level: [[392, 0, .12, 'sawtooth', .6], [523, .12, .12, 'sawtooth', .6], [659, .24, .12, 'sawtooth', .6], [784, .36, .5, 'sawtooth', .6]],
    rank: [[330, 0, .15, 'sawtooth', .6], [440, .15, .15, 'sawtooth', .6], [554, .3, .15, 'sawtooth', .6], [659, .45, .15, 'sawtooth', .6], [880, .6, .7, 'square', .5]],
    skill: [[587, 0, .1, 'triangle'], [740, .1, .1, 'triangle'], [880, .2, .3, 'triangle']],
    warn: [[220, 0, .25, 'sawtooth', .7], [196, .3, .25, 'sawtooth', .7], [220, .6, .25, 'sawtooth', .7], [196, .9, .45, 'sawtooth', .7]],
    clear: [[440, 0, .12, 'square', .5], [554, .12, .12, 'square', .5], [659, .24, .12, 'square', .5], [880, .36, .5, 'square', .5]]
  };
  function unlock() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!AC && Ctx) { try { AC = new Ctx(); } catch (e) {} }
    if (AC && AC.state === 'suspended') AC.resume();
    if (pend && AC) { var p = pend; pend = ''; setTimeout(function () { play(p); }, 60); }
  }
  function play(n) {
    if (!AC || !S || !S.snd.on) return;
    var t0 = AC.currentTime + 0.02, v = S.snd.vol;
    SND[n].forEach(function (x) {
      var o = AC.createOscillator(), g = AC.createGain(), s = t0 + x[1];
      o.type = x[3]; o.frequency.value = x[0];
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.3 * v * (x[4] || 1)), s + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, s + x[2]);
      o.connect(g); g.connect(AC.destination);
      o.start(s); o.stop(s + x[2] + 0.05);
    });
  }

  /* ---------- popups, toasts, forms, bars ---------- */
  function popup(title, lines, cls) { Q.push({ t: title, l: lines, c: cls || '' }); if (!showing) nextPop(); }
  function nextPop() {
    var p = Q.shift(), o;
    if (!p) { showing = false; return; }
    showing = true;
    o = h('div', { class: 'ov ' + p.c }, h('div', { class: 'win' }, h('div', { class: 'wt title' }, p.t),
      p.l.map(function (x) { return h('div', { class: 'wl' }, x); }),
      h('button', { class: 'btn', onclick: function () { document.body.removeChild(o); nextPop(); } }, 'OK')));
    document.body.appendChild(o);
  }
  function toast(m) {
    var t = h('div', { class: 'toast' }, m);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2100);
  }
  function form(title, fields, cb) {
    var inputs = {}, o;
    function close() { document.body.removeChild(o); }
    var rows = fields.map(function (f) {
      var e;
      if (f.type === 'select') {
        e = h('select', { class: 'in' }, f.opts.map(function (x) {
          var op = h('option', { value: x[0] }, x[1]);
          if (String(x[0]) === String(f.v)) op.selected = true;
          return op;
        }));
      } else e = h('input', { class: 'in', type: f.type || 'text', value: f.v == null ? '' : f.v });
      inputs[f.k] = e;
      return h('label', { class: 'lb' }, f.l, e);
    });
    o = h('div', { class: 'ov' }, h('div', { class: 'win' }, h('div', { class: 'wt title' }, title), rows,
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost', onclick: close }, 'Cancel'),
        h('button', { class: 'btn', onclick: function () { var v = {}, k; for (k in inputs) v[k] = inputs[k].value; if (cb(v) !== false) close(); } }, 'Save'))));
    document.body.appendChild(o);
  }
  function bar(key, pct, txt) {
    var f = h('div', { class: 'fill', style: 'width:' + (PW[key] || 0) + '%' });
    setTimeout(function () { f.style.width = pct + '%'; }, 40);
    PW[key] = pct;
    return h('div', { class: 'bar' }, f, h('span', { class: 'bt' }, txt));
  }

  /* ---------- progression ---------- */
  function gainExp(n) {
    var from = S.lvl, r0 = rankOf(from).name, i, r1, up;
    if (!(n > 0)) return;
    S.exp += n;
    while (S.exp >= need(S.lvl)) {
      S.exp -= need(S.lvl); S.lvl++;
      for (i = 0; i < C.stats.length; i++) S.stats[C.stats[i]] += C.levelUpStatBonus;
    }
    if (S.lvl > from) {
      r1 = rankOf(S.lvl); up = r1.name !== r0;
      play(up ? 'rank' : 'level');
      popup(up ? 'RANK UP' : 'LEVEL UP', ['LEVEL ' + S.lvl, 'All stats +' + (S.lvl - from) * C.levelUpStatBonus].concat(up ? ['New rank: ' + r1.name] : []), 'lv');
    }
  }
  function skillGain(id, n) {
    var s = find(S.skills, id), from;
    if (!s || !(n > 0)) return;
    from = s.lvl; s.exp += n;
    while (s.exp >= sneed(s.lvl)) { s.exp -= sneed(s.lvl); s.lvl++; }
    if (s.lvl > from) { play('skill'); popup('SKILL LEVEL UP', [s.name, 'Level ' + s.lvl], 'lv'); }
  }
  function spend(n) { if (S.sp < 1) return; S.sp--; S.stats[n]++; play('sp'); save(); render(); }

  /* ---------- day / month / year rollover + penalty ---------- */
  function tick() {
    var k = K(), changed = false, gap, undone, warn = false;
    if (S.pen && !S.penalty.length) S.pen = false;
    if (S.day !== k.d) {
      if (S.day && !S.pen && S.daily.length && S.penalty.length) {
        gap = dayDiff(S.day, k.d);
        undone = S.skipDay !== S.day && S.daily.some(function (q) { return !q.done; });
        if (undone || gap > 1) { S.pen = true; warn = true; S.penalty.forEach(function (q) { q.done = false; }); }
      }
      S.daily.forEach(function (q) { q.done = false; });
      S.day = k.d; changed = true;
    }
    if (S.month !== k.m) { S.monthly.forEach(function (q) { q.done = false; }); S.month = k.m; changed = true; }
    if (S.year !== k.y) { S.yearly.forEach(function (q) { q.done = false; }); S.year = k.y; changed = true; }
    if (changed) save();
    if (warn) {
      if (AC && AC.state === 'running') play('warn'); else pend = 'warn';
      popup('PENALTY ACTIVATED', ['You did not finish all daily quests.', 'Clear the penalty quests to get your dailies back.'], 'bad');
    }
    return changed;
  }

  /* ---------- quest actions ---------- */
  function doneDaily(q) {
    var d = K().d;
    if (q.done || S.pen) return;
    q.done = true; flashId = q.id;
    if (q.sk && q.xp > 0) skillGain(q.sk, q.xp);
    if (S.daily.every(function (x) { return x.done; }) && S.claimDay !== d) {
      S.claimDay = d; S.sp += C.allDaily.sp; play('all');
      popup('ALL DAILY QUESTS COMPLETE', ['+' + C.allDaily.exp + ' EXP', '+' + C.allDaily.sp + ' SP'], 'ok');
      gainExp(C.allDaily.exp);
    } else { play('quest'); toast(q.sk && q.xp > 0 ? '+' + fmt(q.xp) + ' skill EXP' : 'Quest complete'); }
    save(); render();
  }
  function donePen(q) {
    if (q.done || !S.pen) return;
    q.done = true; flashId = q.id;
    if (S.penalty.every(function (x) { return x.done; })) {
      S.pen = false; S.skipDay = K().d; S.sp += C.penalty.sp; play('clear');
      popup('PENALTY CLEARED', ['+' + C.penalty.exp + ' EXP', '+' + C.penalty.sp + ' SP', 'Daily quests return tomorrow.'], 'ok');
      gainExp(C.penalty.exp);
    } else play('quest');
    save(); render();
  }
  function donePeriod(q) {
    if (q.done) return;
    q.done = true; flashId = q.id; play('quest'); toast('+' + fmt(q.xp) + ' EXP');
    gainExp(q.xp); save(); render();
  }
  function delQ(key) {
    return function (q) {
      if (confirm('Delete "' + q.t + '"?')) { S[key].splice(S[key].indexOf(q), 1); save(); render(); }
    };
  }
  function editDaily(q) {
    var sk = [['', 'None']].concat(S.skills.map(function (s) { return [s.id, s.name]; }));
    form(q ? 'Edit daily quest' : 'New daily quest', [
      { k: 't', l: 'Title', v: q && q.t }, { k: 'd', l: 'Description (optional)', v: q && q.d },
      { k: 'sk', l: 'Skill that gains EXP', type: 'select', opts: sk, v: q && q.sk },
      { k: 'xp', l: 'Skill EXP amount', type: 'number', v: q && q.xp }
    ], function (v) {
      var o = q || { id: uid(), done: false };
      if (!v.t.trim()) return false;
      o.t = v.t.trim(); o.d = v.d.trim(); o.sk = v.sk; o.xp = Math.max(0, Math.floor(+v.xp || 0));
      if (!q) S.daily.push(o);
      save(); render();
    });
  }
  function editList(key, q) {
    var xp = key !== 'penalty', f = [{ k: 't', l: 'Title', v: q && q.t }];
    if (xp) f.push({ k: 'xp', l: 'EXP reward', type: 'number', v: q ? q.xp : 100 }); else f.push({ k: 'd', l: 'Description (optional)', v: q && q.d });
    form(q ? 'Edit quest' : 'New quest', f, function (v) {
      var o = q || { id: uid(), done: false };
      if (!v.t.trim()) return false;
      o.t = v.t.trim();
      if (xp) o.xp = Math.max(0, Math.floor(+v.xp || 0)); else o.d = v.d.trim();
      if (!q) S[key].push(o);
      save(); render();
    });
  }
  function skillForm(s) {
    form(s ? 'Rename skill' : 'New skill', [{ k: 'n', l: 'Skill name', v: s && s.name }], function (v) {
      if (!v.n.trim()) return false;
      if (s) s.name = v.n.trim(); else S.skills.push({ id: uid(), name: v.n.trim(), lvl: 1, exp: 0 });
      save(); render();
    });
  }
  function skillExp(s) {
    form('Add EXP to ' + s.name, [{ k: 'x', l: 'EXP amount', type: 'number', v: '' }], function (v) {
      var n = Math.floor(+v.x || 0);
      if (n < 1) return false;
      skillGain(s.id, n); save(); render();
    });
  }
  function delSkill(s) {
    if (!confirm('Delete skill "' + s.name + '"?')) return;
    S.skills.splice(S.skills.indexOf(s), 1);
    S.daily.forEach(function (q) { if (q.sk === s.id) q.sk = ''; });
    save(); render();
  }

  /* ---------- views ---------- */
  function qrow(q, o) {
    return h('div', { class: 'q' + (q.done ? ' done' : '') + (flashId === q.id ? ' flash' : '') },
      o.done ? h('button', { class: 'ck', 'aria-label': 'Complete quest', onclick: function () { o.done(q); } }, q.done ? '\u2713' : '') : h('span', { class: 'dot' }),
      h('div', { class: 'qb' }, h('div', { class: 'qt' }, q.t), q.d ? h('div', { class: 'qd' }, q.d) : null, o.sub ? h('div', { class: 'qs' }, o.sub) : null),
      o.edit ? h('button', { class: 'ib', onclick: function () { o.edit(q); } }, 'Edit') : null,
      o.del ? h('button', { class: 'ib', onclick: function () { o.del(q); } }, 'Del') : null);
  }
  function vStatus() {
    var nd = need(S.lvl);
    return [
      h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'STATUS'),
        h('div', { class: 'lvl' }, h('div', { class: 'qd title' }, 'GENERAL LEVEL'), h('div', { class: 'big title' }, S.lvl)),
        bar('lvl', Math.min(100, S.exp / nd * 100), fmt(S.exp) + ' / ' + fmt(nd))),
      h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'STATS', h('span', { class: 'sp' }, 'SP ' + S.sp)),
        C.stats.map(function (n) {
          return h('div', { class: 'st' }, h('span', { class: 'sn title' }, n), h('span', { class: 'sv' }, S.stats[n]),
            h('button', { class: 'plus', 'aria-label': 'Spend 1 SP on ' + n, disabled: S.sp < 1, onclick: function () { spend(n); } }, '+'));
        })),
      h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'SKILLS'),
        S.skills.length ? S.skills.map(function (s) {
          return h('div', { class: 'sk' }, h('div', { class: 'ph' }, s.name, h('span', null, 'Lv ' + s.lvl)),
            bar('s' + s.id, Math.min(100, s.exp / sneed(s.lvl) * 100), fmt(s.exp) + ' / ' + fmt(sneed(s.lvl))));
        }) : h('div', { class: 'qd' }, 'No skills yet. Create one in the Skills tab.'))
    ];
  }
  function penPanel(locked) {
    var n = S.penalty.filter(function (q) { return q.done; }).length;
    return h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'PENALTY QUESTS', locked ? h('span', null, n + '/' + S.penalty.length) : null),
      h('div', { class: locked ? 'qd warnmsg' : 'qd' }, locked ? 'Daily quests were missed. Clear every penalty quest to restore them: +' + C.penalty.exp + ' EXP, +' + C.penalty.sp + ' SP.' : 'Activate when a day ends with unfinished dailies. Editing is locked while active.'),
      S.penalty.length ? S.penalty.map(function (q) { return qrow(q, locked ? { done: donePen } : { edit: function (x) { editList('penalty', x); }, del: delQ('penalty') }); }) : h('div', { class: 'qd' }, 'No penalty quests yet.'),
      locked ? null : h('button', { class: 'btn', onclick: function () { editList('penalty'); } }, '+ Add penalty quest'));
  }
  function vDaily() {
    var d = K().d, n = S.daily.filter(function (q) { return q.done; }).length;
    if (S.pen) return [penPanel(true)];
    return [
      h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'DAILY QUESTS', h('span', null, n + '/' + S.daily.length)),
        S.skipDay === d ? h('div', { class: 'qd' }, 'Penalty cleared. Daily quests return tomorrow.') : [
          S.daily.length ? S.daily.map(function (q) {
            var sk = find(S.skills, q.sk);
            return qrow(q, { done: doneDaily, edit: editDaily, del: delQ('daily'), sub: sk && q.xp > 0 ? '+' + fmt(q.xp) + ' ' + sk.name + ' EXP' : '' });
          }) : h('div', { class: 'qd' }, 'No daily quests yet.'),
          h('div', { class: 'qd' }, S.claimDay === d ? 'All-quests bonus claimed today.' : 'Finish all: +' + C.allDaily.exp + ' EXP, +' + C.allDaily.sp + ' SP'),
          h('button', { class: 'btn', onclick: function () { editDaily(); } }, '+ Add daily quest')]),
      penPanel(false)
    ];
  }
  function vPeriod(key, title, resets) {
    var L = S[key], n = L.filter(function (q) { return q.done; }).length;
    return [h('div', { class: 'pn' }, h('div', { class: 'ph title' }, title, h('span', null, n + '/' + L.length)),
      h('div', { class: 'qd' }, 'Resets ' + resets + '.'),
      L.length ? L.map(function (q) { return qrow(q, { done: donePeriod, edit: function (x) { editList(key, x); }, del: delQ(key), sub: '+' + fmt(q.xp) + ' EXP' }); }) : h('div', { class: 'qd' }, 'No quests yet.'),
      h('button', { class: 'btn', onclick: function () { editList(key); } }, '+ Add quest'))];
  }
  function vSkills() {
    return [h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'SKILLS'),
      S.skills.length ? S.skills.map(function (s) {
        return h('div', { class: 'sk' }, h('div', { class: 'ph' }, s.name, h('span', null, 'Lv ' + s.lvl)),
          bar('k' + s.id, Math.min(100, s.exp / sneed(s.lvl) * 100), fmt(s.exp) + ' / ' + fmt(sneed(s.lvl))),
          h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: function () { skillExp(s); } }, '+ EXP'),
            h('button', { class: 'btn sm ghost', onclick: function () { skillForm(s); } }, 'Rename'),
            h('button', { class: 'btn sm ghost', onclick: function () { delSkill(s); } }, 'Delete')));
      }) : h('div', { class: 'qd' }, 'No skills yet.'),
      h('button', { class: 'btn', onclick: function () { skillForm(); } }, '+ New skill'))];
  }
  function exportData() {
    var b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }),
      a = h('a', { href: URL.createObjectURL(b), download: 'system-backup-' + K().d + '.json' });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  function importData() {
    var f = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: function () {
      var r = new FileReader();
      r.onload = function () {
        try { var o = JSON.parse(r.result); if (!o || typeof o !== 'object') throw 0; S = norm(o); save(); tick(); render(); toast('Data imported'); }
        catch (e) { popup('IMPORT FAILED', ['That file is not valid System data.'], 'bad'); }
      };
      if (f.files[0]) r.readAsText(f.files[0]);
      document.body.removeChild(f);
    } });
    document.body.appendChild(f); f.click();
  }
  function resetData() {
    if (!confirm('Erase ALL System data? This cannot be undone.')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    S = norm(null); PW = {}; tick(); save(); render();
  }
  function vSettings() {
    return [h('div', { class: 'pn' }, h('div', { class: 'ph title' }, 'SETTINGS'),
      h('div', { class: 'st' }, h('span', null, 'Sound effects'), h('button', { class: 'btn sm', onclick: function () { S.snd.on = !S.snd.on; save(); render(); } }, S.snd.on ? 'ON' : 'OFF')),
      h('label', { class: 'lb' }, 'Volume', h('input', { class: 'rg', type: 'range', min: 0, max: 1, step: 0.05, value: S.snd.vol,
        oninput: function () { S.snd.vol = +this.value; save(); }, onchange: function () { play('tap'); } })),
      h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: exportData }, 'Export'), h('button', { class: 'btn sm', onclick: importData }, 'Import'), h('button', { class: 'btn sm bad', onclick: resetData }, 'Reset')),
      h('div', { class: 'qd' }, 'Export saves a JSON backup. Import replaces everything with a backup file.'))];
  }

  /* ---------- shell ---------- */
  function render() {
    var r = rankOf(S.lvl), top = el.main.scrollTop, views = { status: vStatus, daily: vDaily, monthly: function () { return vPeriod('monthly', 'MONTHLY QUESTS', 'next month'); }, yearly: function () { return vPeriod('yearly', 'YEARLY QUESTS', 'next year'); }, skills: vSkills, settings: vSettings };
    var tabs = [['status', 'Status'], ['daily', S.pen ? 'Penalty' : 'Daily'], ['monthly', 'Monthly'], ['yearly', 'Yearly'], ['skills', 'Skills'], ['settings', 'Settings']];
    document.body.className = S.pen && tab === 'daily' ? 'pen' : '';
    el.badge.className = 'badge title rk' + C.ranks.indexOf(r);
    el.badge.style.setProperty('--rc', r.color);
    el.badge.textContent = r.name;
    el.main.innerHTML = '';
    add(el.main, views[tab]());
    flashId = '';
    el.main.scrollTop = top;
    el.nav.innerHTML = '';
    tabs.forEach(function (t) {
      add(el.nav, h('button', { class: (tab === t[0] ? 'on' : '') + (t[0] === 'daily' && S.pen ? ' warn' : ''), onclick: function () { tab = t[0]; render(); el.main.scrollTop = 0; } }, t[1]));
    });
  }
  function refresh() { if (tick()) render(); }
  function init() {
    try { S = norm(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = norm(null); }
    el.badge = h('div', { class: 'badge title' }); el.main = h('main', { id: 'main' }); el.nav = h('nav', { id: 'nav' });
    add(document.getElementById('app'), [h('header', { id: 'hd' }, h('div', { class: 'brand title' }, 'SYSTEM'), el.badge), el.main, el.nav]);
    tick(); render();
    document.addEventListener('click', unlock, true);
    document.addEventListener('touchend', unlock, true);
    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t.tagName !== 'BUTTON') t = t.parentNode;
      if (t && !/(^| )(ck|plus)( |$)/.test(t.className)) play('tap');
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    setInterval(refresh, 30000);
    if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  init();
})();
