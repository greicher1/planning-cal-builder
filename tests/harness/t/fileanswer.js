// fileanswer -- a recent calendar whose file Chrome never answers for (owner, 2 Dec 2026: "add the dialogue when chrome
// doesnt respond", "do it in 5 seconds"). On the owner's Mac, Chrome's file access had wedged: queryPermission() and
// getFile() on every stored file link never settled, so a click on a recent calendar did nothing at all, for ever.
//
//   HARNESS_PAGE=/dist/index.html ./run.sh fileanswer 120
//
// The handles are fakes in the leg's in-memory IndexedDB (as startrecents.js), each failing one way:
//   F1  the last calendar's card, Chrome never answering the PERMISSION question: after 5 s (not before 4) the app says
//       "Chrome didn't respond" naming the file, and nothing loads
//   F2  a row in "Other recent calendars", permission granted but the file READ never answering: the same message
//   F3  an answer that arrives AFTER the 5 s (7 s, then a good read): ignored, nothing loads behind the message
//   F4  the files that hung are still in the recent list (one more try after restarting Chrome must find them)
//   F5  a file Chrome answers for at once still loads (the time limit stops nothing that works)
//   F6  the File menu's own recent list takes the same path: a hung file there says so too
//   E0  0 console errors
window.__T.memoryIDB();
(function seed(){
  var x = new XMLHttpRequest();                      // synchronous: this must land before boot
  x.open('GET', '/tests/fixtures/show-a.sptcal', false); x.send();
  var text = x.responseText;
  var never = function () { return new Promise(function () {}); };
  function handle(name, how){
    var h = {name: name, kind: 'file', reads: 0, asked: 0,
      queryPermission: function(){ h.asked++;
        if (how === 'hangPermission') return never();
        if (how === 'late') return new Promise(function (r) { setTimeout(function () { r('granted'); }, 7000); });
        return Promise.resolve('granted'); },
      requestPermission: async function(){ return 'granted'; },
      isSameEntry: async function(o){ return o === h; },
      getFile: function(){
        if (how === 'hangRead') return never();
        h.reads++; return Promise.resolve(new File([text], name, {lastModified: 1700000000000})); }};
    return h;
  }
  var now = Date.now();
  var spec = [['Hung Permission.sptcal', 'hangPermission'], ['Hung Read.sptcal', 'hangRead'],
              ['Late Answer.sptcal', 'late'], ['Good Plan.sptcal', 'ok']];
  window.__SEED = spec.map(function (s, i) { return {id: 'r' + i, handle: handle(s[0], s[1]), name: s[0], savedAt: now - (i + 1) * 60000}; });
  window.__MEMIDB['spt-planning-cal'] = {handles: new Map([['recentFiles', window.__SEED.slice()]])};
})();
window.addEventListener('load', function () { (async function () {
  var T = window.__T, out = { test: 'fileanswer', cases: [], observed: {} };
  var S = window.__SEED;
  function kase(id, title, pass, extra) {
    var c = { id: id, title: title, pass: pass === true };
    if (extra) Object.keys(extra).forEach(function (k) { c[k] = extra[k]; });
    out.cases.push(c);
    var r = document.getElementById('R');
    if (r) r.textContent = 'pending after ' + id + ' ' + JSON.stringify(out.cases.map(function (x) { return x.id + ':' + x.pass; }));
  }
  function q(s, root) { return (root || document).querySelector(s); }
  function txt(e) { return ((e && e.textContent) || '').replace(/\s+/g, ' ').trim(); }
  function label() { return txt(q('#file-menu-label')); }
  function modal() { var m = q('.mantine-Modal-content'); return m ? txt(m) : ''; }
  function closeModal() { if (q('.mantine-Modal-content')) T.clickModalButton('OK'); }
  // Clicks a recent calendar and times how long the message takes; nothing else may load meanwhile.
  async function clickAndTime(el) {
    var t0 = performance.now(), early = '';
    if (el) el.click();
    await T.until(function () {
      if (!early && performance.now() - t0 < 4000 && modal()) early = modal();
      return /Chrome didn.t respond/.test(modal());
    }, 'the message', 120, 100).catch(function () {});
    return { ms: Math.round(performance.now() - t0), early: early, text: modal(), label: label() };
  }
  function said(r, name) {
    return /^Chrome didn.t respond/.test(r.text) && r.text.indexOf('“' + name + '”') !== -1 &&
           /restarting Chrome fixes it/.test(r.text) && /reopen SPTCal and try again/.test(r.text);
  }

  try {
    await T.until(function () { return !!q('.start-recents .sr-hero'); }, 'the start list', 100, 100);

    var f1 = await clickAndTime(q('.start-recents .sr-hero[data-id="r0"]'));
    kase('F1', 'Chrome never answering the permission question: after 5 s, "Chrome didn’t respond" naming the file; nothing loads',
         said(f1, S[0].name) && !f1.early && f1.ms >= 4900 && f1.ms < 9000 && /Untitled/.test(f1.label) && S[0].handle.asked === 1,
         { observed: f1 });
    closeModal(); await T.sleep(300);

    var f2 = await clickAndTime(q('.start-recents .sr-row[data-id="r1"]'));
    kase('F2', 'permission granted but the file read never answering: the same message, nothing loads',
         said(f2, S[1].name) && !f2.early && f2.ms >= 4900 && /Untitled/.test(f2.label),
         { observed: f2 });
    closeModal(); await T.sleep(300);

    var f3 = await clickAndTime(q('.start-recents .sr-row[data-id="r2"]'));
    closeModal();
    await T.sleep(3500);   // the late answer (7 s) has now arrived
    kase('F3', 'an answer arriving after the 5 s is ignored: the message, and nothing loads behind it',
         said(f3, S[2].name) && /Untitled/.test(label()) && S[2].handle.reads === 0 && !modal(),
         { observed: { first: f3, labelAfter: label(), reads: S[2].handle.reads } });

    var ids = Array.prototype.map.call(document.querySelectorAll('.start-recents [data-id]'), function (e) { return e.getAttribute('data-id'); });
    kase('F4', 'the files that hung stay in the recent list', ['r0', 'r1', 'r2', 'r3'].every(function (id) { return ids.indexOf(id) !== -1; }),
         { observed: ids });

    var good = q('.start-recents .sr-row[data-id="r3"]');
    var t5 = performance.now();
    if (good) good.click();
    await T.until(function () { return label().indexOf('Good Plan') !== -1; }, 'Good Plan to load', 60, 100).catch(function () {});
    kase('F5', 'a file Chrome answers for at once still loads, with no message',
         label().indexOf('Good Plan') !== -1 && !modal() && performance.now() - t5 < 4000,
         { observed: { label: label(), ms: Math.round(performance.now() - t5), modal: modal() } });

    // The File menu's recent list: open it, click the hung file.
    var btn = q('#file-menu-label');
    if (btn && btn.closest('button')) btn.closest('button').click();
    await T.until(function () { return !!q('#file-menu .file-menu-item[data-id="r1"]'); }, 'the File menu', 40, 100).catch(function () {});
    var f6 = await clickAndTime(q('#file-menu .file-menu-item[data-id="r1"]'));
    kase('F6', 'the File menu’s recent list says so too, and the calendar on screen stays',
         said(f6, S[1].name) && f6.label.indexOf('Good Plan') !== -1, { observed: f6 });
    closeModal(); await T.sleep(300);

    var errs = (T.appHealth().errors || []);
    kase('E0', '0 console errors', errs.length === 0, { errors: errs.slice(0, 5) });
  } catch (e) {
    kase('EX', 'the leg threw', false, { observed: String(e && e.stack || e) });
  }
  T.done(out);
})(); });
