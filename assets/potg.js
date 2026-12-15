/* Play of the Game side challenge: a button on the right edge of every mode page.
   Tapping it opens a hero picker; the pick is saved for the player who is selected in that mode.
   A page tells the widget who is selected by defining window.POTG_CONTEXT = function () { return { player, mode, variant }; }.
   Needs supabase-js and assets/heroes.js on the page. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://dwsieddjvldzurosjdpp.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_SREC_XokfKppXeP7rTgnMQ_-2ZyEXMp';
  var PLAYERS = [{ id: 'lukas', name: 'Lukas' }, { id: 'philipp', name: 'Philipp' }, { id: 'daniel', name: 'Daniel' }];
  var CLASSES = [['tank', 'Tank'], ['damage', 'Damage'], ['support', 'Support']];
  var LAST_KEY = 'potg-last-player';
  var D = window.HERO_DATA;
  if (!D || !window.supabase || typeof window.supabase.createClient !== 'function') return;
  var HEROES = D.heroes, IMG = D.images, BY = {};
  HEROES.forEach(function (h) { BY[h.id] = h; });
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pname(id) { var p = PLAYERS.filter(function (x) { return x.id === id; })[0]; return p ? p.name : id; }
  function isPlayer(id) { return PLAYERS.some(function (p) { return p.id === id; }); }
  function context() {
    var c = {};
    try { c = (typeof window.POTG_CONTEXT === 'function' ? window.POTG_CONTEXT() : null) || {}; } catch (e) { c = {}; }
    return c;
  }

  var STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';

  var css = '' +
    '.potg-fab { position: fixed; right: 0; top: 50%; transform: translateY(-50%); z-index: 40; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 7px; border: 1px solid var(--accent-fill, #f5a524); border-right: 0; border-radius: 10px 0 0 10px; background: var(--accent-fill, #f5a524); color: var(--on-accent, #1a1203); cursor: pointer; box-shadow: -2px 4px 16px rgba(0,0,0,.25); font: 700 14px/1 var(--f-display, "Barlow Condensed", sans-serif); letter-spacing: .08em; }' +
    '.potg-fab svg { width: 18px; height: 18px; }' +
    '.potg-fab span { writing-mode: vertical-rl; transform: rotate(180deg); text-transform: uppercase; }' +
    '.potg-fab:hover { filter: brightness(1.06); }' +
    '.potg-scrim { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; padding: 12px; background: rgba(5, 8, 14, 0.62); }' +
    '.potg-dlg { width: 100%; max-width: 640px; max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px); display: flex; flex-direction: column; border-radius: 12px; background: var(--surface, #fff); color: var(--fg, #121826); border: 1px solid var(--line, #cdd3dd); box-shadow: 0 20px 60px rgba(0,0,0,.4); overflow: hidden; }' +
    '.potg-head { padding: 16px 18px 12px; display: grid; gap: 10px; border-bottom: 1px solid var(--line, #cdd3dd); }' +
    '.potg-head h2 { margin: 0; font: 700 28px/1 var(--f-display, sans-serif); letter-spacing: .03em; text-transform: uppercase; display: flex; justify-content: space-between; align-items: center; gap: 10px; }' +
    '.potg-x { background: none; border: 0; color: var(--muted, #566074); font-size: 26px; line-height: 1; cursor: pointer; padding: 0 4px; }' +
    '.potg-who { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; color: var(--muted, #566074); }' +
    '.potg-who button { padding: 6px 12px; border-radius: 99px; border: 1px solid var(--line, #cdd3dd); background: transparent; color: var(--fg, #121826); font: 600 14px var(--f-body, sans-serif); cursor: pointer; }' +
    '.potg-who button[aria-pressed="true"] { background: var(--accent-fill, #f5a524); border-color: var(--accent-fill, #f5a524); color: var(--on-accent, #1a1203); }' +
    '.potg-find { width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid var(--line, #cdd3dd); background: var(--bg, #eceff3); color: var(--fg, #121826); font: 15px var(--f-body, sans-serif); }' +
    '.potg-body { overflow-y: auto; padding: 4px 18px 18px; }' +
    '.potg-cls h3 { margin: 14px 0 8px; font: 700 18px/1 var(--f-display, sans-serif); letter-spacing: .04em; text-transform: uppercase; color: var(--c); }' +
    '.potg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }' +
    '.potg-hero { position: relative; aspect-ratio: 1; border: 0; padding: 0; border-radius: 8px; overflow: hidden; cursor: pointer; background: linear-gradient(155deg, color-mix(in srgb, var(--c) 88%, #fff), color-mix(in srgb, var(--c) 58%, #000)); }' +
    '.potg-hero img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }' +
    '.potg-hero .n { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 2px 4px; font-size: 11px; font-weight: 600; line-height: 1.1; color: #fff; text-align: center; background: linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,.75)); overflow-wrap: anywhere; }' +
    '.potg-hero .c { position: absolute; top: 4px; right: 4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 99px; background: #fff; color: #121826; font: 700 13px/20px var(--f-display, sans-serif); text-align: center; }' +
    '.potg-hero .c.new { background: var(--accent-fill, #f5a524); color: #1a1203; }' +
    '.potg-hero:hover, .potg-hero:focus-visible { box-shadow: 0 0 0 2px var(--bg, #fff), 0 0 0 4px var(--c); }' +
    '.potg-hero:disabled { opacity: .5; cursor: default; }' +
    '.potg-tile { position: relative; }' +
    '.potg-tile .potg-hero { width: 100%; }' +
    '.potg-minus { position: absolute; top: 4px; left: 4px; width: 24px; height: 24px; border-radius: 50%; border: 0; padding: 0; background: rgba(0,0,0,.72); color: #fff; font: 700 18px/24px var(--f-body, sans-serif); cursor: pointer; z-index: 1; }' +
    '.potg-minus:hover, .potg-minus:focus-visible { background: var(--danger, #c0262d); }' +
    '.potg-minus:disabled { opacity: .5; cursor: default; }' +
    '.potg-note { margin: 10px 0 0; font-size: 13px; color: var(--muted, #566074); }' +
    '.potg-toast { position: fixed; left: 50%; transform: translateX(-50%); z-index: 80; bottom: calc(18px + env(safe-area-inset-bottom, 0px)); max-width: calc(100% - 32px); padding: 10px 16px; border-radius: 8px; background: var(--fg, #121826); color: var(--bg, #fff); font: 500 14px var(--f-body, sans-serif); display: flex; gap: 14px; align-items: center; }' +
    '.potg-toast button { background: none; border: 0; color: var(--accent-fill, #f5a524); font-weight: 700; cursor: pointer; font-size: 14px; }' +
    '@media (max-width: 560px) { .potg-fab { top: auto; bottom: calc(84px + env(safe-area-inset-bottom, 0px)); transform: none; } }';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'potg-fab';
  fab.setAttribute('aria-label', 'Log a Play of the Game');
  fab.title = 'Got Play of the Game? Log it here.';
  fab.innerHTML = STAR + '<span>POTG</span>';
  document.body.appendChild(fab);

  var scrim = document.createElement('div');
  scrim.className = 'potg-scrim'; scrim.hidden = true;
  scrim.innerHTML = '<div class="potg-dlg" role="dialog" aria-modal="true" aria-labelledby="potgTitle">' +
    '<div class="potg-head"><h2 id="potgTitle"><span>Play of the Game</span><button type="button" class="potg-x" aria-label="Close">&times;</button></h2>' +
    '<div class="potg-who" role="group" aria-label="Player"><span>For</span>' + PLAYERS.map(function (p) { return '<button type="button" data-pid="' + p.id + '" aria-pressed="false">' + p.name + '</button>'; }).join('') + '</div>' +
    '<input class="potg-find" type="search" placeholder="Find a hero" aria-label="Find a hero" autocomplete="off"></div>' +
    '<div class="potg-body"><div class="potg-list"></div><p class="potg-note"></p></div></div>';
  document.body.appendChild(scrim);
  var listEl = scrim.querySelector('.potg-list'), findEl = scrim.querySelector('.potg-find'), noteEl = scrim.querySelector('.potg-note');

  var toastEl = document.createElement('div');
  toastEl.className = 'potg-toast'; toastEl.setAttribute('role', 'status'); toastEl.hidden = true;
  document.body.appendChild(toastEl);
  var toastTimer = null;
  function toast(msg, undo) {
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button">Undo</button>' : '');
    toastEl.hidden = false;
    if (undo) toastEl.querySelector('button').addEventListener('click', function () { toastEl.hidden = true; undo(); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, undo ? 6000 : 2800);
  }

  var cur = { player: null, mode: null, variant: null, counts: {}, busy: false, lastFocus: null };

  function paintWho() {
    Array.prototype.forEach.call(scrim.querySelectorAll('[data-pid]'), function (b) { b.setAttribute('aria-pressed', b.dataset.pid === cur.player ? 'true' : 'false'); });
  }
  function paintList() {
    var q = findEl.value.trim().toLowerCase();
    var html = CLASSES.map(function (c) {
      var list = HEROES.filter(function (h) { return h.cls === c[0] && (!q || h.name.toLowerCase().indexOf(q) >= 0); });
      if (!list.length) return '';
      return '<section class="potg-cls" style="--c: var(--' + c[0] + ')"><h3>' + c[1] + '</h3><div class="potg-grid">' + list.map(function (h) {
        var n = cur.counts[h.id] || 0;
        return '<div class="potg-tile"><button type="button" class="potg-hero" data-hero="' + h.id + '"' + (cur.busy ? ' disabled' : '') + ' aria-label="Add one on ' + esc(h.name) + (n ? ', ' + n + ' so far' : ', first one') + '">' +
          (IMG[h.id] ? '<img src="' + IMG[h.id] + '" alt="">' : '') +
          '<span class="c' + (n ? '' : ' new') + '">' + (n ? n : 'new') + '</span><span class="n">' + esc(h.name) + '</span></button>' +
          (n ? '<button type="button" class="potg-minus" data-minus="' + h.id + '"' + (cur.busy ? ' disabled' : '') + ' aria-label="Remove one on ' + esc(h.name) + '" title="Remove one">&minus;</button>' : '') + '</div>';
      }).join('') + '</div></section>';
    }).join('');
    listEl.innerHTML = html || '<p class="potg-note">No hero found.</p>';
    var done = HEROES.filter(function (h) { return cur.counts[h.id] > 0; }).length;
    var total = Object.keys(cur.counts).reduce(function (s, k) { return s + cur.counts[k]; }, 0);
    noteEl.textContent = pname(cur.player) + ' has ' + total + ' Play' + (total === 1 ? '' : 's') + ' of the Game on ' + done + ' of ' + HEROES.length + ' heroes. Tap a hero to add one, or \u2212 to take back one logged by mistake.';
  }
  function loadCounts() {
    var pid = cur.player;
    cur.counts = {}; paintList();
    sb.from('potg').select('hero').eq('player', pid).then(function (res) {
      if (pid !== cur.player || res.error) return;
      var m = {}; (res.data || []).forEach(function (r) { m[r.hero] = (m[r.hero] || 0) + 1; });
      cur.counts = m; paintList();
    });
  }
  function choose(pid) {
    cur.player = pid;
    try { localStorage.setItem(LAST_KEY, pid); } catch (e) { /* ignore */ }
    paintWho(); loadCounts();
  }
  function open() {
    var c = context(), pid = isPlayer(c.player) ? c.player : null;
    if (!pid) { try { pid = localStorage.getItem(LAST_KEY); } catch (e) { pid = null; } }
    if (!isPlayer(pid)) pid = PLAYERS[0].id;
    cur.mode = c.mode || null; cur.variant = c.variant || null;
    cur.lastFocus = document.activeElement;
    findEl.value = '';
    scrim.hidden = false;
    choose(pid);
    scrim.querySelector('[aria-pressed="true"]').focus();
  }
  function close() {
    scrim.hidden = true;
    if (cur.lastFocus && cur.lastFocus.focus) cur.lastFocus.focus();
  }
  function notify() { try { window.dispatchEvent(new CustomEvent('potg-change')); } catch (e) { /* ignore */ } }
  function save(hid) {
    if (cur.busy || !BY[hid]) return;
    var pid = cur.player, first = !(cur.counts[hid] > 0);
    cur.busy = true; paintList();
    sb.from('potg').insert({ player: pid, hero: hid, mode: cur.mode, variant: cur.variant }).select('id').single().then(function (res) {
      cur.busy = false;
      if (res.error) { paintList(); toast('Could not save the Play of the Game. Please try again.'); return; }
      close(); notify();
      var id = res.data && res.data.id;
      toast('Play of the Game for ' + pname(pid) + ' on ' + BY[hid].name + (first ? ', a new hero!' : '') , id ? function () {
        sb.from('potg').delete().eq('id', id).then(function (r2) { toast(r2.error ? 'Could not undo. Remove it on the Play of the Game page.' : 'Removed again.'); notify(); });
      } : null);
    }, function () { cur.busy = false; paintList(); toast('Could not save the Play of the Game. Please try again.'); });
  }

  /* Take back one logged by mistake: deletes this player's newest POTG on that hero. */
  function remove(hid) {
    if (cur.busy || !BY[hid] || !(cur.counts[hid] > 0)) return;
    var pid = cur.player;
    cur.busy = true; paintList();
    sb.from('potg').select('id').eq('player', pid).eq('hero', hid).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).then(function (res) {
      var row = res.data && res.data[0];
      if (res.error || !row) { cur.busy = false; paintList(); toast(res.error ? 'Could not remove it. Please try again.' : 'Nothing to remove.'); if (!res.error) loadCounts(); return; }
      return sb.from('potg').delete().eq('id', row.id).then(function (r2) {
        cur.busy = false;
        if (r2.error) { paintList(); toast('Could not remove it. Please try again.'); return; }
        if (pid === cur.player) { cur.counts[hid] = Math.max(0, (cur.counts[hid] || 1) - 1); if (!cur.counts[hid]) delete cur.counts[hid]; }
        paintList(); notify();
        toast('Removed one Play of the Game for ' + pname(pid) + ' on ' + BY[hid].name + '.');
      });
    }).then(null, function () { cur.busy = false; paintList(); toast('Could not remove it. Please try again.'); });
  }

  fab.addEventListener('click', open);
  scrim.addEventListener('click', function (e) {
    if (e.target === scrim || e.target.closest('.potg-x')) { close(); return; }
    var p = e.target.closest('[data-pid]'); if (p) { choose(p.dataset.pid); return; }
    var m = e.target.closest('[data-minus]'); if (m) { remove(m.dataset.minus); return; }
    var h = e.target.closest('[data-hero]'); if (h) save(h.dataset.hero);
  });
  findEl.addEventListener('input', paintList);
  findEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var b = listEl.querySelector('[data-hero]');
    if (b && listEl.querySelectorAll('[data-hero]').length === 1) save(b.dataset.hero);
  });
  document.addEventListener('keydown', function (e) { if (!scrim.hidden && e.key === 'Escape') close(); });
})();
