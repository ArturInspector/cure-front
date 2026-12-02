import { useEffect, useRef, useState } from 'react';
import { channelOf } from '../model.js';
import { useReducedMotion } from '../hooks.js';

const COL = { checked: '#5cf2a6', open: '#6f97ff', working: '#f2b54a', stopped: '#5d6672' };
const ORDER = { checked: 0, working: 1, open: 2, stopped: 3 };

/* Every task as one cell under the lens; checked ones sit at the centre and glow. */
export function Dish({ tasks, onPick, centered = false, selected = null, className = 'dish' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [tip, setTip] = useState(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !tasks.length) return undefined;
    const ctx = cv.getContext('2d');
    const sorted = [...tasks].sort((a, b) => ORDER[channelOf(a)] - ORDER[channelOf(b)]);
    let cells = [];
    let W = 0;
    let H = 0;
    let R = 0;
    let cx = 0;
    let cy = 0;
    let hover = null;
    let raf = 0;
    let visible = true;

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wide = !centered && W >= 900;
      R = centered ? Math.min(W, H) * 0.44 : Math.min(wide ? W * 0.3 : W * 0.44, H * 0.42);
      cx = wide ? W * 0.68 : W * 0.5;
      cy = centered || wide ? H * 0.5 : H * 0.34;
      const n = sorted.length;
      const ga = Math.PI * (3 - Math.sqrt(5));
      const size = Math.max(4, Math.min(R * 0.11, (R * 1.7) / Math.sqrt(n)));
      cells = sorted.map((t, i) => {
        const r = R * 0.92 * Math.sqrt((i + 0.5) / n);
        const a = i * ga;
        return {
          t,
          ch: channelOf(t),
          x: cx + r * Math.cos(a),
          y: cy + r * Math.sin(a),
          s: size * (0.82 + ((i * 37) % 10) / 28),
          ph: i * 1.7,
        };
      });
    };

    const draw = (time) => {
      ctx.clearRect(0, 0, W, H);
      // the dish rim and a faint focus ring
      ctx.strokeStyle = 'rgba(160,190,255,.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.07, 0, 7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(160,190,255,.06)';
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.22, 0, 7);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      for (const c of cells) {
        const k = reduce ? 0 : time / 2400 + c.ph;
        const x = c.x + Math.sin(k) * 1.8;
        const y = c.y + Math.cos(k * 0.8) * 1.8;
        const col = COL[c.ch];
        const sel = selected && c.t.id === selected;
        const s = c.s * (c === hover || sel ? 1.45 : 1);
        if (sel) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(255,255,255,.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, s * 1.3, 0, 7);
          ctx.stroke();
          ctx.globalCompositeOperation = 'lighter';
        }
        const lit = c.ch === 'checked';
        const a = lit ? 0.55 + 0.15 * Math.sin(k * 1.3) : c.ch === 'working' ? 0.45 : 0.26;
        const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.4);
        g.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0'));
        g.addColorStop(1, col + '00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s * 2.4, 0, 7);
        ctx.fill();
        ctx.globalAlpha = lit ? 0.95 : 0.6;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x, y, s * 0.46, s * 0.38, c.ph, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!reduce && visible) raf = requestAnimationFrame(draw);
    };

    const pick = (e) => {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best = null;
      let bd = Infinity;
      for (const c of cells) {
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      return best && bd < Math.max(best.s * 1.4, 12) ? best : null;
    };
    const move = (e) => {
      hover = pick(e);
      cv.style.cursor = hover ? 'pointer' : '';
      setTip(hover ? { x: e.clientX, y: e.clientY, title: hover.t.title, ch: hover.ch } : null);
      if (reduce) draw(0);
    };
    const leave = () => {
      hover = null;
      setTip(null);
      if (reduce) draw(0);
    };
    const click = (e) => {
      const c = pick(e);
      if (c && onPick) onPick(c.t);
    };
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    });
    const onResize = () => {
      layout();
      if (reduce) draw(0);
    };

    layout();
    io.observe(cv);
    raf = requestAnimationFrame(draw);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerleave', leave);
    cv.addEventListener('click', click);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerleave', leave);
      cv.removeEventListener('click', click);
      window.removeEventListener('resize', onResize);
    };
  }, [tasks, onPick, reduce, centered, selected]);

  return (
    <>
      <canvas ref={ref} className={className} aria-hidden="true" />
      {tip ? (
        <div className="dish-tip" style={{ left: Math.min(tip.x + 14, window.innerWidth - 260), top: tip.y + 14 }}>
          <span className="ch" data-ch={tip.ch} />
          {tip.title}
        </div>
      ) : null}
    </>
  );
}
