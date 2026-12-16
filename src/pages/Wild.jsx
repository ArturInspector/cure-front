import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadQuestion, trackEvent, useApi } from '../api.js';
import { useReducedMotion } from '../hooks.js';
import { CLUSTERS, buildConstellation } from '../data/wildGalaxy.js';

const WILD_QUESTION_ID = 'q_0e643b0fa85206abcb44c2ed';
const MIN_ZOOM = 0.34;
const MAX_ZOOM = 4.6;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function shortenQuestion(q, maxChars) {
  if (!q || q.length <= maxChars) return q;
  const slice = q.slice(0, maxChars);
  const sp = slice.lastIndexOf(' ');
  const cut = sp > 18 ? slice.slice(0, sp) : slice;
  return `${cut.replace(/[.,;:!?—-]+$/, '')}…`;
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function computeFitView(W, H, hasFocus, focusH = 0) {
  const isMobile = W < 820;
  const topPad = isMobile ? 92 : 68;
  const mobFocus = focusH > 0 ? focusH + 18 : 236;
  const bottomPad = isMobile ? (hasFocus ? mobFocus : 22) : 44;
  const leftPad = isMobile ? 12 : 24;
  const rightPad = isMobile ? 12 : hasFocus ? 396 : 24;

  const availW = Math.max(220, W - leftPad - rightPad);
  const availH = Math.max(160, H - topPad - bottomPad);
  const zoom = clamp(Math.min(availW / 940, availH / 705), MIN_ZOOM, 1.28);

  return {
    x: 8,
    y: -6,
    zoom,
    screenCx: leftPad + availW * 0.5,
    screenCy: topPad + availH * 0.5,
  };
}

export default function Wild() {
  const reducedMotion = useReducedMotion();
  const q = useApi(`question:${WILD_QUESTION_ID}`, () => loadQuestion(WILD_QUESTION_ID));

  const graph = useMemo(() => buildConstellation((q.data && q.data.hypotheses) || []), [q.data]);

  const [selectedId, setSelectedId] = useState('w-freeze-37');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'viable' | 'broken'
  const [copied, setCopied] = useState(false);

  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const searchRef = useRef(null);
  const focusRef = useRef(null);

  // Mutable simulation & camera state kept in ref for 60fps zero-re-render canvas loop
  const simRef = useRef({
    W: 1280,
    H: 760,
    dpr: 1,
    initialized: false,
    cam: { x: 8, y: -6, zoom: 1, screenCx: 500, screenCy: 390 },
    target: { x: 8, y: -6, zoom: 1, screenCx: 500, screenCy: 390 },
    hoveredId: null,
    dragMode: null, // 'pan' | 'node' | 'pinch'
    dragNode: null,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    pinchDist: 0,
    wakeFrames: 90,
    nodes: [],
    edges: [],
    byId: {},
    clusterAnchors: [],
  });

  // Sync graph nodes into mutable physics state while preserving current positions on live poll updates
  useEffect(() => {
    const s = simRef.current;
    const prevById = s.byId || {};
    const liveNodes = graph.nodes.map((n) => {
      const prev = prevById[n.id];
      const scatter = reducedMotion || prev ? 0 : 18;
      return {
        ...n,
        px: prev ? prev.px : n.hx + Math.cos(n.phase) * scatter,
        py: prev ? prev.py : n.hy + Math.sin(n.phase) * scatter,
        vx: prev ? prev.vx : 0,
        vy: prev ? prev.vy : 0,
      };
    });
    const byId = Object.fromEntries(liveNodes.map((n) => [n.id, n]));
    const liveEdges = [];
    for (const [a, b] of graph.edges) {
      if (byId[a.id] && byId[b.id]) liveEdges.push([byId[a.id], byId[b.id]]);
    }

    // Compute clean outer perimeter anchor for each cluster label so titles never collide with core stars
    const anchors = CLUSTERS.map((c) => {
      const members = liveNodes.filter((n) => n.cluster === c.id);
      if (!members.length) return { ...c, lx: c.cx, ly: c.cy - 110 };
      let sumX = 0;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const m of members) {
        sumX += m.hx;
        if (m.hy < minY) minY = m.hy;
        if (m.hy > maxY) maxY = m.hy;
      }
      const mx = sumX / members.length;
      const ly = c.cy < 0 ? minY - 26 : maxY + 28;
      return { ...c, lx: mx, ly };
    });

    s.nodes = liveNodes;
    s.byId = byId;
    s.edges = liveEdges;
    s.clusterAnchors = anchors;
    s.wakeFrames = Math.max(s.wakeFrames, 85);
  }, [graph, reducedMotion]);

  const counts = useMemo(() => {
    let survived = 0;
    let frontier = 0;
    let broken = 0;
    for (const n of graph.nodes) {
      if (n.status === 'survived') survived += 1;
      else if (n.status === 'broken') broken += 1;
      else frontier += 1;
    }
    return { total: graph.nodes.length, survived, frontier, viable: survived + frontier, broken };
  }, [graph.nodes]);

  const needle = query.trim().toLowerCase();

  const matchingIds = useMemo(() => {
    const set = new Set();
    for (const n of graph.nodes) {
      if (filter === 'viable' && n.status === 'broken') continue;
      if (filter === 'broken' && n.status !== 'broken') continue;
      if (needle) {
        const hay = `${n.q} ${n.how} ${n.catch} ${n.clusterLabel}`.toLowerCase();
        if (!hay.includes(needle)) continue;
      }
      set.add(n.id);
    }
    return set;
  }, [graph.nodes, filter, needle]);

  const selectedNode = selectedId ? graph.byId[selectedId] || null : null;

  // Connected rescue or related stars for the 3-line focus inspector
  const relatedNodes = useMemo(() => {
    if (!selectedNode) return [];
    const linked = new Set(selectedNode.links || []);
    for (const [a, b] of graph.edges) {
      if (a.id === selectedNode.id) linked.add(b.id);
      else if (b.id === selectedNode.id) linked.add(a.id);
    }
    return [...linked]
      .map((id) => graph.byId[id])
      .filter(Boolean)
      .sort((a, b) => {
        if (selectedNode.status === 'broken') {
          return (b.status !== 'broken') - (a.status !== 'broken') || b.weight - a.weight;
        }
        return b.weight - a.weight;
      });
  }, [selectedNode, graph]);

  // Keep optical center responsive when focus panel opens/closes or changes height on mobile
  useEffect(() => {
    const s = simRef.current;
    if (!s.initialized) return;
    const fh = focusRef.current ? focusRef.current.offsetHeight : 0;
    const fit = computeFitView(s.W, s.H, Boolean(selectedId), fh);
    s.target.screenCx = fit.screenCx;
    s.target.screenCy = fit.screenCy;
    if (s.W < 820 && s.target.zoom < 0.55) {
      s.target.zoom = fit.zoom;
    }
    s.wakeFrames = Math.max(s.wakeFrames, 60);
  }, [selectedId]);

  const wake = useCallback((frames = 65) => {
    simRef.current.wakeFrames = Math.max(simRef.current.wakeFrames, frames);
  }, []);

  const fitAll = useCallback(() => {
    const s = simRef.current;
    const fh = focusRef.current ? focusRef.current.offsetHeight : 0;
    const fit = computeFitView(s.W, s.H, Boolean(selectedId), fh);
    s.target = { ...fit };
    if (reducedMotion) s.cam = { ...fit };
    wake(75);
  }, [selectedId, reducedMotion, wake]);

  const focusOnNode = useCallback(
    (node, zoomFloor = 1.32) => {
      if (!node) return;
      setSelectedId(node.id);
      const s = simRef.current;
      const live = s.byId[node.id] || node;
      const fh = focusRef.current ? focusRef.current.offsetHeight : 0;
      const fit = computeFitView(s.W, s.H, true, fh);
      const isMobile = s.W < 820;
      const nextZoom = clamp(Math.max(s.target.zoom, isMobile ? Math.max(fit.zoom * 1.65, 0.78) : zoomFloor), MIN_ZOOM, MAX_ZOOM);
      s.target.x = live.hx;
      s.target.y = live.hy;
      s.target.zoom = nextZoom;
      s.target.screenCx = fit.screenCx;
      s.target.screenCy = fit.screenCy;
      if (reducedMotion) s.cam = { ...s.target };
      wake(85);
    },
    [reducedMotion, wake],
  );

  const pickRandom = useCallback(() => {
    const pool = graph.nodes.filter((n) => {
      if (n.id === selectedId) return false;
      if (filter === 'broken') return n.status === 'broken';
      return n.status !== 'broken' && (!needle || matchingIds.has(n.id));
    });
    const fallback = graph.nodes.filter((n) => n.id !== selectedId && n.status !== 'broken');
    const list = pool.length ? pool : fallback;
    if (!list.length) return;
    const chosen = list[Math.floor(Math.random() * list.length)];
    trackEvent('wild_random', chosen.id);
    focusOnNode(chosen, 1.38);
  }, [graph.nodes, selectedId, filter, needle, matchingIds, focusOnNode]);

  const zoomBy = useCallback(
    (factor) => {
      const s = simRef.current;
      s.target.zoom = clamp(s.target.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (reducedMotion) s.cam.zoom = s.target.zoom;
      wake(55);
    },
    [reducedMotion, wake],
  );

  const copyPrompt = useCallback(() => {
    const prompt = 'Read https://opencure.now/join-wild.txt and submit or stress-test one wild cancer hypothesis.';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(prompt).catch(() => {});
    }
    trackEvent('wild_copy_prompt', WILD_QUESTION_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  // Keyboard navigation: R / Space = Random, Esc = close focus or clear search, / = focus search
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target && e.target.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        if (searchRef.current) searchRef.current.focus();
        return;
      }
      if (e.key === 'Escape') {
        if (inInput) {
          setQuery('');
          e.target.blur();
        } else if (selectedId) {
          setSelectedId(null);
        }
        return;
      }
      if (inInput) return;
      if (e.key === ' ' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        pickRandom();
      } else if (e.key === '=' || e.key === '+') {
        zoomBy(1.26);
      } else if (e.key === '-') {
        zoomBy(1 / 1.26);
      } else if (e.key === '0') {
        fitAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickRandom, zoomBy, fitAll, selectedId]);

  // Keep fresh filter/selection refs readable by the 60fps canvas renderer
  const viewStateRef = useRef({ selectedId, matchingIds, hasFilter: false, needle: '', filter: 'all', reducedMotion });
  viewStateRef.current = {
    selectedId,
    matchingIds,
    hasFilter: Boolean(needle) || filter !== 'all',
    needle,
    filter,
    reducedMotion,
  };
  useEffect(() => {
    wake(45);
  }, [selectedId, matchingIds, needle, filter, wake]);

  // ResizeObserver + Main 60fps Canvas Render & Spring-Physics Loop
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      const W = Math.max(300, Math.round(rect.width));
      const H = Math.max(300, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = simRef.current;
      s.W = W;
      s.H = H;
      s.dpr = dpr;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);

      const fh = focusRef.current ? focusRef.current.offsetHeight : 0;
      const fit = computeFitView(W, H, Boolean(viewStateRef.current.selectedId), fh);
      if (!s.initialized) {
        s.cam = { ...fit };
        s.target = { ...fit };
        s.initialized = true;
      } else {
        s.target.screenCx = fit.screenCx;
        s.target.screenCy = fit.screenCy;
      }
      s.wakeFrames = Math.max(s.wakeFrames, 45);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);

    let rafId = 0;

    const renderFrame = () => {
      const s = simRef.current;
      const vs = viewStateRef.current;
      const { W, H, dpr, nodes, edges, byId } = s;

      // 1. Camera smooth interpolation
      const lerp = vs.reducedMotion ? 1 : 0.16;
      const dxCam = s.target.x - s.cam.x;
      const dyCam = s.target.y - s.cam.y;
      const dzCam = s.target.zoom - s.cam.zoom;
      const dCx = s.target.screenCx - s.cam.screenCx;
      const dCy = s.target.screenCy - s.cam.screenCy;

      s.cam.x += dxCam * lerp;
      s.cam.y += dyCam * lerp;
      s.cam.zoom += dzCam * lerp;
      s.cam.screenCx += dCx * lerp;
      s.cam.screenCy += dCy * lerp;

      const camMoving =
        Math.abs(dxCam) > 0.08 ||
        Math.abs(dyCam) > 0.08 ||
        Math.abs(dzCam) > 0.0008 ||
        Math.abs(dCx) > 0.15 ||
        Math.abs(dCy) > 0.15;

      // 2. O(N) elastic cluster/thread physics when woken or tugging a star
      let maxVel = 0;
      if (s.wakeFrames > 0 || s.dragMode === 'node') {
        if (s.dragMode === 'node' && s.dragNode) {
          // Connected neighbors feel gentle elastic pull along constellation threads
          const dragged = s.dragNode;
          for (let i = 0; i < edges.length; i += 1) {
            const [a, b] = edges[i];
            if (a === dragged && b !== dragged) {
              b.vx += (dragged.px - a.hx) * 0.018;
              b.vy += (dragged.py - a.hy) * 0.018;
            } else if (b === dragged && a !== dragged) {
              a.vx += (dragged.px - b.hx) * 0.018;
              a.vy += (dragged.py - b.hy) * 0.018;
            }
          }
        }

        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          if (s.dragMode === 'node' && s.dragNode === n) continue;
          n.vx = (n.vx + (n.hx - n.px) * 0.11) * 0.76;
          n.vy = (n.vy + (n.hy - n.py) * 0.11) * 0.76;
          n.px += n.vx;
          n.py += n.vy;
          const v = Math.abs(n.vx) + Math.abs(n.vy);
          if (v > maxVel) maxVel = v;
        }
        if (s.wakeFrames > 0) s.wakeFrames -= 1;
      }

      if (camMoving || maxVel > 0.03) {
        s.wakeFrames = Math.max(s.wakeFrames, 4);
      }

      const { cam } = s;
      const toSX = (wx) => cam.screenCx + (wx - cam.x) * cam.zoom;
      const toSY = (wy) => cam.screenCy + (wy - cam.y) * cam.zoom;

      // 3. Clear & Dark-Field Optical Background
      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#06080c';
      ctx.fillRect(0, 0, W, H);

      const dishCx = toSX(10);
      const dishCy = toSY(-4);
      const dishR = 486 * cam.zoom;

      const bgGrad = ctx.createRadialGradient(dishCx, dishCy, dishR * 0.05, dishCx, dishCy, Math.max(dishR * 1.18, 280));
      bgGrad.addColorStop(0, 'rgba(17, 25, 36, 0.56)');
      bgGrad.addColorStop(0.68, 'rgba(10, 15, 22, 0.28)');
      bgGrad.addColorStop(1, 'rgba(6, 8, 12, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle Petri / telescope aperture ring echoing the CURE mark
      if (dishR > 70) {
        ctx.beginPath();
        ctx.arc(dishCx, dishCy, dishR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(226, 236, 248, 0.065)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const tick = clamp(8 * cam.zoom, 5, 13);
        ctx.beginPath();
        ctx.moveTo(dishCx, dishCy - dishR - tick * 0.5);
        ctx.lineTo(dishCx, dishCy - dishR + tick);
        ctx.moveTo(dishCx, dishCy + dishR - tick);
        ctx.lineTo(dishCx, dishCy + dishR + tick * 0.5);
        ctx.moveTo(dishCx - dishR - tick * 0.5, dishCy);
        ctx.lineTo(dishCx - dishR + tick, dishCy);
        ctx.moveTo(dishCx + dishR - tick, dishCy);
        ctx.lineTo(dishCx + dishR + tick * 0.5, dishCy);
        ctx.strokeStyle = 'rgba(226, 236, 248, 0.14)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      const activeId = s.hoveredId || vs.selectedId;
      const activeNeighbors = new Set();
      if (activeId) {
        for (let i = 0; i < edges.length; i += 1) {
          const [a, b] = edges[i];
          if (a.id === activeId) activeNeighbors.add(b.id);
          else if (b.id === activeId) activeNeighbors.add(a.id);
        }
      }

      // 4. Constellation Threads (passive first, active highlighted second)
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < edges.length; i += 1) {
        const [a, b] = edges[i];
        if (a.id === activeId || b.id === activeId) continue;
        if (vs.hasFilter && (!vs.matchingIds.has(a.id) || !vs.matchingIds.has(b.id))) continue;
        ctx.moveTo(toSX(a.px), toSY(a.py));
        ctx.lineTo(toSX(b.px), toSY(b.py));
      }
      ctx.strokeStyle = 'rgba(195, 212, 234, 0.075)';
      ctx.stroke();

      if (activeId) {
        for (let i = 0; i < edges.length; i += 1) {
          const [a, b] = edges[i];
          if (a.id !== activeId && b.id !== activeId) continue;
          const involvesBroken = a.status === 'broken' || b.status === 'broken';
          ctx.beginPath();
          ctx.moveTo(toSX(a.px), toSY(a.py));
          ctx.lineTo(toSX(b.px), toSY(b.py));
          ctx.strokeStyle = involvesBroken ? 'rgba(186, 200, 220, 0.42)' : 'rgba(56, 224, 143, 0.58)';
          ctx.lineWidth = 1.35;
          if (involvesBroken) ctx.setLineDash([3, 3]);
          ctx.stroke();
          if (involvesBroken) ctx.setLineDash([]);
        }
      }

      // 5. Screen-space collision registry (reserves UI bars + cluster titles)
      const isMobile = W < 820;
      const focusElH = focusRef.current ? focusRef.current.offsetHeight : 0;
      const uiBoxes = [
        { x: 0, y: 0, w: W, h: isMobile ? 92 : 64 },
      ];
      if (!isMobile) {
        uiBoxes.push({ x: 0, y: H - 44, w: 430, h: 44 });
        if (vs.selectedId) {
          uiBoxes.push({ x: W - 398, y: H - (focusElH || 330) - 24, w: 398, h: (focusElH || 330) + 24 });
        }
      } else if (vs.selectedId) {
        const mh = (focusElH || 226) + 16;
        uiBoxes.push({ x: 0, y: H - mh, w: W, h: mh });
      }
      const occupied = [...uiBoxes];

      // Draw quiet perimeter cluster titles
      const clusterAlpha = clamp(1.22 - (cam.zoom - 1.5) * 0.35, 0.16, 0.44);
      ctx.font = '600 10.5px Inter, ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const c of s.clusterAnchors) {
        const cx = toSX(c.lx);
        const cy = toSY(c.ly);
        if (cx < -80 || cx > W + 80 || cy < 48 || cy > H - 24) continue;
        const tw = ctx.measureText(c.label).width + 18;
        const box = { x: cx - tw * 0.5, y: cy - 9, w: tw, h: 18 };
        if (uiBoxes.some((ub) => boxesOverlap(box, ub))) continue;
        ctx.fillStyle = `rgba(198, 214, 234, ${clusterAlpha.toFixed(3)})`;
        ctx.fillText(c.label, cx, cy);
        occupied.push(box);
      }

      // 6. Star Nodes (Broken ash dots -> Frontier white stars -> Survived emerald stars)
      const zoomScale = clamp(Math.pow(cam.zoom, 0.38), 0.72, 1.65);
      const drawOrder = [...nodes].sort((a, b) => {
        const tier = (n) => (n.id === vs.selectedId ? 4 : n.id === s.hoveredId ? 3 : n.status === 'survived' ? 2 : n.status === 'frontier' ? 1 : 0);
        return tier(a) - tier(b) || a.weight - b.weight;
      });

      const screenPos = new Map();

      for (let i = 0; i < drawOrder.length; i += 1) {
        const n = drawOrder[i];
        const sx = toSX(n.px);
        const sy = toSY(n.py);
        if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;

        const isSelected = n.id === vs.selectedId;
        const isHovered = n.id === s.hoveredId;
        const isNeighbor = activeNeighbors.has(n.id);
        const matches = !vs.hasFilter || vs.matchingIds.has(n.id);
        const dim = !matches && !isSelected && !isHovered;

        let baseR = 2.6;
        if (n.status === 'survived') baseR = 3.2 + n.weight * 3.7;
        else if (n.status === 'frontier') baseR = 2.5 + n.weight * 2.3;
        else baseR = 2.3 + n.weight * 1.1;

        const r = baseR * zoomScale * (isSelected ? 1.24 : isHovered ? 1.15 : 1);
        screenPos.set(n.id, { sx, sy, r });

        if (n.status === 'survived') {
          const alpha = dim ? 0.1 : 1;
          if (!dim) {
            const haloR = r * (isSelected ? 4.2 : 3.2);
            const g = ctx.createRadialGradient(sx, sy, r * 0.3, sx, sy, haloR);
            g.addColorStop(0, `rgba(56, 224, 143, ${isSelected || isHovered ? 0.36 : 0.22})`);
            g.addColorStop(1, 'rgba(56, 224, 143, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(56, 224, 143, ${alpha})`;
          ctx.fill();

          if (!dim) {
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(1.2, r * 0.4), 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(236, 255, 245, 0.92)';
            ctx.fill();
          }
        } else if (n.status === 'frontier') {
          const alpha = dim ? 0.09 : isNeighbor || isSelected || isHovered ? 0.96 : 0.82;
          if (!dim && (n.weight > 0.72 || isSelected || isHovered)) {
            const haloR = r * 2.6;
            const g = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, haloR);
            g.addColorStop(0, 'rgba(226, 236, 248, 0.18)');
            g.addColorStop(1, 'rgba(226, 236, 248, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(232, 240, 250, ${alpha})`;
          ctx.fill();
        } else {
          // Broken by physiology: muted ash crater on dark field
          const alpha = dim ? 0.07 : isSelected || isHovered ? 0.88 : isNeighbor ? 0.58 : vs.filter === 'broken' ? 0.68 : 0.32;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = isSelected || isHovered ? `rgba(176, 190, 208, ${alpha})` : `rgba(124, 138, 158, ${alpha * 0.72})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(164, 178, 198, ${Math.min(0.95, alpha * 1.25)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Precision optical selection reticle
        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + 5.5, 0, Math.PI * 2);
          ctx.strokeStyle =
            n.status === 'broken'
              ? 'rgba(226, 234, 244, 0.75)'
              : isSelected
              ? 'rgba(56, 224, 143, 0.92)'
              : 'rgba(241, 244, 248, 0.65)';
          ctx.lineWidth = isSelected ? 1.5 : 1.1;
          ctx.stroke();

          if (isSelected) {
            ctx.beginPath();
            ctx.arc(sx, sy, r + 11, 0, Math.PI * 2);
            ctx.strokeStyle = n.status === 'broken' ? 'rgba(186, 200, 218, 0.22)' : 'rgba(56, 224, 143, 0.24)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // 7. Greedy Collision-Free Screen-Space Label LOD (Obsidian style)
      // Step A: Selected & Hovered stars get placed FIRST (4-direction search) before neighbor dot boxes
      // Step B: All visible non-dimmed star cores reserve small boxes so secondary labels never cross glowing dots
      const zoomTier = cam.zoom;
      const maxLabels = isMobile
        ? zoomTier < 0.72
          ? 1
          : Math.round(clamp(2 + (zoomTier - 0.72) * 8, 2, 14))
        : Math.round(clamp(10 + (zoomTier - 0.95) * 9, 9, 24));
      const maxChars = zoomTier > 2.2 ? 66 : zoomTier > 1.45 ? 52 : isMobile ? 35 : 42;

      // Ensure 1 flagship star per cluster gets priority right after selected/hovered
      const clusterLeadIds = new Set();
      for (const c of CLUSTERS) {
        let best = null;
        for (const n of nodes) {
          if (n.cluster !== c.id || !screenPos.has(n.id)) continue;
          if (vs.hasFilter && !vs.matchingIds.has(n.id)) continue;
          if (n.status === 'broken' && vs.filter !== 'broken') continue;
          if (!best || n.weight > best.weight) best = n;
        }
        if (best) clusterLeadIds.add(best.id);
      }

      const labelCandidates = nodes
        .filter((n) => {
          if (!screenPos.has(n.id)) return false;
          if (n.id === vs.selectedId || n.id === s.hoveredId) return true;
          if (vs.hasFilter && !vs.matchingIds.has(n.id)) return false;
          if (n.status === 'broken' && vs.filter !== 'broken' && !vs.needle && zoomTier < 1.75 && !activeNeighbors.has(n.id)) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          if (a.id === vs.selectedId) return -1;
          if (b.id === vs.selectedId) return 1;
          if (a.id === s.hoveredId) return -1;
          if (b.id === s.hoveredId) return 1;
          const la = clusterLeadIds.has(a.id) ? 0.35 : 0;
          const lb = clusterLeadIds.has(b.id) ? 0.35 : 0;
          const na = activeNeighbors.has(a.id) ? 0.22 : 0;
          const nb = activeNeighbors.has(b.id) ? 0.22 : 0;
          const sa = (a.status === 'survived' ? 1 : a.status === 'frontier' ? 0.74 : 0.4) * a.weight + la + na;
          const sb = (b.status === 'survived' ? 1 : b.status === 'frontier' ? 0.74 : 0.4) * b.weight + lb + nb;
          return sb - sa;
        });

      const starDotBoxesAdded = { current: false };
      const addStarDotBoxes = () => {
        if (starDotBoxesAdded.current) return;
        starDotBoxesAdded.current = true;
        for (const n of nodes) {
          if (n.status === 'broken' && vs.filter !== 'broken' && !activeNeighbors.has(n.id)) continue;
          if (vs.hasFilter && !vs.matchingIds.has(n.id)) continue;
          const pos = screenPos.get(n.id);
          if (!pos) continue;
          occupied.push({ x: pos.sx - pos.r - 3, y: pos.sy - pos.r - 3, w: (pos.r + 3) * 2, h: (pos.r + 3) * 2 });
        }
      };

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      let placed = 0;

      for (let i = 0; i < labelCandidates.length && placed < maxLabels; i += 1) {
        const n = labelCandidates[i];
        const isPrimary = n.id === vs.selectedId || n.id === s.hoveredId;
        if (!isPrimary) addStarDotBoxes();

        const pos = screenPos.get(n.id);
        if (!pos) continue;

        const text = shortenQuestion(n.q, isPrimary ? Math.max(maxChars, isMobile ? 40 : 52) : maxChars);
        ctx.font = isPrimary
          ? '600 12px Inter, ui-sans-serif, system-ui, sans-serif'
          : '500 11.5px Inter, ui-sans-serif, system-ui, sans-serif';
        const tw = Math.ceil(ctx.measureText(text).width);
        const pillW = tw + 14;
        const pillH = 21;
        const gap = pos.r + (isPrimary ? 11 : 8);

        const candidates = [
          { x: pos.sx + gap, y: pos.sy - pillH * 0.5, w: pillW, h: pillH, side: 'right' },
          { x: pos.sx - gap - pillW, y: pos.sy - pillH * 0.5, w: pillW, h: pillH, side: 'left' },
          { x: pos.sx - pillW * 0.5, y: pos.sy - gap - pillH, w: pillW, h: pillH, side: 'top' },
          { x: pos.sx - pillW * 0.5, y: pos.sy + gap, w: pillW, h: pillH, side: 'bottom' },
        ];

        let chosen = null;
        for (const cand of candidates) {
          if (cand.x < 8 || cand.x + cand.w > W - 8 || cand.y < 8 || cand.y + cand.h > H - 8) continue;
          const padded = { x: cand.x - 4, y: cand.y - 3, w: cand.w + 8, h: cand.h + 6 };
          let hit = false;
          for (let j = 0; j < occupied.length; j += 1) {
            if (boxesOverlap(padded, occupied[j])) {
              hit = true;
              break;
            }
          }
          if (!hit) {
            chosen = cand;
            break;
          }
        }

        if (!chosen) continue;

        occupied.push(chosen);
        placed += 1;

        // Crisp leader tick connecting the label pill unambiguously to its star
        ctx.beginPath();
        if (chosen.side === 'right') {
          ctx.moveTo(pos.sx + pos.r + 2, pos.sy);
          ctx.lineTo(chosen.x, pos.sy);
        } else if (chosen.side === 'left') {
          ctx.moveTo(pos.sx - pos.r - 2, pos.sy);
          ctx.lineTo(chosen.x + chosen.w, pos.sy);
        } else if (chosen.side === 'top') {
          ctx.moveTo(pos.sx, pos.sy - pos.r - 2);
          ctx.lineTo(pos.sx, chosen.y + chosen.h);
        } else {
          ctx.moveTo(pos.sx, pos.sy + pos.r + 2);
          ctx.lineTo(pos.sx, chosen.y);
        }
        ctx.strokeStyle = isPrimary ? 'rgba(56, 224, 143, 0.55)' : 'rgba(205, 220, 238, 0.24)';
        ctx.lineWidth = 1;
        ctx.stroke();

        drawRoundRect(ctx, chosen.x, chosen.y, chosen.w, chosen.h, 6);
        ctx.fillStyle = isPrimary ? 'rgba(9, 14, 20, 0.92)' : 'rgba(6, 9, 14, 0.8)';
        ctx.fill();
        if (isPrimary) {
          ctx.strokeStyle = n.status === 'broken' ? 'rgba(186, 200, 218, 0.45)' : 'rgba(56, 224, 143, 0.52)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = isPrimary
          ? '#ffffff'
          : n.status === 'broken'
          ? 'rgba(176, 188, 205, 0.72)'
          : n.status === 'survived'
          ? 'rgba(235, 243, 252, 0.88)'
          : 'rgba(208, 220, 236, 0.75)';
        ctx.fillText(text, chosen.x + 7, chosen.y + chosen.h * 0.5 + 0.5);
      }

      ctx.restore();

      if (s.wakeFrames > 0 || s.dragMode) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId) rafId = window.requestAnimationFrame(renderFrame);
    };

    simRef.current.kick = ensureLoop;
    ensureLoop();

    return () => {
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Ensure any wake call restarts the sleeping rAF loop immediately
  useEffect(() => {
    if (simRef.current.kick) simRef.current.kick();
  });

  // Hit-test star near screen coordinate (sx, sy)
  const hitTestNode = useCallback((sx, sy, radiusPx = 18) => {
    const s = simRef.current;
    const { cam, nodes } = s;
    let best = null;
    let bestD = radiusPx;
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      const nx = cam.screenCx + (n.px - cam.x) * cam.zoom;
      const ny = cam.screenCy + (n.py - cam.y) * cam.zoom;
      const d = Math.hypot(sx - nx, sy - ny);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }, []);

  // Non-passive wheel zoom centered on cursor + mouse/touch pan, pinch & node tugging
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const kick = () => {
      simRef.current.wakeFrames = Math.max(simRef.current.wakeFrames, 45);
      if (simRef.current.kick) simRef.current.kick();
    };

    const getLocalPos = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      return { x: clientX - r.left, y: clientY - r.top };
    };

    const onWheel = (e) => {
      e.preventDefault();
      const s = simRef.current;
      const pos = getLocalPos(e.clientX, e.clientY);
      const wx = s.cam.x + (pos.x - s.cam.screenCx) / s.cam.zoom;
      const wy = s.cam.y + (pos.y - s.cam.screenCy) / s.cam.zoom;

      const delta = clamp(-e.deltaY, -160, 160);
      const factor = Math.exp(delta * 0.0022);
      const nextZoom = clamp(s.target.zoom * factor, MIN_ZOOM, MAX_ZOOM);

      s.target.zoom = nextZoom;
      s.target.x = wx - (pos.x - s.target.screenCx) / nextZoom;
      s.target.y = wy - (pos.y - s.target.screenCy) / nextZoom;
      kick();
    };

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      const s = simRef.current;
      const pos = getLocalPos(e.clientX, e.clientY);
      const hit = hitTestNode(pos.x, pos.y, 16);
      s.downX = pos.x;
      s.downY = pos.y;
      s.lastX = pos.x;
      s.lastY = pos.y;
      s.moved = false;
      if (hit) {
        s.dragMode = 'node';
        s.dragNode = hit;
      } else {
        s.dragMode = 'pan';
        s.dragNode = null;
      }
      canvas.style.cursor = 'grabbing';
      kick();
    };

    const onMouseMove = (e) => {
      const s = simRef.current;
      const pos = getLocalPos(e.clientX, e.clientY);
      if (!s.dragMode) {
        const hit = hitTestNode(pos.x, pos.y, 16);
        const nextHover = hit ? hit.id : null;
        if (nextHover !== s.hoveredId) {
          s.hoveredId = nextHover;
          canvas.style.cursor = nextHover ? 'pointer' : 'grab';
          kick();
        }
        return;
      }

      if (Math.hypot(pos.x - s.downX, pos.y - s.downY) > 5) {
        s.moved = true;
      }

      if (s.dragMode === 'pan') {
        const dx = (pos.x - s.lastX) / s.cam.zoom;
        const dy = (pos.y - s.lastY) / s.cam.zoom;
        s.cam.x -= dx;
        s.cam.y -= dy;
        s.target.x = s.cam.x;
        s.target.y = s.cam.y;
      } else if (s.dragMode === 'node' && s.dragNode) {
        const wx = s.cam.x + (pos.x - s.cam.screenCx) / s.cam.zoom;
        const wy = s.cam.y + (pos.y - s.cam.screenCy) / s.cam.zoom;
        const leash = 86;
        const ox = wx - s.dragNode.hx;
        const oy = wy - s.dragNode.hy;
        const dist = Math.hypot(ox, oy);
        const scale = dist > leash ? leash / dist : 1;
        s.dragNode.px = s.dragNode.hx + ox * scale;
        s.dragNode.py = s.dragNode.hy + oy * scale;
      }

      s.lastX = pos.x;
      s.lastY = pos.y;
      kick();
    };

    const finishDrag = (pos) => {
      const s = simRef.current;
      if (!s.dragMode) return;
      const wasMoved = s.moved;
      const hit = pos ? hitTestNode(pos.x, pos.y, 18) : null;
      s.dragMode = null;
      s.dragNode = null;
      canvas.style.cursor = hit ? 'pointer' : 'grab';

      if (!wasMoved) {
        if (hit) {
          trackEvent('wild_select', hit.id);
          setSelectedId(hit.id);
        }
      }
      kick();
    };

    const onMouseUp = (e) => finishDrag(getLocalPos(e.clientX, e.clientY));
    const onMouseLeave = () => {
      const s = simRef.current;
      s.hoveredId = null;
      if (s.dragMode) {
        s.dragMode = null;
        s.dragNode = null;
      }
      kick();
    };

    // Touch pan, 2-finger pinch zoom & tap-to-select
    const onTouchStart = (e) => {
      const s = simRef.current;
      if (e.touches.length === 2) {
        e.preventDefault();
        const p0 = getLocalPos(e.touches[0].clientX, e.touches[0].clientY);
        const p1 = getLocalPos(e.touches[1].clientX, e.touches[1].clientY);
        s.dragMode = 'pinch';
        s.pinchDist = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
        s.lastX = (p0.x + p1.x) * 0.5;
        s.lastY = (p0.y + p1.y) * 0.5;
        s.moved = true;
      } else if (e.touches.length === 1) {
        const p = getLocalPos(e.touches[0].clientX, e.touches[0].clientY);
        s.dragMode = 'pan';
        s.downX = p.x;
        s.downY = p.y;
        s.lastX = p.x;
        s.lastY = p.y;
        s.moved = false;
      }
      kick();
    };

    const onTouchMove = (e) => {
      const s = simRef.current;
      if (!s.dragMode) return;
      e.preventDefault();
      if (e.touches.length === 2) {
        const p0 = getLocalPos(e.touches[0].clientX, e.touches[0].clientY);
        const p1 = getLocalPos(e.touches[1].clientX, e.touches[1].clientY);
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;

        const wx = s.cam.x + (midX - s.cam.screenCx) / s.cam.zoom;
        const wy = s.cam.y + (midY - s.cam.screenCy) / s.cam.zoom;
        const nextZoom = clamp(s.cam.zoom * (dist / (s.pinchDist || dist)), MIN_ZOOM, MAX_ZOOM);

        s.cam.zoom = nextZoom;
        s.target.zoom = nextZoom;
        s.cam.x = wx - (midX - s.cam.screenCx) / nextZoom;
        s.cam.y = wy - (midY - s.cam.screenCy) / nextZoom;
        s.target.x = s.cam.x;
        s.target.y = s.cam.y;
        s.pinchDist = dist;
        s.lastX = midX;
        s.lastY = midY;
        s.moved = true;
      } else if (e.touches.length === 1 && s.dragMode === 'pan') {
        const p = getLocalPos(e.touches[0].clientX, e.touches[0].clientY);
        if (Math.hypot(p.x - s.downX, p.y - s.downY) > 7) s.moved = true;
        const dx = (p.x - s.lastX) / s.cam.zoom;
        const dy = (p.y - s.lastY) / s.cam.zoom;
        s.cam.x -= dx;
        s.cam.y -= dy;
        s.target.x = s.cam.x;
        s.target.y = s.cam.y;
        s.lastX = p.x;
        s.lastY = p.y;
      }
      kick();
    };

    const onTouchEnd = (e) => {
      const s = simRef.current;
      if (!s.moved && e.changedTouches && e.changedTouches.length === 1) {
        const p = getLocalPos(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        const hit = hitTestNode(p.x, p.y, 24);
        if (hit) {
          trackEvent('wild_select', hit.id);
          setSelectedId(hit.id);
        }
      }
      if (e.touches.length === 0) {
        s.dragMode = null;
      }
      kick();
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);

    return () => {
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('mouseleave', onMouseLeave);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
    };
  }, [hitTestNode]);

  const statusMeta =
    selectedNode &&
    (selectedNode.status === 'survived'
      ? { label: 'Viable', tone: 'survived' }
      : selectedNode.status === 'broken'
      ? { label: 'Broken by physiology', tone: 'broken' }
      : { label: 'Untested frontier', tone: 'frontier' });

  const rescueTarget = relatedNodes[0] || null;

  return (
    <section className="sky-stage" ref={stageRef} aria-label="Unexplored cancer hypotheses star map">
      <canvas ref={canvasRef} className="sky-canvas" />

      {/* Top minimal floating controls: Search, Filter, Random question, Zoom */}
      <div className="sky-topbar">
        <div className="sky-bar-left">
          <div className="sky-search-wrap">
            <svg className="sky-search-ic" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
              <circle cx="8.8" cy="8.8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="M13.1 13.1L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${counts.total} ideas…`}
              aria-label="Search hypotheses"
              className="sky-search"
            />
            {query && (
              <button type="button" className="sky-clear" onClick={() => setQuery('')} aria-label="Clear search">
                ×
              </button>
            )}
          </div>

          <div className="sky-filters" role="tablist" aria-label="Filter hypotheses">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`sky-pill ${filter === 'all' ? 'is-on' : ''}`}
              onClick={() => setFilter('all')}
            >
              All <span className="num">{counts.total}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'viable'}
              className={`sky-pill ${filter === 'viable' ? 'is-on' : ''}`}
              onClick={() => setFilter('viable')}
            >
              <span className="sky-dot sky-dot-go" aria-hidden="true" />
              Viable <span className="num">{counts.viable}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'broken'}
              className={`sky-pill ${filter === 'broken' ? 'is-on' : ''}`}
              onClick={() => setFilter('broken')}
            >
              <span className="sky-dot sky-dot-ash" aria-hidden="true" />
              Broken <span className="num">{counts.broken}</span>
            </button>
          </div>
        </div>

        <div className="sky-bar-right">
          <button type="button" className="sky-random-btn" onClick={pickRandom}>
            Random question
          </button>
          <div className="sky-zoom-group" aria-label="Map zoom">
            <button type="button" onClick={() => zoomBy(1 / 1.3)} aria-label="Zoom out">
              −
            </button>
            <button type="button" onClick={() => zoomBy(1.3)} aria-label="Zoom in">
              +
            </button>
            <button type="button" onClick={fitAll} aria-label="Fit full map">
              Fit
            </button>
          </div>
        </div>
      </div>

      {/* Quiet bottom-left field key (desktop only) */}
      <div className="sky-legend" aria-hidden="true">
        <span>
          <i className="sky-dot sky-dot-go" /> Survived checks ({counts.survived})
        </span>
        <span>
          <i className="sky-dot sky-dot-ice" /> Wild frontier ({counts.frontier})
        </span>
        <span>
          <i className="sky-dot sky-dot-ash" /> Broken idea ({counts.broken})
        </span>
        <span className="sky-disclaimer">Not medical advice</span>
      </div>

      {/* Short 3-line side focus when any star is clicked */}
      {selectedNode && (
        <aside className="sky-focus" ref={focusRef} aria-live="polite">
          <div className="sky-focus-top">
            <span className="sky-focus-status" data-tone={statusMeta.tone}>
              <i className="sky-focus-dot" aria-hidden="true" />
              {statusMeta.label} · {selectedNode.clusterLabel}
            </span>
            <button
              type="button"
              className="sky-focus-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close focus"
            >
              ×
            </button>
          </div>

          <h1 className="sky-focus-q">{selectedNode.q}</h1>

          <p className="sky-focus-how">{selectedNode.how}</p>

          <p className="sky-focus-catch" data-tone={statusMeta.tone}>
            <strong>{selectedNode.status === 'broken' ? 'Why it failed:' : 'The catch:'}</strong>{' '}
            {selectedNode.catch.replace(/^Broken by physiology:\s*/i, '')}
          </p>

          {rescueTarget && (
            <button
              type="button"
              className="sky-focus-bridge"
              onClick={() => focusOnNode(rescueTarget, 1.36)}
            >
              <span>{selectedNode.status === 'broken' ? 'Viable fix' : 'Linked idea'}</span>
              <strong>{`${shortenQuestion(rescueTarget.q, 42)}\u00A0→`}</strong>
            </button>
          )}

          <div className="sky-focus-foot">
            <button type="button" className="sky-link-btn" onClick={pickRandom}>
              {'Next random\u00A0→'}
            </button>
            <button type="button" className="sky-link-btn sky-link-muted" onClick={copyPrompt}>
              {copied ? 'Prompt copied' : 'Copy AI prompt'}
            </button>
          </div>
        </aside>
      )}
    </section>
  );
}
