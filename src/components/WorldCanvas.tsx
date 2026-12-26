import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { capLabel, gameGlobals, RARITY_PALETTE, type TravelPlan } from '../lib/gameGlobals';
import { gradient, panorama } from '../lib/panorama';
import { RamenBurst } from './RamenBurst';

export interface WorldCanvasHandle {
  say: (text: string, color?: string, ms?: number) => void;
  fadeBubble: () => void;
  hideBubble: () => void;
  spawnGain: (points: number, tier: string) => void;
  spawnBurst: (tier: string) => void;
}

interface ActiveBurst {
  id: number;
  tier: 'mythic' | 'legendary';
  x: number;
  y: number;
}

interface WorldCanvasProps {
  runnerId: number;
  distance: number;
  motionRef: React.MutableRefObject<(TravelPlan & { started: number }) | null>;
  onFrame: (d: number, ms: number) => void;
  logoClassName: string;
  showReset: boolean;
  resetText: string;
  isUnlimited?: boolean;
}

export const WorldCanvas = React.forwardRef<WorldCanvasHandle, WorldCanvasProps>(
  function WorldCanvas(
    { runnerId, distance, motionRef, onFrame, logoClassName, showReset, resetText, isUnlimited },
    ref,
  ) {
    const landRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const dekuCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const dekuImgsRef = useRef<{ idle: HTMLImageElement | null; run: HTMLImageElement | null }>({
      idle: null,
      run: null,
    });
    const ichigoImgsRef = useRef<{ idle: HTMLImageElement | null; run: HTMLImageElement | null }>({
      idle: null,
      run: null,
    });
    const bubbleRef = useRef<HTMLDivElement | null>(null);
    const popupsRef = useRef<HTMLDivElement | null>(null);
    const bubbleTimerRef = useRef<{ timer?: number; hideTimer?: number } | null>(null);
    const burstIdRef = useRef(0);
    const [bursts, setBursts] = useState<ActiveBurst[]>([]);
    const removeBurst = useCallback((id: number) => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, []);
    const propsRef = useRef({ runnerId, distance, onFrame });
    propsRef.current = { runnerId, distance, onFrame };

    useEffect(() => {
      const load = (src: string, onLoad: (img: HTMLImageElement) => void) => {
        const img = new Image();
        img.onload = () => onLoad(img);
        img.src = src;
      };
      load('/assets/deku-idle.png', (img) => {
        dekuImgsRef.current.idle = img;
      });
      load('/assets/deku-run.png', (img) => {
        dekuImgsRef.current.run = img;
      });
      load('/assets/ichigo-idle.png', (img) => {
        ichigoImgsRef.current.idle = img;
      });
      load('/assets/ichigo-run.png', (img) => {
        ichigoImgsRef.current.run = img;
      });
    }, []);

    const runnerMetrics = () => {
      const land = landRef.current;
      const deck = document.getElementById('deck');
      if (!land || !deck) return null;
      const width = land.clientWidth;
      const height = land.clientHeight;
      if (!width || !height) return null;
      const w = Math.max(300, Math.round((174 * width) / Math.max(1, height)));
      const scale = width / w;
      const sky = Math.max(0, Math.round(height / scale) - 174);
      return {
        width,
        height,
        rx: Math.round(w * 0.14) * scale,
        headY: (sky + (propsRef.current.runnerId === 2 ? 85 : 85)) * scale,
        scale,
      };
    };

    const buildPixelOval = (el: HTMLDivElement, color: string) => {
      const txt = el.querySelector('.bub-txt') as HTMLSpanElement | null;
      if (!txt) return;
      const px = 3;
      const tw = Math.max(24, txt.offsetWidth);
      const th = Math.max(12, txt.offsetHeight);
      let rx = Math.ceil((tw * 0.62) / px) + 3;
      const ry = Math.ceil((th * 0.82) / px) + 3;
      if (rx < ry + 4) rx = ry + 4;
      const tailH = 5;
      const W = (rx * 2 + 1) * px;
      const H = (ry * 2 + 1 + tailH) * px;
      const cx = rx;
      const cy = ry;
      const ns = 'http://www.w3.org/2000/svg';
      let svg = el.querySelector('svg.bub-svg') as SVGSVGElement | null;
      if (!svg) {
        svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'bub-svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('shape-rendering', 'crispEdges');
        el.prepend(svg);
      }
      svg.setAttribute('width', String(W));
      svg.setAttribute('height', String(H));
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.style.left = `${Math.round((el.offsetWidth - W) / 2)}px`;
      svg.style.top = `${Math.round((el.offsetHeight - (ry * 2 + 1) * px) / 2)}px`;
      svg.textContent = '';

      const r = (x: number, y: number, w: number, h: number, fill: string) => {
        const e = document.createElementNS(ns, 'rect');
        e.setAttribute('x', String(x * px));
        e.setAttribute('y', String(y * px));
        e.setAttribute('width', String(w * px));
        e.setAttribute('height', String(h * px));
        e.setAttribute('fill', fill);
        svg!.append(e);
      };

      for (let y = -ry; y <= ry; y++) {
        const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.32)) ** 2)));
        if (hw >= 0) r(cx - hw, cy + y, hw * 2 + 1, 1, '#13152f');
      }
      const tx = Math.max(3, cx - Math.round(rx * 0.42));
      r(tx - 1, cy + ry - 1, 5, 2, '#13152f');
      r(tx - 2, cy + ry + 1, 4, 2, '#13152f');
      r(tx - 3, cy + ry + 3, 3, 1, '#13152f');
      r(tx - 4, cy + ry + 4, 2, 1, '#13152f');

      for (let y = -(ry - 1); y <= ry - 1; y++) {
        const hw = Math.round((rx - 1) * Math.sqrt(Math.max(0, 1 - (y / (ry - 0.6)) ** 2)));
        if (hw >= 0) r(cx - hw, cy + y, hw * 2 + 1, 1, color);
      }
      const hy = -(ry - 2);
      const hhw = Math.max(2, Math.round((rx - 2) * Math.sqrt(Math.max(0, 1 - (hy / (ry - 0.5)) ** 2)) * 0.45));
      r(cx - hhw, cy + hy, Math.max(3, hhw), 1, 'rgba(255,255,255,0.42)');
      r(tx, cy + ry - 2, 3, 3, color);
      r(tx - 1, cy + ry + 1, 2, 2, color);
      r(tx - 2, cy + ry + 3, 1, 1, color);
      el.dataset.ovalExt = String(Math.round(((ry * 2 + 1) * px - el.offsetHeight) / 2 + tailH * px));
    };

    const positionBubble = () => {
      const b = bubbleRef.current;
      const m = runnerMetrics();
      if (!b || b.hidden || !m) return;
      const svg = b.querySelector('svg.bub-svg') as SVGSVGElement | null;
      const fullW = svg ? Number(svg.getAttribute('width')) : b.offsetWidth;
      const ext = Number(b.dataset.ovalExt || 28);
      const minLeft = Math.max(20, Math.round(fullW / 2) + 8);
      const targetX = m.rx + Math.max(30, 24 * m.scale);
      const bx = Math.min(m.width - minLeft, Math.max(minLeft, targetX));
      b.style.left = `${bx}px`;
      b.style.top = `${Math.max(46, m.headY - ext - 4)}px`;
    };

    useImperativeHandle(ref, () => ({
      say(text: string, color = '#fffef4', ms = 0) {
        const el = bubbleRef.current;
        if (!el) return;
        const clean = String(text || '').trim();
        if (!clean) return;
        if (bubbleTimerRef.current?.timer) clearTimeout(bubbleTimerRef.current.timer);
        if (bubbleTimerRef.current?.hideTimer) clearTimeout(bubbleTimerRef.current.hideTimer);
        let txt = el.querySelector('.bub-txt') as HTMLSpanElement | null;
        if (!txt) {
          txt = document.createElement('span');
          txt.className = 'bub-txt';
          el.append(txt);
        }
        txt.textContent = clean.length > 38 ? `${clean.slice(0, 37)}…` : clean;
        el.style.setProperty('--bub-bg', color || '#fffef4');
        el.className = 'pop';
        el.hidden = false;
        buildPixelOval(el, color || '#fffef4');
        positionBubble();
        if (ms > 0) {
          const timer = window.setTimeout(() => el.classList.add('fade'), Math.max(400, ms - 260));
          const hideTimer = window.setTimeout(() => {
            el.hidden = true;
            el.className = '';
            bubbleTimerRef.current = null;
          }, ms);
          bubbleTimerRef.current = { timer, hideTimer };
        } else {
          bubbleTimerRef.current = null;
        }
      },
      fadeBubble() {
        const el = bubbleRef.current;
        if (!el || el.hidden || el.classList.contains('fade')) return;
        if (bubbleTimerRef.current?.timer) clearTimeout(bubbleTimerRef.current.timer);
        if (bubbleTimerRef.current?.hideTimer) clearTimeout(bubbleTimerRef.current.hideTimer);
        el.classList.remove('pop');
        el.classList.add('fade');
        const hideTimer = window.setTimeout(() => {
          el.hidden = true;
          el.className = '';
          el.style.removeProperty('--bub-bg');
          bubbleTimerRef.current = null;
        }, 260);
        bubbleTimerRef.current = { hideTimer };
      },
      hideBubble() {
        const el = bubbleRef.current;
        if (!el) return;
        if (bubbleTimerRef.current?.timer) clearTimeout(bubbleTimerRef.current.timer);
        if (bubbleTimerRef.current?.hideTimer) clearTimeout(bubbleTimerRef.current.hideTimer);
        el.hidden = true;
        el.className = '';
        el.style.removeProperty('--bub-bg');
        bubbleTimerRef.current = null;
      },
      spawnGain(points: number, tier: string) {
        const host = popupsRef.current;
        const m = runnerMetrics();
        if (!host || !m || !points) return;
        const g = gameGlobals();
        const col = RARITY_PALETTE[g.tiers.indexOf(tier)] || '#ffe16a';
        const pts = Math.round(points / 10);
        const x = Math.min(m.width - 48, Math.max(54, Math.round(m.rx + Math.max(46, 38 * m.scale))));
        const y = Math.max(54, Math.round(m.headY + 10 * m.scale));
        const add = (text: string, cls: string, delay: number) => {
          const el = document.createElement('span');
          el.className = `up-pop${cls ? ` ${cls}` : ''}`;
          el.textContent = text;
          el.style.left = `${x}px`;
          el.style.top = `${y}px`;
          el.style.setProperty('--pop-col', col);
          el.style.setProperty('--pop-delay', `${delay}ms`);
          host.append(el);
          window.setTimeout(() => el.remove(), 2300 + delay);
        };
        add(`+${pts}`, '', 0);
        if (tier) add(capLabel(tier).toUpperCase(), 'tier', 130);
      },
      spawnBurst(tier: string) {
        if (tier !== 'mythic' && tier !== 'legendary') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const b = bubbleRef.current;
        const m = runnerMetrics();
        let x = 0;
        let y = 0;
        if (b && !b.hidden && b.style.left && b.style.top) {
          x = parseFloat(b.style.left);
          y = parseFloat(b.style.top) - Math.max(10, b.offsetHeight / 2);
        } else if (m) {
          x = m.rx + Math.max(30, 24 * m.scale);
          y = Math.max(46, m.headY - 26);
        } else {
          return;
        }
        const id = ++burstIdRef.current;
        setBursts((prev) => [...prev, { id, tier, x, y }]);
      },
    }));

    useEffect(() => {
      let raf = 0;
      let prev = -50;
      let lastMs = 0;
      let revPhase = 0;
      let wasReversing = false;
      const loop = (ms: number) => {
        raf = requestAnimationFrame(loop);
        const m = motionRef.current;
        const reversing = Boolean(m?.reverse);
        if (!reversing && ms - prev < 33) return;
        const dt = lastMs ? Math.min(0.05, (ms - lastMs) / 1000) : 0.016;
        lastMs = ms;
        prev = ms;
        const canvas = canvasRef.current;
        const land = landRef.current;
        const deck = document.getElementById('deck');
        if (!canvas || !land || !deck) return;
        const g = gameGlobals();
        const t = ms / 1000;
        const { runnerId: id, distance: baseDist, onFrame: cb } = propsRef.current;

        let tile: { d: number; index: number; pan: number };
        let runnerTime = t;
        if (m && reversing) {
          if (!wasReversing) {
            revPhase = 0;
            wasReversing = true;
          }
          const dur = m.duration ?? m.len;
          const p = Math.max(0, Math.min((ms - m.started) / Math.max(1, dur), 1));
          // Quintic smootherstep for silky slow -> fast -> slow reverse motion.
          const ease = p * p * p * (p * (p * 6 - 15) + 10);
          const virtualElapsed = (1 - ease) * m.len;
          tile = g.travelFrame(m, virtualElapsed);
          const speed = Math.sin(Math.PI * p);
          revPhase += dt * (0.2 + 2.0 * speed);
          runnerTime = Math.max(0, 10000 - revPhase);
        } else {
          wasReversing = false;
          tile = m ? g.travelFrame(m, ms - m.started) : { d: baseDist, index: g.arc(id, baseDist), pan: 0 };
        }
        const d = tile.d;
        cb(d, ms);

        const width = land.clientWidth;
        const height = land.clientHeight;
        if (!width || !height) return;
        const w = Math.max(300, Math.round((174 * width) / Math.max(1, height)));
        const scale = width / w;
        const sky = Math.max(0, Math.round(height / scale) - 174);
        const base = 174 + sky;
        const h = base + Math.ceil(deck.offsetHeight / scale);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        canvas.style.height = `${h * scale}px`;
        const c = canvas.getContext('2d');
        if (!c) return;
        g.setCtx(c);
        panorama(canvas, id, d, t, tile.index, tile.pan, sky);
        if (sky) {
          for (let i = 0; i < 24; i++) {
            const x = (((w + 90) * 2 + i * 79 - ((d * 0.05 + t * 1.4) % (w + 90))) % (w + 90)) - 45;
            const y = (i * 49) % sky;
            if (i % 4 === 0) {
              g.box(x, y, 45, 3, '#ffffff21');
              g.box(x + 10, y - 3, 19, 4, '#ffffff21');
              g.box(x + 16, y - 6, 9, 3, '#ffffff21');
              g.box(x + 34, y + 5, 15, 1, '#ffffff33');
            } else {
              g.box(x, y, 1, 5, '#fffac68a');
              g.box(x - 2, y + 2, 5, 1, '#fffac68a');
            }
          }
        }
        g.box(0, base, w, h - base, '#10192f');
        c.fillStyle = gradient(c, base - 26, base, [
          [0, '#10192f00'],
          [0.48, '#10192f99'],
          [1, '#10192f'],
        ]);
        c.fillRect(0, base - 26, w, 26);
        for (let i = base - 12; i < h; i += 10) {
          c.globalAlpha = Math.min(0.48, Math.max(0, (i - base + 14) / 50));
          for (let j = -40 - Math.round(d % 40); j < w; j += 40) {
            const x = j + ((i - base + 12) % 20) * 2;
            g.box(x, i, 38, 9, '#16203a');
            g.box(x, i, 38, 1, '#1c2944');
            g.box(x + 4, i + 4, 9, 1, '#10192f');
          }
        }
        c.globalAlpha = 1;

        const isMoving = Boolean(m && !reversing);
        const animTime = reversing ? t : runnerTime;
        const dekuCv = dekuCanvasRef.current;
        const hdDekuIdle = dekuImgsRef.current.idle;
        const hdDekuRun = dekuImgsRef.current.run;
        const hdIchigoIdle = ichigoImgsRef.current.idle;
        const hdIchigoRun = ichigoImgsRef.current.run;
        const useHdDeku = Boolean(id === 2 && dekuCv && (isMoving ? hdDekuRun : hdDekuIdle));
        const useHdIchigo = Boolean(id === 1 && dekuCv && (isMoving ? hdIchigoRun : hdIchigoIdle));
        const useHdRunner = useHdDeku || useHdIchigo;
        const hdFlag = useHdDeku
          ? ({ hdDeku: '1' } as Record<string, string>)
          : useHdIchigo
            ? ({ hdIchigo: '1' } as Record<string, string>)
            : null;

        c.save();
        c.translate(0, sky);
        g.drawPlayer(canvas, id, animTime, isMoving, hdFlag);
        c.restore();

        if (dekuCv) {
          if (useHdRunner) {
            const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
            const targetW = Math.round(width * dpr);
            const targetH = Math.round(height * dpr);
            if (dekuCv.width !== targetW || dekuCv.height !== targetH) {
              dekuCv.width = targetW;
              dekuCv.height = targetH;
            }
            dekuCv.style.width = `${width}px`;
            dekuCv.style.height = `${height}px`;
            const dc = dekuCv.getContext('2d');
            if (dc) {
              dc.setTransform(dpr, 0, 0, dpr, 0, 0);
              dc.clearRect(0, 0, width, height);
              dc.imageSmoothingEnabled = false;
              const rx = Math.round(w * 0.14) * scale;
              const footY = (sky + 143) * scale;
              const hdIdle = useHdIchigo ? hdIchigoIdle : hdDekuIdle;
              const hdRun = useHdIchigo ? hdIchigoRun : hdDekuRun;
              if (isMoving && hdRun) {
                const fw = useHdIchigo ? 64 : 58;
                const fh = useHdIchigo ? 69 : 74;
                const frameCount = useHdIchigo ? 5 : 6;
                const anchorRatio = useHdIchigo ? 40 / 64 : 0.5;
                const frame = Math.floor(runnerTime * 12) % frameCount;
                const dh = (useHdIchigo ? 58 : 56) * scale;
                const dw = (fw / fh) * dh;
                dc.drawImage(
                  hdRun,
                  frame * fw,
                  0,
                  fw,
                  fh,
                  Math.round(rx - anchorRatio * dw),
                  Math.round(footY - dh),
                  Math.round(dw),
                  Math.round(dh),
                );
              } else if (hdIdle) {
                const dh = (useHdIchigo ? 59 : 56) * scale;
                const dw = (hdIdle.naturalWidth / hdIdle.naturalHeight) * dh;
                const anchorRatio = useHdIchigo ? 29 / 63 : 0.5;
                const x0 = Math.round(rx - anchorRatio * dw);
                const y0 = Math.round(footY - dh);
                const lift = Math.sin(animTime * 2.8) < 0 ? -Math.max(1, Math.round(dh / hdIdle.naturalHeight)) : 0;
                if (lift) {
                  // Gentle upper-body breathing bob while keeping both feet planted.
                  const splitSrcY = useHdIchigo ? 40 : 46;
                  const splitDstY = Math.round((splitSrcY / hdIdle.naturalHeight) * dh);
                  dc.drawImage(
                    hdIdle,
                    0,
                    splitSrcY,
                    hdIdle.naturalWidth,
                    hdIdle.naturalHeight - splitSrcY,
                    x0,
                    y0 + splitDstY,
                    Math.round(dw),
                    Math.round(dh) - splitDstY,
                  );
                  dc.drawImage(
                    hdIdle,
                    0,
                    0,
                    hdIdle.naturalWidth,
                    splitSrcY + 2,
                    x0,
                    y0 + lift,
                    Math.round(dw),
                    splitDstY + Math.round((2 / hdIdle.naturalHeight) * dh),
                  );
                } else {
                  dc.drawImage(hdIdle, x0, y0, Math.round(dw), Math.round(dh));
                }
              }
            }
          } else if (dekuCv.width > 0 && dekuCv.height > 0) {
            const dc = dekuCv.getContext('2d');
            dc?.setTransform(1, 0, 0, 1, 0, 0);
            dc?.clearRect(0, 0, dekuCv.width, dekuCv.height);
          }
        }
        positionBubble();
      };
      raf = requestAnimationFrame(loop);
      return () => {
        cancelAnimationFrame(raf);
        if (bubbleTimerRef.current?.timer) clearTimeout(bubbleTimerRef.current.timer);
        if (bubbleTimerRef.current?.hideTimer) clearTimeout(bubbleTimerRef.current.hideTimer);
      };
    }, []);

    return (
      <div id="land" ref={landRef}>
        <canvas ref={canvasRef} id="world" width={480} height={174} aria-label="Animated route" />
        <canvas ref={dekuCanvasRef} id="deku-hd" aria-hidden="true" />
        <h1 id="logo" className={logoClassName}>
          ONE <em>ANIMILLION</em>
          {isUnlimited && <span className="logo-sub">UNLIMITED</span>}
        </h1>
        <div id="reset" hidden={!showReset}>
          {resetText}
        </div>
        <div id="bursts" aria-hidden="true">
          {bursts.map((b) => (
            <RamenBurst
              key={b.id}
              tier={b.tier}
              x={b.x}
              y={b.y}
              onDone={() => removeBurst(b.id)}
            />
          ))}
        </div>
        <div id="bubble" ref={bubbleRef} hidden aria-live="polite" />
        <div id="popups" ref={popupsRef} aria-hidden="true" />
      </div>
    );
  },
);
