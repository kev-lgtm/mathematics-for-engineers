/* Hub support for the Differential Equations figures: follow the theme switch of the page that embeds the figure,
   hide the title block when ?title=0, and report the height so that the preview frame fits. Does nothing special when a figure is opened on its own. */
(function () {
  var root = document.documentElement, K = 'mfe-theme';
  function apply(t) { if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme'); }
  try { if (/[?&]title=0/.test(location.search)) root.classList.add('notitle'); } catch (e) {}
  window.addEventListener('storage', function (e) { if (e.key === K || e.key === null) { try { apply(localStorage.getItem(K)); } catch (_) {} } });
  window.addEventListener('message', function (e) { var d = e.data; if (e.source === window.parent && d && d.kai === 'theme') apply(d.theme); });
  if (window.parent === window) return;
  root.classList.add('in-hub');
  var el = document.querySelector('.fig') || document.body;
  function send() { try { window.parent.postMessage({ kai: 'height', h: Math.ceil(el.getBoundingClientRect().height) + 4 }, '*'); } catch (_) {} }
  if (window.ResizeObserver) new ResizeObserver(send).observe(el); else window.addEventListener('resize', send);
  window.addEventListener('load', send);
  send();
})();
