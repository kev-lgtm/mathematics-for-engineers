/* mfe-lite.js - minimal helpers (DOM, sliders, 2D plots) for the interactive figures of chapters 13-16.
   Page conventions follow the kai pages: same theme key (mfe-theme), same header / layout class names. */
(function () {
  var NS = 'http://www.w3.org/2000/svg', uid = 0;
  function set(e, a) { for (var k in a) { if (a[k] == null) continue; if (k === 'html') e.innerHTML = a[k]; else if (k === 'text') e.textContent = a[k]; else e.setAttribute(k, a[k]); } }
  function add(e, c) { if (c == null) return; if (typeof c === 'string') e.appendChild(document.createTextNode(c)); else e.appendChild(c); }
  function h(tag, a) { var e = document.createElement(tag); if (a) set(e, a); for (var i = 2; i < arguments.length; i++) add(e, arguments[i]); return e; }
  function s(tag, a) { var e = document.createElementNS(NS, tag); if (a) set(e, a); for (var i = 2; i < arguments.length; i++) add(e, arguments[i]); return e; }
  function $(q) { return document.querySelector(q); }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function fmt(x, d) {
    if (d == null) d = 3;
    if (x === Infinity) return '∞'; if (x === -Infinity) return '−∞'; if (!isFinite(x)) return '—';
    var t = Number(x).toFixed(d);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    if (t === '-0') t = '0';
    return t.replace('-', '−');
  }
  function slider(o) {
    var val = h('b', { 'class': 'val' }), inp = h('input', { type: 'range', min: o.min, max: o.max, step: o.step || 'any', value: o.value });
    var el = h('label', { 'class': 'ctl' }, h('span', { html: o.label }), val, inp);
    var dg = o.digits == null ? 2 : o.digits;
    function upd() { val.textContent = o.show ? o.show(+inp.value) : fmt(+inp.value, dg); }
    inp.addEventListener('input', function () { upd(); if (o.onInput) o.onInput(+inp.value); });
    upd();
    return { el: el, get: function () { return +inp.value; }, set: function (v) { inp.value = v; upd(); },
      range: function (mn, mx) { inp.min = mn; inp.max = mx; upd(); }, hide: function (b) { el.style.display = b ? 'none' : ''; } };
  }
  function choice(o) {   // options: [[value, labelHtml], ...]
    var cur = o.value, btns = [], wrap = h('div', { 'class': 'seg' });
    var el = h('div', null, o.label ? h('p', { 'class': 'grp', html: o.label }) : null, wrap);
    o.options.forEach(function (op) {
      var b = h('button', { type: 'button', html: op[1] });
      b.addEventListener('click', function () { cur = op[0]; mark(); if (o.onChange) o.onChange(cur); });
      btns.push([op[0], b]); wrap.appendChild(b);
    });
    function mark() { btns.forEach(function (p) { p[1].className = p[0] === cur ? 'on' : ''; }); }
    mark();
    return { el: el, get: function () { return cur; }, set: function (v) { cur = v; mark(); }, hide: function (b) { el.style.display = b ? 'none' : ''; } };
  }
  function check(o) {
    var inp = h('input', { type: 'checkbox' }); inp.checked = !!o.value;
    var el = h('label', { 'class': 'chk' }, inp, h('span', { html: o.label }));
    inp.addEventListener('change', function () { if (o.onChange) o.onChange(inp.checked); });
    return { el: el, get: function () { return inp.checked; }, set: function (v) { inp.checked = v; } };
  }
  function out(rows, note) {
    var o = clear($('#out'));
    rows.forEach(function (r) { o.appendChild(h('div', { 'class': 'kv' }, h('span', { html: r[0] }), h('b', { html: r[1] }))); });
    if (note) o.appendChild(h('p', { 'class': 'note', html: note }));
  }
  /* ---- 2D plot with its own viewBox; data coordinates -> pixels ---- */
  function plot(parent, o) {
    var W = o.w || 640, m = { l: o.ml == null ? 40 : o.ml, r: 14, t: 12, b: o.mb == null ? 28 : o.mb };
    var Hh = o.hgt || Math.round(W * (o.ratio || 0.6));
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img' }); parent.appendChild(svg);
    var cid = 'c' + (++uid);
    svg.appendChild(s('defs', null, s('clipPath', { id: cid }, s('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: Hh - m.t - m.b }))));
    var st = s('g'), g = s('g', { 'clip-path': 'url(#' + cid + ')' }), top = s('g');
    svg.appendChild(st); svg.appendChild(g); svg.appendChild(top);
    var P = { svg: svg, g: g, top: top, W: W, H: Hh, m: m, xr: o.x.slice(), yr: o.y.slice() };
    P.X = function (x) { return m.l + (x - P.xr[0]) / (P.xr[1] - P.xr[0]) * (W - m.l - m.r); };
    P.Y = function (y) { return Hh - m.b - (y - P.yr[0]) / (P.yr[1] - P.yr[0]) * (Hh - m.t - m.b); };
    P.IX = function (px) { return P.xr[0] + (px - m.l) / (W - m.l - m.r) * (P.xr[1] - P.xr[0]); };
    P.IY = function (py) { return P.yr[0] + (Hh - m.b - py) / (Hh - m.t - m.b) * (P.yr[1] - P.yr[0]); };
    P.sx = function () { return (W - m.l - m.r) / (P.xr[1] - P.xr[0]); };
    P.sy = function () { return (Hh - m.t - m.b) / (P.yr[1] - P.yr[0]); };
    function ticks(a, b, step) { var r = [], k = Math.ceil(a / step - 1e-9); for (var v = k * step; v <= b + 1e-9; v += step) r.push(Math.abs(v) < 1e-9 ? 0 : v); return r; }
    function nice(span) { var raw = span / 5, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), r = raw / p; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * p; }
    function axes() {
      clear(st);
      var xs = o.xstep || nice(P.xr[1] - P.xr[0]), ys = o.ystep || nice(P.yr[1] - P.yr[0]);
      if ((P.xr[1] - P.xr[0]) / xs > 40) xs = nice(P.xr[1] - P.xr[0]);
      if ((P.yr[1] - P.yr[0]) / ys > 40) ys = nice(P.yr[1] - P.yr[0]);
      ticks(P.xr[0], P.xr[1], xs).forEach(function (v) {
        st.appendChild(s('line', { 'class': 'grd', x1: P.X(v), x2: P.X(v), y1: m.t, y2: Hh - m.b }));
        st.appendChild(s('text', { 'class': 'tk', x: P.X(v), y: Hh - m.b + 14, 'text-anchor': 'middle', text: o.xfmt ? o.xfmt(v) : fmt(v, 2) }));
      });
      ticks(P.yr[0], P.yr[1], ys).forEach(function (v) {
        st.appendChild(s('line', { 'class': 'grd', x1: m.l, x2: W - m.r, y1: P.Y(v), y2: P.Y(v) }));
        st.appendChild(s('text', { 'class': 'tk', x: m.l - 5, y: P.Y(v) + 4, 'text-anchor': 'end', text: o.yfmt ? o.yfmt(v) : fmt(v, 2) }));
      });
      st.appendChild(s('rect', { 'class': 'frm', x: m.l, y: m.t, width: W - m.l - m.r, height: Hh - m.t - m.b }));
      if (P.yr[0] < 0 && P.yr[1] > 0) st.appendChild(s('line', { 'class': 'axl', x1: m.l, x2: W - m.r, y1: P.Y(0), y2: P.Y(0) }));
      if (P.xr[0] < 0 && P.xr[1] > 0) st.appendChild(s('line', { 'class': 'axl', x1: P.X(0), x2: P.X(0), y1: m.t, y2: Hh - m.b }));
      if (o.xlabel) st.appendChild(s('text', { 'class': 'sm', x: W - m.r - 4, y: Hh - m.b - 5, 'text-anchor': 'end', html: o.xlabel }));
      if (o.ylabel) st.appendChild(s('text', { 'class': 'sm', x: m.l + 4, y: m.t + 11, html: o.ylabel }));
    }
    axes();
    P.range = function (x, y) { P.xr = x.slice(); P.yr = y.slice(); axes(); };
    P.clear = function () { clear(g); clear(top); };
    function add2(p, e) { (p || g).appendChild(e); return e; }
    P.line = function (p, x1, y1, x2, y2, a) { a = a || {}; a.x1 = P.X(x1); a.y1 = P.Y(y1); a.x2 = P.X(x2); a.y2 = P.Y(y2); if (!a.stroke) a.stroke = 'var(--fg)'; if (!a['stroke-width']) a['stroke-width'] = 1.5; return add2(p, s('line', a)); };
    function path(pts, close, brk) {
      var d = '', pen = false, last = null, yl = Math.max(Math.abs(P.yr[0]), Math.abs(P.yr[1])) * 60, span = P.yr[1] - P.yr[0];
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i];
        if (!q || !isFinite(q[0]) || !isFinite(q[1]) || Math.abs(q[1]) > yl) { pen = false; last = null; continue; }
        if (brk && last && q[1] * last[1] < 0 && Math.abs(q[1] - last[1]) > 0.6 * span) pen = false;   // jump across a pole: do not join
        d += (pen ? 'L' : 'M') + P.X(q[0]).toFixed(1) + ' ' + P.Y(q[1]).toFixed(1); pen = true; last = q;
      }
      return d + (close ? 'Z' : '');
    }
    P.poly = function (p, pts, a) { a = a || {}; var bk = a.brk; delete a.brk; a.d = path(pts, false, bk); a.fill = 'none'; if (!a.stroke) a.stroke = 'var(--blue)'; if (!a['stroke-width']) a['stroke-width'] = 2.4; a['stroke-linejoin'] = 'round'; return add2(p, s('path', a)); };
    P.area = function (p, pts, a) { a = a || {}; a.d = path(pts, true); if (!a.fill) a.fill = 'var(--fill)'; if (!a.stroke) a.stroke = 'none'; return add2(p, s('path', a)); };
    P.dot = function (p, x, y, r, a) { a = a || {}; a.cx = P.X(x); a.cy = P.Y(y); a.r = r || 5.5; if (!a.fill) a.fill = 'var(--orange)'; if (!a.stroke) a.stroke = 'var(--bg)'; if (!a['stroke-width']) a['stroke-width'] = 2; return add2(p, s('circle', a)); };
    P.rect = function (p, x1, y1, x2, y2, a) { a = a || {}; a.x = Math.min(P.X(x1), P.X(x2)); a.y = Math.min(P.Y(y1), P.Y(y2)); a.width = Math.abs(P.X(x2) - P.X(x1)); a.height = Math.abs(P.Y(y2) - P.Y(y1)); return add2(p, s('rect', a)); };
    P.text = function (p, x, y, str, a) { a = a || {}; a.x = P.X(x) + (a.dx || 0); a.y = P.Y(y) + (a.dy || 0); delete a.dx; delete a.dy; a['class'] = a['class'] || 'lb'; a.html = str; return add2(p || top, s('text', a)); };
    P.fn = function (f, x0, x1, n) { var r = []; n = n || 300; for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; r.push([x, f(x)]); } return r; };
    /* drag: cb(x, y, evt) in data coordinates, called on press and move while pressed */
    P.drag = function (cb) {
      var down = false;
      function pos(e) { var r = svg.getBoundingClientRect(); return [P.IX((e.clientX - r.left) / r.width * W), P.IY((e.clientY - r.top) / r.height * Hh)]; }
      svg.addEventListener('pointerdown', function (e) { down = true; try { svg.setPointerCapture(e.pointerId); } catch (_) {} var p = pos(e); cb(p[0], p[1], e); e.preventDefault(); });
      svg.addEventListener('pointermove', function (e) { if (!down) return; var p = pos(e); cb(p[0], p[1], e); });
      function up() { down = false; }
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    };
    return P;
  }
  /* numeric helpers */
  function simpson(f, a, b, n) { n = n || 400; if (n % 2) n++; var hh = (b - a) / n, t = f(a) + f(b); for (var i = 1; i < n; i++) t += f(a + i * hh) * (i % 2 ? 4 : 2); return t * hh / 3; }
  try { if (/[?&]title=0/.test(location.search)) document.body.classList.add('notitle'); } catch (e) {}
  window.L = { $: $, h: h, s: s, fmt: fmt, clear: clear, slider: slider, choice: choice, check: check, out: out, plot: plot, simpson: simpson };
  /* Hub support (same behaviour as kai.js): follow the theme switch of the page that embeds this figure, and report the
     height to kai-host.js so that the preview frame fits the figure. Does nothing when the figure is opened on its own. */
  (function () {
    var root = document.documentElement, K = 'mfe-theme';
    function apply(t) { if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme'); }
    window.addEventListener('storage', function (e) { if (e.key === K || e.key === null) { try { apply(localStorage.getItem(K)); } catch (_) {} } });
    window.addEventListener('message', function (e) { var d = e.data; if (e.source === window.parent && d && d.kai === 'theme') apply(d.theme); });
    if (window.parent === window) return;
    var el = document.querySelector('.fig') || document.body;
    function send() { try { window.parent.postMessage({ kai: 'height', h: Math.ceil(el.getBoundingClientRect().height) + 4 }, '*'); } catch (_) {} }
    if (window.ResizeObserver) new ResizeObserver(send).observe(el); else window.addEventListener('resize', send);
    window.addEventListener('load', send);
    send();
  })();
})();
