/* Lightweight SVG charts — no external dependencies */
(function () {
  'use strict';

  /* esc() في core.js بس (window.PhaiCore.esc). الملف ده كان بينادي esc من غير ما يعرّفه،
     فكان بيرمي ReferenceError على أول رسمة دايرية (صفحة التقييم الصحي) حسب ترتيب التحميل. */
  var esc = (window.PhaiCore && window.PhaiCore.esc) || function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };

  const NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    return n;
  }
  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function frame(container, w, h, opts) {
    container.innerHTML = '';
    const svg = el('svg', {
      viewBox: '0 0 ' + w + ' ' + h,
      width: '100%',
      height: h,
      preserveAspectRatio: 'none',
      role: 'img',
      'aria-label': opts.aria || 'chart'
    });
    container.appendChild(svg);
    return svg;
  }

  function gridLines(svg, w, h, pad, count, color) {
    for (let i = 0; i <= count; i++) {
      const y = pad.t + ((h - pad.t - pad.b) / count) * i;
      svg.appendChild(el('line', {
        x1: pad.l, x2: w - pad.r, y1: y, y2: y,
        stroke: color, 'stroke-width': 1, 'stroke-dasharray': i === count ? '0' : '3 5', opacity: i === count ? .9 : .55
      }));
    }
  }

  function emptyNote(container, svg, w, h, text) {
    const g = el('g', {});
    const t = el('text', {
      x: w / 2, y: h / 2 - 4, 'text-anchor': 'middle',
      fill: cssVar('--muted', '#6B7F97'), 'font-size': 13, 'font-family': 'inherit', 'font-weight': 600
    });
    t.textContent = text || 'لا توجد بيانات بعد';
    const s = el('text', {
      x: w / 2, y: h / 2 + 16, 'text-anchor': 'middle',
      fill: cssVar('--muted', '#6B7F97'), 'font-size': 11.5, 'font-family': 'inherit', opacity: .8
    });
    s.textContent = 'أضف أول تسجيل وستظهر هنا تلقائيًا';
    g.appendChild(t); g.appendChild(s);
    svg.appendChild(g);
  }

  const Charts = {
    line: function (container, opts) {
      const w = 640, h = opts.height || 230;
      const pad = { t: 16, r: 12, b: 26, l: 34 };
      const svg = frame(container, w, h, opts);
      const gridColor = cssVar('--border', '#DCE6F1');
      gridLines(svg, w, h, pad, 4, gridColor);

      const series = (opts.series || []).filter(s => s && s.values && s.values.length);
      const hasData = series.some(s => s.values.some(v => v !== null && v !== undefined && !isNaN(v)));
      if (!hasData) { emptyNote(container, svg, w, h, opts.emptyText); return; }

      const all = series.flatMap(s => s.values.filter(v => v != null));
      const min = Math.min(...all), max = Math.max(...all);
      const lo = Math.max(0, min - (max - min || 1) * .25), hi = max + (max - min || 1) * .15;
      const X = i => pad.l + (i / Math.max(1, (series[0].values.length - 1))) * (w - pad.l - pad.r);
      const Y = v => h - pad.b - ((v - lo) / (hi - lo || 1)) * (h - pad.t - pad.b);

      series.forEach((s, si) => {
        const pts = s.values.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
        if (!pts.length) return;
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
        const color = s.color || cssVar('--blue-500', '#1F6FB2');
        if (si === 0) {
          const area = el('path', {
            d: d + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - pad.b) + ' L' + pts[0][0].toFixed(1) + ' ' + (h - pad.b) + ' Z',
            fill: color, opacity: .10
          });
          svg.appendChild(area);
        }
        svg.appendChild(el('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        pts.forEach(p => svg.appendChild(el('circle', { cx: p[0], cy: p[1], r: 3.2, fill: cssVar('--card', '#fff'), stroke: color, 'stroke-width': 2 })));
      });
    },

    bars: function (container, opts) {
      const w = 640, h = opts.height || 230;
      const pad = { t: 16, r: 12, b: 26, l: 34 };
      const svg = frame(container, w, h, opts);
      gridLines(svg, w, h, pad, 4, cssVar('--border', '#DCE6F1'));
      const values = opts.values || [];
      const hasData = values.some(v => v != null && v > 0);
      if (!hasData) { emptyNote(container, svg, w, h, opts.emptyText); return; }

      const max = Math.max(...values.filter(v => v != null), 1);
      const n = values.length;
      const slot = (w - pad.l - pad.r) / n;
      const bw = Math.min(30, slot * .5);
      values.forEach((v, i) => {
        if (v == null) return;
        const bh = (v / max) * (h - pad.t - pad.b);
        const x = pad.l + slot * i + (slot - bw) / 2;
        const r = Math.min(6, bw / 2);
        svg.appendChild(el('rect', {
          x, y: h - pad.b - bh, width: bw, height: Math.max(2, bh), rx: r,
          fill: opts.color || cssVar('--sky-400', '#4FA9E8'), opacity: .9
        }));
      });
    },

    ring: function (opts) {
      const size = opts.size || 132, stroke = opts.stroke || 11;
      const r = (size - stroke) / 2, c = 2 * Math.PI * r;
      const pct = Math.max(0, Math.min(100, opts.percent || 0));
      const dash = (pct / 100) * c;
      const track = opts.track || 'rgba(255,255,255,.18)';
      const color = opts.color || '#5AC8FA';
      return '' +
        '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(opts.label || '') + '">' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + track + '" stroke-width="' + stroke + '"/>' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke +
        '" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) +
        '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
        '<text x="50%" y="47%" text-anchor="middle" fill="#fff" font-size="' + (size * .21) + '" font-weight="700" font-family="inherit">' + (opts.value || '—') + '</text>' +
        '<text x="50%" y="64%" text-anchor="middle" fill="rgba(255,255,255,.65)" font-size="' + (size * .085) + '" font-family="inherit">' + (opts.caption || '') + '</text>' +
        '</svg>';
    },

    spark: function (values, color) {
      const w = 140, h = 34;
      const vals = (values || []).filter(v => v != null);
      const stroke = color || cssVar('--sky-400', '#4FA9E8');
      if (vals.length < 2) {
        return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '">' +
          '<line x1="0" y1="' + (h - 4) + '" x2="' + w + '" y2="' + (h - 4) + '" stroke="' + cssVar('--border', '#DCE6F1') + '" stroke-dasharray="4 4"/></svg>';
      }
      const min = Math.min(...vals), max = Math.max(...vals);
      const X = i => (i / (vals.length - 1)) * (w - 4) + 2;
      const Y = v => h - 4 - ((v - min) / (max - min || 1)) * (h - 10);
      const d = vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
      return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none">' +
        '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
  };

  window.Charts = Charts;
})();
