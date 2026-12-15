(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function make(tag, attrs, ns) {
    var e = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'className') e.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, String(v));
    });
    return e;
  }
  /* children given after the attributes, KAI.h('div', {class:'kv'}, a, b): node, string or array (the original library does this; the first copy of this file ignored them, which left the readout boxes empty) */
  function kids(e, args) {
    for (var i = 2; i < args.length; i++) (function add(c) {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) c.forEach(add); else e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    })(args[i]);
    return e;
  }
  function fmt(n, digits) {
    if (!Number.isFinite(n)) return String(n);
    var d = digits === undefined ? 3 : digits;
    if (Math.abs(n) < Math.pow(10, -d) / 2) n = 0;
    return Number(n).toFixed(d).replace(/\.?0+$/, '');
  }
  var KAI = window.KAI = {
    h: function (tag, attrs) { return kids(make(tag, attrs, false), arguments); },
    s: function (tag, attrs) { return kids(make(tag, attrs, NS), arguments); },
    fmt: fmt,
    $: function (sel) { return document.querySelector(sel); },
    clear: function (e) { while (e.firstChild) e.removeChild(e.firstChild); return e; },
    autoHeight: function () { /* Stand-alone responsive pages do not need iframe height reporting. */ },
    slider: function (opt) {
      var wrap = make('div', { class: 'control' });
      var head = make('div', { class: 'control-head' });
      head.appendChild(make('label', { text: opt.label }));
      var value = make('span', { class: 'control-value' });
      head.appendChild(value);
      var input = make('input', { type: 'range', min: opt.min, max: opt.max, step: opt.step, value: opt.value });
      function refresh() {
        var v = Number(input.value);
        value.textContent = fmt(v, opt.digits === undefined ? 2 : opt.digits) + (opt.unit || '');
      }
      input.addEventListener('input', function () { refresh(); if (opt.onInput) opt.onInput(); });
      wrap.append(head, input); refresh();
      return { el: wrap, get: function () { return Number(input.value); }, set: function (v) { input.value = v; refresh(); if (opt.onInput) opt.onInput(); } };
    },
    seg: function (opt) {
      var wrap = make('div', { class: 'control' });
      if (opt.label) wrap.appendChild(make('div', { class: 'control-head' }, false));
      if (opt.label) wrap.firstChild.appendChild(make('label', { text: opt.label }));
      var row = make('div', { class: 'segment', role: 'group', 'aria-label': opt.label || 'Choose an option' });
      var current = opt.value !== undefined ? opt.value : opt.options[0].value;
      function update() {
        Array.prototype.forEach.call(row.children, function (b) {
          var active = b.getAttribute('data-value') === String(current);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }
      opt.options.forEach(function (item) {
        var value = typeof item === 'string' ? item : item.value;
        var label = typeof item === 'string' ? item : item.label;
        var b = make('button', { type: 'button', text: label, 'data-value': value });
        b.addEventListener('click', function () { current = value; update(); if (opt.onChange) opt.onChange(current); });
        row.appendChild(b);
      });
      wrap.appendChild(row); update();
      return { el: wrap, get: function () { return current; }, set: function (v) { current = v; update(); if (opt.onChange) opt.onChange(current); } };
    },
    select: function (opt) {
      var wrap = make('div', { class: 'control' });
      var head = make('div', { class: 'control-head' });
      head.appendChild(make('label', { text: opt.label }));
      var sel = make('select', {});
      opt.options.forEach(function (o) { sel.appendChild(make('option', { value: o.value, text: o.label })); });
      sel.value = opt.value;
      sel.addEventListener('change', function () { if (opt.onChange) opt.onChange(sel.value); });
      wrap.append(head, sel);
      return { el: wrap, get: function () { return sel.value; }, set: function (v) { sel.value = v; if (opt.onChange) opt.onChange(v); } };
    }
  };

  KAI.plot = function (svg, box, range, steps) {
    var x0 = range.x[0], x1 = range.x[1], y0 = range.y[0], y1 = range.y[1];
    var p = {
      box: box,
      map: function (x, y) { return [box.x + (x - x0) / (x1 - x0) * box.w, box.y + (y1 - y) / (y1 - y0) * box.h]; },
      add: function (tag, attrs, text) {
        var e = make(tag, attrs, NS); if (text !== undefined) e.textContent = text; svg.appendChild(e); return e;
      },
      line: function (x1w, y1w, x2w, y2w, style) {
        var a = this.map(x1w, y1w), b = this.map(x2w, y2w);
        return this.add('line', Object.assign({ x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:'var(--ink)', 'stroke-width':1.6 }, style || {}));
      },
      dot: function (x, y, r, style) {
        var q = this.map(x, y);
        return this.add('circle', Object.assign({ cx:q[0], cy:q[1], r:r || 5, fill:'var(--blue)', stroke:'var(--bg)', 'stroke-width':1.5 }, style || {}));
      },
      text: function (x, y, value, style) {
        var q = this.map(x, y);
        return this.add('text', Object.assign({ x:q[0], y:q[1], fill:'var(--ink)', 'font-size':13, 'font-family':'system-ui, sans-serif' }, style || {}), value);
      },
      screenText: function (x, y, value, style) {
        return this.add('text', Object.assign({ x:x, y:y, fill:'var(--ink)', 'font-size':13, 'font-family':'system-ui, sans-serif' }, style || {}), value);
      },
      poly: function (points, style) {
        if (!points || points.length < 2) return null;
        var d = points.map(function (q, i) { var z = p.map(q[0], q[1]); return (i ? 'L' : 'M') + z[0].toFixed(2) + ',' + z[1].toFixed(2); }).join(' ');
        return this.add('path', Object.assign({ d:d, fill:'none', stroke:'var(--blue)', 'stroke-width':2.8, 'stroke-linejoin':'round', 'stroke-linecap':'round' }, style || {}));
      },
      curve: function (fn, a, b, n, style) {
        var pts = [];
        for (var i=0;i<=n;i++) { var x=a+(b-a)*i/n, y=fn(x); if (Number.isFinite(y)) pts.push([x,y]); }
        return this.poly(pts, style);
      },
      arrow: function (x, y, dx, dy, style) {
        var a = this.map(x, y), b = this.map(x + dx, y + dy);
        var color = (style && style.stroke) || 'var(--muted)';
        var width = (style && style['stroke-width']) || 1.5;
        var len = Math.hypot(b[0]-a[0], b[1]-a[1]);
        if (len < 1) return null;
        var ux=(b[0]-a[0])/len, uy=(b[1]-a[1])/len, head=5.5;
        this.add('line', {x1:a[0],y1:a[1],x2:b[0]-ux*head*.6,y2:b[1]-uy*head*.6,stroke:color,'stroke-width':width,'stroke-linecap':'round'});
        var bx=b[0]-ux*head, by=b[1]-uy*head, px=-uy*head*.6, py=ux*head*.6;
        return this.add('polygon', {points:b[0]+','+b[1]+' '+(bx+px)+','+(by+py)+' '+(bx-px)+','+(by-py),fill:color});
      },
      axes: function () {
        var self=this, sx=steps && steps.x || 1, sy=steps && steps.y || 1;
        var xStart=Math.ceil(x0/sx)*sx, yStart=Math.ceil(y0/sy)*sy;
        for (var x=xStart; x<=x1+1e-8; x+=sx) {
          self.line(x,y0,x,y1,{stroke:'var(--grid)','stroke-width':1});
          if (Math.abs(x)>1e-8) self.text(x, y0+(y1-y0)*.035, fmt(x,2), {fill:'var(--muted)','font-size':10,'text-anchor':'middle'});
        }
        for (var y=yStart; y<=y1+1e-8; y+=sy) {
          self.line(x0,y,x1,y,{stroke:'var(--grid)','stroke-width':1});
          if (Math.abs(y)>1e-8) self.text(x0+(x1-x0)*.02, y, fmt(y,2), {fill:'var(--muted)','font-size':10,'text-anchor':'start','dominant-baseline':'middle'});
        }
        if (x0<=0 && x1>=0) self.line(0,y0,0,y1,{stroke:'var(--ink)','stroke-width':1.5});
        if (y0<=0 && y1>=0) self.line(x0,0,x1,0,{stroke:'var(--ink)','stroke-width':1.5});
      }
    };
    p.add('rect', {x:box.x,y:box.y,width:box.w,height:box.h,fill:'var(--bg)',stroke:'var(--line)','stroke-width':1,rx:5});
    return p;
  };
})();
