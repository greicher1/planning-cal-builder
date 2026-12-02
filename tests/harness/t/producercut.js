// producercut -- Producer's Cut 1: one automatic note per episode, "101 Producer's Cut 1 to SPT", 6 working weeks after
// the episode's OWN last shoot day (owner, 19 Nov 2026; PRODUCERS-CUT-PLAN.md, kept local).
//
//   HARNESS_PAGE=/dist/index.html HARNESS_PORT=<private> ./run.sh producercut 600
//
// What it holds:
//   P1   a NEW calendar has it ticked in both views, 6 weeks (R5, R6)
//   P2   the month view shows EVERY episode's note on its due day (R2, R4, R7)
//   P3   the waterfall shows ONLY the first episode's (R9, owner 2 Dec 2026)
//   P4   Tandem days do NOT move it (R3 reversed, owner's picker "Episode's own wrap", 2 Dec 2026): 9/24/27 -> 11/5/27
//   P5   a later episode turned on in the waterfall from its month editor's "Show in waterfall" (picker "Yes, stays on")
//   P6   Save writes producerCut {sheet: [its id]} and no split for it in autoNotesView
//   P7   Load restores the list, and a file without it is the default again (unconditional restore)
//   P8   the card's Waterfall box switches them all, and ticked goes back to the first alone, writing no key
//   P9   the weeks box (4) moves the note, saves {weeks: 4}, and 6 is not written
//   P10  an all-phase hiatus inside the six weeks is not counted
//   P11  a calendar saved without the kind ticked opens with no Producer's Cut note anywhere
// ⚠️ lib.js keeps Final Delivery and Producer's Cut 1 off for every other leg (localhost key 'sptcal.finalDeliveryTest',
// read by newCalendarAutoNotesOn); this leg removes the key below, before the app boots, so it tests the users' default.
//
// THE CALENDAR (synthetic: made-up 2027 dates, no region, so no holidays): 4 episodes x 10 shoot days, Production from
// Mon 9/13/27, so 101 wraps Fri 9/24, 102 Fri 10/8, 103 Fri 10/22, 104 Fri 11/5; due six weeks later, 11/5, 11/19, 12/3
// and 12/17/27 (the default winter break starts 12/20/27, after all four).
try { localStorage.removeItem('sptcal.finalDeliveryTest'); } catch (e) {}
window.__T.memoryIDB();
window.addEventListener('load', function () { (async function () {
  var T = window.__T, out = { test: 'producercut', cases: [] };
  function kase(id, title, pass, extra) {
    var c = { id: id, title: title, pass: pass === true };
    if (extra) Object.keys(extra).forEach(function (k) { c[k] = extra[k]; });
    out.cases.push(c);
  }
  async function step(id, fn) {
    try { await fn(); }
    catch (e) { kase(id, id + ' threw: ' + String(e && e.message || e), false, { ex: String(e && e.stack || e) }); }
  }
  function $(id) { return document.getElementById(id); }
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.from((r || document).querySelectorAll(s)); }
  function txt(e) { return ((e || {}).textContent || '').replace(/\s+/g, ' ').trim(); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // T.set takes an id; these boxes have none (they are never calendar fields), so the same native-setter write here.
  function setEl(e, v) {
    var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    d.set.call(e, v);
    ['input', 'change'].forEach(function (t) { e.dispatchEvent(new Event(t, { bubbles: true })); });
  }
  var PC = / Producer's Cut 1 to SPT /;
  var DUE = { '101': '11/5/27', '102': '11/19/27', '103': '12/3/27', '104': '12/17/27' };
  var DAY = { '101': '2027-11-05', '102': '2027-11-19', '103': '2027-12-03', '104': '2027-12-17' };
  function line(ep, date) { return ep + " Producer's Cut 1 to SPT " + (date || DUE[ep]); }

  async function settle() {
    await T.sleep(700);                                  // past the 500 ms undo debounce
    var last = -1, st = 0;
    await T.until(function () {
      var n = ($('table-wrap') || { innerHTML: '' }).innerHTML.length;
      st = (n === last && n > 0) ? st + 1 : 0; last = n; return st >= 3;
    }, 'the grid to settle', 150, 100);
  }
  async function view(mode) {
    $(mode === 'month' ? 'view-month-btn' : 'view-sheet-btn').click();
    await T.until(function () { return mode === 'month' ? !!q('#table-wrap .mv-daygrid') : !!q('#table-wrap table.sheet-table'); }, 'the ' + mode + ' view', 100, 100);
    await settle();
  }
  async function toMonth(label) {
    if (!q('#table-wrap .mv-daygrid')) await view('month');
    var want = Date.parse('1 ' + label);
    for (var i = 0; i < 60; i++) {
      var my = txt(q('#table-wrap .mv-monthyear'));
      if (my === label) return settle();
      var btn = $(Date.parse('1 ' + my) < want ? 'mv-next' : 'mv-prev');
      if (!btn || btn.disabled) throw new Error('cannot reach ' + label + ' (stuck on ' + my + ')');
      btn.click(); await T.sleep(150);
    }
    throw new Error('never reached ' + label);
  }
  // Every Producer's Cut line in the waterfall's Notes cells, in order.
  async function wfLines() {
    if (!q('#table-wrap table.sheet-table')) await view('sheet');
    var r = [];
    qa('#table-wrap td.sheet-note-cell').forEach(function (td) {
      ((td.querySelector('.cell-body') || td).innerText || '').split('\n').forEach(function (l) {
        l = l.trim(); if (PC.test(l)) r.push(l);
      });
    });
    return r;
  }
  // Every Producer's Cut block in the month view from Sep 2027 to Jan 2028, as "text@day".
  var MONTHS = ['September 2027', 'October 2027', 'November 2027', 'December 2027', 'January 2028'];
  async function mvLines() {
    var r = [];
    for (var i = 0; i < MONTHS.length; i++) {
      await toMonth(MONTHS[i]);
      qa('#table-wrap .mv-note-block[data-note-kind="wf"]').forEach(function (b) {
        if (PC.test(txt(b) + ' ')) r.push(txt(b) + '@' + b.getAttribute('data-note-day'));
      });
    }
    await view('sheet');
    return r.filter(function (x, j) { return r.indexOf(x) === j; });   // a day seen from two months' pages once
  }
  var ALL_MV = ['101', '102', '103', '104'].map(function (e) { return line(e) + '@' + DAY[e]; });
  function box(view) { return q('input[data-autonote="producerCut1"][data-view="' + view + '"]'); }
  async function boxes() {
    await T.openSettings('prefs'); await T.sleep(200);
    var s = box('sheet'), m = box('month'), w = q('.autonote-pc-weeks-in');
    var r = { sheet: s ? s.checked : null, month: m ? m.checked : null, weeks: w ? w.value : null };
    await T.closeSettings();
    return r;
  }
  async function clickBox(view) {
    await T.openSettings('prefs'); await T.sleep(200);
    box(view).click();
    await T.closeSettings(); await settle();
  }
  async function setWeeks(n) {
    await T.openSettings('prefs'); await T.sleep(200);
    var w = q('.autonote-pc-weeks-in'); setEl(w, String(n));
    await T.closeSettings(); await settle();
  }
  async function openMv(day, re) {
    var find = function () { return qa('#table-wrap .mv-note-block[data-note-kind="wf"][data-note-day="' + day + '"]').filter(function (b) { return re.test(txt(b)); })[0] || null; };
    var b = find(); if (!b) throw new Error('no block matching ' + re + ' on ' + day);
    b.scrollIntoView({ block: 'center' }); await T.sleep(100);
    b = find();
    b.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, button: 0, detail: 2 }));
    await T.until(function () { return !!$('mv-note-pop'); }, 'the month note editor', 40, 50);
    return $('mv-note-pop');
  }
  async function commitMv(pop) {
    var ta = q('textarea', pop);
    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle();
  }

  // ---- Save and Load through the real controls ------------------------------------------------------------------
  var written = [];
  var saveHandle = { name: 'producercut.sptcal', kind: 'file',
    queryPermission: async function () { return 'granted'; }, requestPermission: async function () { return 'granted'; },
    isSameEntry: async function (o) { return o === saveHandle; },
    getFile: async function () { return new File([written.length ? written[written.length - 1] : ''], 'producercut.sptcal', { lastModified: 1 }); },
    createWritable: async function () { var parts = []; return { write: async function (c) { parts.push(typeof c === 'string' ? c : await c.text()); }, close: async function () { written.push(parts.join('')); } }; } };
  async function save() {
    var n = written.length;
    window.showSaveFilePicker = async function () { return saveHandle; };
    await T.until(function () { return !$('save-file-btn').disabled; }, 'the Save button', 60, 100);
    $('save-file-btn').click();
    await T.until(function () { return written.length > n; }, 'the Save write', 100, 100);
    await T.sleep(300);
    var w = written[written.length - 1];
    return JSON.parse(typeof w === 'string' ? w : w.text);
  }
  var loads = 0;
  function menuLabel() { return (($('file-menu-label') || {}).textContent || '').trim(); }
  async function load(obj) {
    var stem = 'producercut-load-' + (++loads), name = stem + '.sptcal';
    var p = T.openViaFakePicker('/x.sptcal', name, { text: JSON.stringify(obj), writes: written });
    for (var i = 0; i < 40; i++) { await T.sleep(100); if (T.clickModalButton('Load') || menuLabel().indexOf(stem) !== -1) break; }
    await p;
    await T.until(function () { return menuLabel().indexOf(stem) !== -1; }, 'the loaded file\'s name in the file menu', 100, 100);
    await settle();
  }
  function pcView(snap) {   // the file's autoNotesView entries for Producer's Cut units
    var v = snap.autoNotesView || {};
    return Object.keys(v).filter(function (k) { return /^producerCut1-/.test(k); });
  }

  try {
    await T.appReady();
    T.set('show-title', 'Producer Cut Test');
    T.set('season-num', $('season-num').options[1].value);
    T.set('num-episodes', '4'); T.set('shoot-days-per-ep', '10');
    T.set('start-production', '2027-09-13');
    T.set('start-post', '2028-01-10'); T.set('weeks-post', '12');
    await settle();

    await step('P1', async function () {
      var b = await boxes();
      kase('P1', 'a new calendar has Producer\'s Cut 1 ticked in the waterfall and the month view, 6 weeks',
           b.sheet === true && b.month === true && b.weeks === '6', b);
    });

    await step('P2', async function () {
      var m = await mvLines();
      kase('P2', 'the month view shows every episode\'s note, six weeks after its own wrap, on its due day',
           same(m, ALL_MV), { got: m, want: ALL_MV });
    });

    await step('P3', async function () {
      var w = await wfLines();
      kase('P3', 'the waterfall shows ONLY the first episode\'s note by default (R9)',
           same(w, [line('101')]), { got: w });
    });

    await step('P4', async function () {
      var tin = q('.si-tandem-in'); if (!tin) throw new Error('no Tandem days box');
      setEl(tin, '2'); await settle();
      var w = await wfLines(), m = await mvLines();
      setEl(tin, ''); await settle();
      kase('P4', 'two Tandem days on every episode do not move the notes: 101 wrapping Fri 9/24/27 is still due 11/5/27 (R3 reversed)',
           same(w, [line('101')]) && m.indexOf(line('101') + '@' + DAY['101']) !== -1 && m.indexOf(line('103') + '@' + DAY['103']) !== -1,
           { wf: w, mv: m });
    });

    var savedOn;
    await step('P5', async function () {
      await toMonth('November 2027');
      var pop1 = await openMv(DAY['101'], /^101 Producer/);
      var cb1 = q('.note-view-cb', pop1), first = cb1 ? cb1.checked : null;
      q('textarea', pop1).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await T.until(function () { return !$('mv-note-pop'); }, 'the editor to close', 40, 50);
      await toMonth('December 2027');
      var pop = await openMv(DAY['103'], /^103 Producer/);
      var cb = q('.note-view-cb', pop), before = cb ? cb.checked : null;
      if (!cb) throw new Error('no Show in waterfall switch on 103\'s note');
      cb.click();
      await commitMv(pop);
      var w = await wfLines(), m = await mvLines();
      kase('P5', '103\'s month editor has "Show in waterfall" (off; 101\'s is on); turned on, 103 joins 101 in the waterfall and the month view keeps all four',
           first === true && before === false && same(w, [line('101'), line('103')]) && same(m, ALL_MV),
           { first: first, before: before, wf: w, mv: m });
    });

    await step('P6', async function () {
      savedOn = await save();
      var pc = savedOn.producerCut;
      kase('P6', 'Save writes producerCut {sheet: [103\'s id]}, the kind in autoNotesOn, and no Producer\'s Cut split in autoNotesView',
           !!pc && same(Object.keys(pc), ['sheet']) && Array.isArray(pc.sheet) && pc.sheet.length === 1 &&
           !!(savedOn.autoNotesOn && savedOn.autoNotesOn.producerCut1) && pcView(savedOn).length === 0,
           { producerCut: pc, autoNotesOn: savedOn.autoNotesOn, view: savedOn.autoNotesView });
    });

    await step('P7', async function () {
      var bare = JSON.parse(JSON.stringify(savedOn)); delete bare.producerCut;
      await load(bare);
      var w1 = await wfLines();
      await load(savedOn);
      var w2 = await wfLines();
      kase('P7', 'a file without producerCut.sheet opens with 101 alone (not the last file\'s 103); the saved file opens with 101 and 103',
           same(w1, [line('101')]) && same(w2, [line('101'), line('103')]), { bare: w1, saved: w2 });
    });

    await step('P8', async function () {
      await clickBox('sheet');
      var off = await wfLines(), mOff = await mvLines(), bOff = await boxes();
      await clickBox('sheet');
      var on = await wfLines(), bOn = await boxes(), s = await save();
      kase('P8', 'the card\'s Waterfall box off takes every note out of the waterfall (the month keeps all four); ticked again, 101 alone, and no producerCut key is written',
           same(off, []) && same(mOff, ALL_MV) && bOff.sheet === false && bOff.month === true &&
           same(on, [line('101')]) && bOn.sheet === true && !('producerCut' in s) && pcView(s).length === 0,
           { off: off, mOff: mOff, on: on, boxesOff: bOff, boxesOn: bOn, producerCut: s.producerCut, view: s.autoNotesView });
    });

    await step('P9', async function () {
      await setWeeks(4);
      var w = await wfLines(), s = await save();
      await setWeeks(6);
      var back = await wfLines(), s6 = await save();
      kase('P9', 'the weeks box at 4 puts 101 on Fri 10/22/27 and saves producerCut {weeks: 4}; back at 6, 11/5/27 and no key',
           same(w, [line('101', '10/22/27')]) && same(s.producerCut, { weeks: 4 }) &&
           same(back, [line('101')]) && !('producerCut' in s6),
           { at4: w, key4: s.producerCut, at6: back, key6: s6.producerCut });
    });

    await step('P10', async function () {
      T.addHiatus('2027-10-11', 1);
      await settle();
      var w = await wfLines();
      kase('P10', 'an all-phase hiatus inside 101\'s six weeks (week of 10/11/27) is not counted: due Fri 11/12/27',
           same(w, [line('101', '11/12/27')]), { got: w });
    });

    await step('P11', async function () {
      var old = JSON.parse(JSON.stringify(savedOn));
      delete old.autoNotesOn.producerCut1; delete old.producerCut;
      await save();   // P10's hiatus left the calendar unsaved; saved, Load opens without asking
      await load(old);
      var w = await wfLines(), m = await mvLines(), b = await boxes();
      kase('P11', 'a calendar saved without the kind ticked (every file before it) opens with no Producer\'s Cut note anywhere, both boxes off',
           same(w, []) && same(m, []) && b.sheet === false && b.month === false, { wf: w, mv: m, boxes: b });
    });
  } catch (e) {
    kase('X', 'threw: ' + String(e && e.message || e), false, { ex: String(e && e.stack || e) });
  }
  T.done(out);
})(); });
