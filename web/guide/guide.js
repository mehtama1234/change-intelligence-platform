/* drawing-set pages for the change-intelligence read model (server.mjs).
   Every number is fetched from a live endpoint of this server; nothing is typed in.
   Unknowns are drawn as hatched ghosts and labelled "— · not wired". */
(function () {
  'use strict';
  var S = window.Guide, T = S.T;
  var MONO = "'JetBrains Mono', ui-monospace, monospace", SANS = "'Inter Tight', system-ui, sans-serif";
  var GHOST = '— · not wired';
  /* The demo actor the existing workbench uses in AUTH_MODE=demo (web/app.js:2). */
  var DEMO_ACTOR = 'demo-researcher';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function getJSON(url) {
    return fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(url.split('?')[0] + ' answered HTTP ' + r.status);
      return r.json();
    });
  }
  function reach(url) {
    return fetch(url, { method: 'GET', cache: 'no-store' }).then(function (r) { return r.ok; }, function () { return false; });
  }
  function soft(pr) { return pr.then(function (x) { return x; }, function () { return null; }); }
  function plural(n, w) { return n + ' ' + (n === 1 ? w : (/y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's')); }

  /* The workspace every task page reads: the first one /api/workspaces returns. */
  var wsPromise = null;
  function workspace() {
    if (!wsPromise) wsPromise = getJSON('/api/workspaces').then(function (list) {
      if (!list.length) throw new Error('/api/workspaces returned no workspace');
      return list[0];
    });
    wsPromise.catch(function () { wsPromise = null; });
    return wsPromise;
  }
  function wsGet(path) { return workspace().then(function (w) { return getJSON(path + '?workspace=' + encodeURIComponent(w.id)); }); }

  /* A panel has four real states: loading, error + retry, empty, populated. */
  function panel(id, load, render) {
    var el = document.getElementById(id);
    if (!el) return function () {};
    var L = el.querySelector('.state.loading'), E = el.querySelector('.state.error'),
      M = el.querySelector('.state.empty'), B = el.querySelector('.body');
    function run() {
      L.hidden = false; E.hidden = true; if (M) M.hidden = true; B.hidden = true;
      el.setAttribute('data-state', 'loading'); el.setAttribute('aria-busy', 'true');
      load().then(function (d) {
        var shown = render(d, B);
        L.hidden = true; el.removeAttribute('aria-busy');
        if (shown === false && M) M.hidden = false; else B.hidden = false;
        el.setAttribute('data-state', shown === false ? 'empty' : 'populated');
      }).catch(function (e) {
        L.hidden = true; el.removeAttribute('aria-busy');
        E.hidden = false; E.querySelector('.msg').textContent = 'Could not load: ' + e.message + '.';
        el.setAttribute('data-state', 'error');
      });
    }
    E.querySelector('button').addEventListener('click', run);
    run();
    return run;
  }

  /* ---------- unit squares: one square per record ---------- */
  function unit(kind) {
    var c = new S.Ctx(), d = 'M1 1h12v12h-12Z';
    if (kind === 'filled') c.sh(d, { fill: T.ink, stroke: T.ink, sw: 1.5 });
    else if (kind === 'focus') c.sh(d, { fill: T.rust, stroke: T.rust, sw: 1.5 });
    else if (kind === 'hatched') {
      var id = c.clip(d);
      c.sh(d, { fill: T.paper, stroke: T.ctl, sw: 1.5, dash: '3 2' });
      c.sh('M-2 10L10 -2M2 14L14 2M6 18L18 6', { stroke: T.ctl, sw: 1, clip: id });
    } else c.sh(d, { fill: T.paper, stroke: T.ink, sw: 1.5 });
    return c.svg(14, 14, kind);
  }
  function units(groups) {
    var html = '';
    groups.forEach(function (g) {
      var sq = ''; for (var i = 0; i < g.n; i++) sq += unit(g.kind);
      html += '<p class="eyebrow">' + esc(g.label) + ' · <span class="guide-num">' + g.n + '</span></p>' +
        '<div class="units" role="img" aria-label="' + esc(g.label + ': ' + g.n) + '">' + (g.n ? sq : '<span class="ghostnote">none</span>') + '</div>';
    });
    return html;
  }

  /* ---------- hero: 2.5D scale model of this repo's own system ---------- */
  function hero(v) {
    var c = new S.Ctx(), STEP = 76, F = 64, ox = 74, oy = 224, tagY = 22;
    c.origin(ox, oy);
    var p = c.p, box = S.box, f1 = S.f1, h = F / 2;
    var st = [
      { n: '01', name: 'Research repos', val: v.repos },
      { n: '02', name: 'Evidence packet', val: v.packet },
      { n: '03', name: 'Read model', val: v.server },
      { n: '04', name: 'Refresh cycle', val: v.refresh, focus: true },
      { n: '05', name: 'Questions', val: v.questions },
      { n: '06', name: 'Watchlists', val: v.watchlists },
      { n: '07', name: 'Pilot report', val: v.pilot },
      { n: '08', name: 'Operator desk', val: v.operator },
      { n: '09', name: 'Hosted service', val: GHOST, ghost: true }
    ];
    var a0 = p(h, h, 0), a1 = p(8 * STEP + h, -8 * STEP + h, 0);
    c.sh('M' + f1(a0[0]) + ' ' + f1(a0[1]) + 'L' + f1(a1[0]) + ' ' + f1(a1[1]), { stroke: T.ctl, sw: 1.5, dash: '2 5' });
    var tops = [];
    st.forEach(function (s, i) {
      var X = i * STEP, Y = -i * STEP, top = 0, at = [h, h];
      var sh = p(X + h, Y + h, 0);
      c.sh(S.ell(sh[0], sh[1] + 4, 58, 19), { fill: T.contact });
      if (!s.ghost) box(c, X - 4, Y - 4, 0, F + 8, F + 8, 5, { focus: s.focus });
      if (i === 0) {
        S.cyl(c, X + 16, Y + 16, 5, 12, 50, { rings: 3 }); S.cyl(c, X + 46, Y + 20, 5, 12, 28, { rings: 2 });
        S.cyl(c, X + 26, Y + 48, 5, 12, 38, { rings: 3 }); top = 55; at = [16, 16];
      } else if (i === 1) {
        box(c, X, Y, 5, F, F, 9, { sz: 1 }); box(c, X + 3, Y + 3, 14, F - 6, F - 6, 9, { sz: 1 });
        box(c, X + 6, Y + 6, 23, F - 12, F - 12, 9, { sz: 1 }); top = 32;
      } else if (i === 2) {
        box(c, X, Y, 5, F, F, 88, { tone: 'esp', sz: 4, sx: 3, sy: 3 }); top = 93;
      } else if (i === 3) {
        box(c, X + 4, Y, 5, 12, F, 58, { focus: true }); box(c, X + 48, Y, 5, 12, F, 58, { focus: true });
        box(c, X, Y, 63, F, F, 11, { focus: true, sx: 4 }); top = 74;
      } else if (i === 4) {
        box(c, X, Y, 5, F, 26, 44, { sz: 2 }); box(c, X, Y + 38, 5, F, 26, 30, { sz: 1 }); top = 49; at = [h, 13];
      } else if (i === 5) {
        for (var gx = 0; gx < 3; gx++) for (var gy = 0; gy < 3; gy++) box(c, X + gx * 22, Y + gy * 22, 5, 20, 20, 28 - (gx + gy) * 4);
        top = 33; at = [10, 10];
      } else if (i === 6) {
        box(c, X, Y, 5, F, 18, 62, { sz: 3 }); box(c, X, Y + 23, 5, F, 18, 46, { sz: 2 }); box(c, X, Y + 46, 5, F, 18, 30); top = 67; at = [h, 9];
      } else if (i === 7) {
        box(c, X, Y, 5, F, 16, 52, { sx: 3, sz: 2 }); box(c, X, Y + 22, 5, F, 42, 24, { sx: 3 }); top = 57; at = [h, 8];
      } else {
        var hx = [p(X, Y, 64), p(X + F, Y, 64), p(X + F, Y, 0), p(X + F, Y + F, 0), p(X, Y + F, 0), p(X, Y + F, 64)];
        var id = c.clip(S.poly(hx)), hd = '';
        for (var k = -200; k < 400; k += 11.3) hd += 'M' + f1(hx[4][0] - 120 + k) + ' ' + f1(hx[4][1] + 40) + 'L' + f1(hx[4][0] + 80 + k) + ' ' + f1(hx[4][1] - 160);
        box(c, X, Y, 0, F, F, 64, { ghost: true }); c.sh(hd, { stroke: T.ctl, sw: 1, clip: id, op: 0.55 }); top = 64;
      }
      /* the leader lands on the backmost, tallest piece, so nothing stands between it and its tag */
      tops.push(p(X + at[0], Y + at[1], top));
    });
    /* tags + leaders: each leader drops vertically onto its own top face; none cross a face */
    var lg = '';
    st.forEach(function (s, i) {
      var t = tops[i], col = s.focus ? T.rust : T.ink, mut = s.focus ? T.rust : T.muted, x = f1(t[0]);
      var d = new S.Ctx();
      d.tx(x, tagY, s.n, { anchor: 'middle', fs: 13, fw: 500, fill: mut, cls: 'guide-lbl' });
      d.tx(x, tagY + 19, s.name, { anchor: 'middle', fs: 14, fw: 600, ff: SANS, fill: col, cls: 'guide-lbl' });
      d.tx(x, tagY + 37, s.val, { anchor: 'middle', fs: 13, ff: MONO, fill: mut, cls: 'guide-lbl' });
      d.sh('M' + x + ' ' + (tagY + 48) + 'V' + f1(t[1] - 3), { stroke: s.focus ? T.rust : T.muted, sw: s.focus ? 1.5 : 1, dash: s.ghost ? '3 3' : null });
      d.sh(S.ell(t[0], t[1], 2.5, 2.5), { fill: s.focus ? T.rust : T.muted });
      lg += d.out.join('');
    });
    c.raw('<g class="guide-leaders">' + lg + '</g>');
    return c.svg(1200, 320, 'Scale model of the change-intelligence platform: research repositories, evidence packet, read model, refresh cycle (focus), questions, watchlists, pilot report, operator desk, hosted service not wired');
  }

  function legendItem(n, name, val, focus, ghost) {
    return '<li class="' + (focus ? 'focus' : '') + (ghost ? ' ghost' : '') + '"><span class="tg">' + n + '</span><span><span class="nm">' + esc(name) + '</span><span class="val">' + esc(val) + '</span></span></li>';
  }

  function heroPage() {
    var fig = document.getElementById('hero');
    var UN = '— · unavailable';
    Promise.all([
      soft(getJSON('/api/coverage')), soft(getJSON('/api/catalog')), soft(getJSON('/api/health')), soft(getJSON('/api/refresh')),
      soft(wsGet('/api/questions')), soft(wsGet('/api/watchlists')), soft(wsGet('/api/pilot-report')), reach('/web/operator.html')
    ]).then(function (r) {
      var cov = r[0], cat = r[1], hl = r[2], rf = r[3], qs = r[4], wl = r[5], pr = r[6], op = r[7];
      var v = {
        repos: cov ? plural(cov.repositories.length, 'repo') : UN,
        packet: cat ? plural(cat.recordCount, 'record') : UN,
        server: hl ? 'health ' + hl.status : UN,
        refresh: rf ? 'refresh ' + rf.status : UN,
        questions: qs ? qs.length + ' saved' : UN,
        watchlists: wl ? wl.length + ' saved' : UN,
        pilot: pr ? pr.observation.reviewedDeliveries + ' of ' + pr.checkpoint.reviewedDeliveriesRequired + ' reviewed' : UN,
        operator: op ? 'page answers' : 'no answer'
      };
      fig.innerHTML = '<div class="guide-drop">' + hero(v) + '</div>';
      document.getElementById('legend').innerHTML =
        legendItem('01', 'Research repositories', cov ? plural(cov.repositories.length, 'repository') + ' listed by GET /api/coverage' : UN) +
        legendItem('02', 'Evidence packet', cat ? cat.recordCount + ' records, snapshot ' + cat.sourceSnapshotDate + ' (GET /api/catalog)' : UN) +
        legendItem('03', 'Read model · server.mjs', hl ? 'status ' + hl.status + ', database integrity ' + hl.database.integrity + ', auth mode ' + hl.authMode : UN) +
        legendItem('04', 'Refresh cycle', rf ? 'GET /api/refresh status: ' + rf.status + (rf.steps ? ', ' + plural(rf.steps.length, 'step') : '') : UN, true) +
        legendItem('05', 'Questions', qs ? qs.length + ' saved in this workspace' : UN) +
        legendItem('06', 'Watchlists', wl ? wl.length + ' saved in this workspace' : UN) +
        legendItem('07', 'Pilot report', pr ? pr.observation.reviewedDeliveries + ' of ' + pr.checkpoint.reviewedDeliveriesRequired + ' reviewed deliveries needed for a decision' : UN) +
        legendItem('08', 'Operator desk', op ? '/web/operator.html answers' : '/web/operator.html does not answer') +
        legendItem('09', 'Hosted service', GHOST, false, true);
      var live = [cov, cat, hl, rf, qs, wl, pr].filter(Boolean).length;
      var tb = document.getElementById('tb');
      /* drawn at its rendered width so its 13px labels stay 13px on a phone */
      tb.innerHTML = S.svg('titleblock', { dwg: 'CIP-Guide-01', rev: 'A', scale: 'NTS', status: live === 7 ? 'LIVE' : 'PARTIAL', w: Math.max(300, Math.min(440, Math.floor(tb.clientWidth || 440))) });
      var lead = document.getElementById('hero-lead');
      if (lead && cat && rf) lead.textContent = 'Every answer below is read from one evidence packet, snapshot ' + cat.sourceSnapshotDate + '. The refresh that would renew it reports “' + rf.status + '” on this server.';
      fig.setAttribute('data-state', 'populated');
    });

    panel('coverage', function () { return getJSON('/api/coverage'); }, function (cv, B) {
      var repos = (cv.repositories || []).slice().sort(function (a, b) { return b.recordCount - a.recordCount; });
      if (!repos.length) return false;
      var total = repos.reduce(function (s, r) { return s + r.recordCount; }, 0);
      var two = repos.length > 1 ? repos[0].recordCount + repos[1].recordCount : repos[0].recordCount;
      B.innerHTML = '<p class="lead">The two largest repositories hold <span class="guide-num">' + two + '</span> of <span class="guide-num">' + total + '</span> records; the smallest holds <span class="guide-num">' + repos[repos.length - 1].recordCount + '</span>.</p>' +
        units(repos.map(function (r, i) { return { label: r.id + ' · refresh ' + r.refresh + ' · latest ' + r.latestAsOf, n: r.recordCount, kind: i === 0 ? 'focus' : 'filled' }; })) +
        '<p class="cap">FIG. 2 — One square per evidence record from GET /api/coverage. Rust: the largest repository.</p>';
    });
  }

  /* ---------- ask a question ---------- */
  function askPage() {
    var reload = panel('questions', function () {
      return Promise.all([wsGet('/api/questions'), wsGet('/api/question-evaluations')]);
    }, function (r, B) {
      var qs = r[0], ev = r[1];
      if (!qs.length) return false;
      var byQ = {}; ev.forEach(function (e) { byQ[e.questionId] = (byQ[e.questionId] || 0) + 1; });
      var evaluated = qs.filter(function (q) { return q.lastEvaluatedAt; }).length;
      B.innerHTML = '<p class="lead"><span class="guide-num">' + evaluated + '</span> of <span class="guide-num">' + qs.length + '</span> saved questions have been matched against the evidence.</p>' +
        units([{ label: 'Matched', n: evaluated, kind: 'focus' }, { label: 'Waiting for the next evaluation', n: qs.length - evaluated, kind: 'open' }]) +
        '<div class="tbl-wrap"><table><caption class="cap">Questions as GET /api/questions returns them</caption><thead><tr><th scope="col">Question</th><th scope="col">State</th><th scope="col">Evaluations</th><th scope="col">Saved</th></tr></thead><tbody>' +
        qs.map(function (q) { return '<tr><td>' + esc(q.question) + '</td><td class="mono">' + esc(q.state) + '</td><td class="mono">' + (byQ[q.id] || 0) + '</td><td class="mono">' + esc(String(q.createdAt).slice(0, 10)) + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    });
    form('ask-form', function (f) {
      var q = f.querySelector('textarea').value.trim();
      if (q.length < 8 || q.length > 500) return { invalid: 'A question needs 8 to 500 characters. Nothing sent.' };
      return { path: '/api/questions', body: { question: q } };
    }, reload);
  }

  /* ---------- watchlists ---------- */
  function watchPage() {
    var reload = panel('watchlists', function () { return Promise.all([wsGet('/api/watchlists'), getJSON('/api/records')]); }, function (r, B) {
      var wl = r[0], known = {};
      r[1].records.forEach(function (x) { known[x.id] = true; });
      if (!wl.length) return false;
      B.innerHTML = '<p class="lead"><span class="guide-num">' + wl.length + '</span>' + (wl.length === 1 ? ' watchlist follows' : ' watchlists follow') + ' sources in the packet; a square is hatched when its source is no longer in the packet.</p>' +
        wl.map(function (w) {
          var inP = w.sourceIds.filter(function (id) { return known[id]; }).length;
          return '<h3 class="wl">' + esc(w.name) + '</h3>' + units([{ label: 'Sources in the packet', n: inP, kind: 'filled' }, { label: 'Sources missing from the packet', n: w.sourceIds.length - inP, kind: 'hatched' }]) +
            '<p class="cap">Alerts on: ' + esc((w.alertOn || []).join(', ')) + (w.repositoryIds && w.repositoryIds.length ? ' · repositories: ' + esc(w.repositoryIds.join(', ')) : '') + '</p>';
        }).join('') + '<p class="cap">FIG. 2 — One square per watched source from GET /api/watchlists, checked against GET /api/records.</p>';
    });
    panel('sources', function () { return getJSON('/api/records'); }, function (d, B) {
      if (!d.records.length) return false;
      B.innerHTML = '<fieldset class="pick"><legend class="eyebrow">Sources to watch · ' + d.records.length + ' in the packet</legend>' +
        d.records.map(function (x) { return '<label class="chk"><input type="checkbox" name="sourceIds" value="' + esc(x.id) + '"><span><span class="mono">' + esc(x.id) + '</span> ' + esc(x.title) + '</span></label>'; }).join('') + '</fieldset>';
    });
    form('watch-form', function (f) {
      var name = f.querySelector('input[name=name]').value.trim();
      var ids = [].slice.call(f.querySelectorAll('input[name=sourceIds]:checked')).map(function (x) { return x.value; });
      if (name.length < 3 || name.length > 120) return { invalid: 'A name needs 3 to 120 characters. Nothing sent.' };
      if (!ids.length) return { invalid: 'Choose at least one source. Nothing sent.' };
      return { path: '/api/watchlists', body: { name: name, sourceIds: ids, alertOn: ['new', 'changed', 'missing'] } };
    }, reload);
  }

  /* A form posts only to an existing endpoint of this server, as the workbench does in demo mode. */
  function form(id, build, after) {
    var f = document.getElementById(id);
    if (!f) return;
    var out = f.querySelector('.formstatus');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var req = build(f);
      if (req.invalid) { out.textContent = req.invalid; return; }
      var btn = f.querySelector('button[type=submit]');
      btn.disabled = true; out.textContent = 'Sending…';
      workspace().then(function (w) {
        var body = Object.assign({ workspaceId: w.id, actorId: DEMO_ACTOR }, req.body);
        return fetch(req.path, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-workspace-actor': DEMO_ACTOR, 'Idempotency-Key': 'guide-' + Date.now() + '-' + Math.random().toString(36).slice(2) }, body: JSON.stringify(body) });
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: {} }; });
      }).then(function (x) {
        if (x.ok) { out.textContent = 'Saved (HTTP ' + x.status + '): ' + x.j.id + '.'; f.reset(); after(); }
        else out.textContent = 'Not saved (HTTP ' + x.status + '): ' + (x.j.error || 'no reason given') + ' Nothing was stored.';
      }).catch(function (err) { out.textContent = 'Not sent: ' + err.message + '. Nothing was stored.'; })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ---------- pilot report ---------- */
  function pilotPage() {
    panel('pilot', function () { return wsGet('/api/pilot-report'); }, function (r, B) {
      var req = r.checkpoint.reviewedDeliveriesRequired, rev = r.observation.reviewedDeliveries;
      var u = r.usefulness, rate = u.rate == null ? '— · no reviewed delivery yet' : Math.round(u.rate * 100) + '%';
      B.innerHTML = '<p class="lead">Checkpoint <span class="mono">' + esc(r.checkpoint.state) + '</span>: ' + esc(r.checkpoint.explanation) + '</p>' +
        units([
          { label: 'Reviewed deliveries', n: rev, kind: 'focus' },
          { label: 'Still needed before a decision', n: Math.max(0, req - rev), kind: 'hatched' },
          { label: 'Delivered, not yet reviewed', n: r.observation.unreviewedDeliveries, kind: 'open' }
        ]) +
        '<p class="cap">FIG. 2 — One square per delivery from GET /api/pilot-report. Rust: reviewed. Hatched: reviews the report still needs.</p>' +
        '<div class="tbl-wrap"><table><caption class="cap">What the report records</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th></tr></thead><tbody>' +
        '<tr><td>Useful rate</td><td class="mono">' + esc(rate) + '</td></tr>' +
        '<tr><td>Corrections</td><td class="mono">' + r.corrections.total + '</td></tr>' +
        '<tr><td>Median answer time</td><td class="mono">' + (r.answerTime.medianMinutes == null ? '— · no observation' : r.answerTime.medianMinutes + ' min') + '</td></tr>' +
        '<tr><td>Decisions changed / informed / unchanged</td><td class="mono">' + r.decisionImpact.changedDecision + ' / ' + r.decisionImpact.informedDecision + ' / ' + r.decisionImpact.noChange + '</td></tr>' +
        '<tr><td>Latest checkpoint decision</td><td class="mono">' + (r.latestDecision ? esc(r.latestDecision.decision) : '— · none recorded') + '</td></tr>' +
        '</tbody></table></div>' +
        (r.openIssues.length ? '<h3 class="wl">Open issues</h3><ul class="plain">' + r.openIssues.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="limits">What this does not establish: ' + esc(r.limitation) + '</p>';
    });
  }

  /* ---------- evidence: README against code ---------- */
  function evidencePage() {
    /* /api/readiness answers 503 while degraded; /api/operations carries the same report with a 200. */
    panel('catch2', function () { return getJSON('/api/operations'); }, function (o, B) {
      var rf = o.refresh || {}, rd = o.readiness || {}, ck = rd.checks || {};
      var rows = Object.keys(ck).map(function (k) { return '<tr><td class="mono">' + esc(k) + '</td><td class="mono">' + esc(ck[k].status) + '</td></tr>'; }).join('');
      B.innerHTML = '<div class="vs"><div><span class="eyebrow">README.md:18 says</span><span class="n">continuously</span>refreshed research system</div>' +
        '<div><span class="eyebrow">Live GET /api/operations · refresh</span><span class="n">' + esc(rf.status) + '</span>' + plural((rf.steps || []).length, 'step') + ' recorded</div>' +
        '<div><span class="eyebrow">Live GET /api/operations · readiness</span><span class="n">' + esc(rd.status) + '</span>overall readiness on this server</div></div>' +
        (rows ? '<div class="tbl-wrap"><table><caption class="cap">Readiness checks as GET /api/operations reports them</caption><thead><tr><th scope="col">Check</th><th scope="col">Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '');
    });
  }

  var page = document.body.getAttribute('data-page');
  if (page === 'home') heroPage();
  if (page === 'ask') askPage();
  if (page === 'watch') watchPage();
  if (page === 'pilot') pilotPage();
  if (page === 'evidence') evidencePage();
})();
