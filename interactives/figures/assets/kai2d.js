/*! kai2d.js - a 2D plot with independent x and y scales (sequences, graphs of very different ranges).
   Load AFTER kai.js. Same drawing calls as KAI.plane: line, polyline, poly, dot, text, arrow, content, onResize.
   Use: var P = KAI.graph(svg, {x:[-1,41], y:[-1,2], xstep:5, ystep:0.5, ratio:0.5}); ratio = height/width of the plot area. */
(function (g) {
  'use strict';
  var KAI = g.KAI;
  KAI.graph = function (svg, o) {
    var xr = o.x, yr = o.y, K = (xr[1] - xr[0]) / (yr[1] - yr[0]) * (o.ratio || 0.55), xs = o.xstep || 1, ys = o.ystep || 1;
    var P0 = KAI.plane(svg, { x: xr, y: [yr[0] * K, yr[1] * K], grid: false, labels: false, pad: { l: 38, b: 24, t: 8, r: 10 }, minW: o.minW });
    var gg = KAI.s('g'); svg.insertBefore(gg, P0.content);
    function ticks() {
      KAI.clear(gg); var i, y0 = P0.Y(yr[0] * K), y1 = P0.Y(yr[1] * K), every = Math.max(1, Math.ceil(34 / (P0.sx * xs)));
      for (i = Math.ceil(xr[0] / xs - 1e-9); i <= Math.floor(xr[1] / xs + 1e-9); i++) {
        gg.appendChild(KAI.s('line', { class: 'gl', x1: P0.X(i * xs), x2: P0.X(i * xs), y1: y0, y2: y1 }));
        if (i !== 0 && i % every === 0) gg.appendChild(KAI.s('text', { class: 'tk', x: P0.X(i * xs), y: y0 + 15, 'text-anchor': 'middle', text: KAI.fmt(i * xs, 2) }));
      }
      for (i = Math.ceil(yr[0] / ys - 1e-9); i <= Math.floor(yr[1] / ys + 1e-9); i++) {
        gg.appendChild(KAI.s('line', { class: 'gl', y1: P0.Y(i * ys * K), y2: P0.Y(i * ys * K), x1: P0.X(xr[0]), x2: P0.X(xr[1]) }));
        if (i !== 0) gg.appendChild(KAI.s('text', { class: 'tk', x: P0.X(xr[0]) - 5, y: P0.Y(i * ys * K) + 4, 'text-anchor': 'end', text: KAI.fmt(i * ys, 2) }));
      }
    }
    var Q = { content: P0.content, top: P0.top, svg: svg, onResize: P0.onResize };
    function sc(x, i) { return (i > 0 && Array.isArray(x)) ? (typeof x[0] === 'number' ? [x[0], x[1] * K] : x.map(function (p) { return [p[0], p[1] * K]; })) : x; }
    ['line', 'dot', 'text', 'polyline', 'arrow', 'poly'].forEach(function (m) { Q[m] = function () { return P0[m].apply(P0, [].slice.call(arguments).map(sc)); }; });
    P0.onResize(ticks); ticks();
    return Q;
  };
})(window);
