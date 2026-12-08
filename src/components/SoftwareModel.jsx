import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion.js';
import styles from './SoftwareModel.module.css';

/**
 * A mock "facade tracker" app window: a curtain-wall tower drawn in 3D on a
 * canvas, panels shaded by install status. Drag to rotate, hover a panel for
 * its tag. Hand-rolled projection — a box tower only ever shows two faces, so
 * there is nothing to depth-sort and no need for a 3D library.
 */
const FLOORS = 10;
const BAYS_X = 7; // panels across the long faces
const BAYS_Z = 5; // panels across the short faces
const PW = 1.5; // panel width, m
const FH = 3.6; // floor height, m
const HX = (BAYS_X * PW) / 2;
const HZ = (BAYS_Z * PW) / 2;
const H = FLOORS * FH;
const CYCLE = 14; // seconds for the install front to climb the tower

// Each face: origin corner, step along the face, outward normal, bay count, tag prefix.
const FACES = [
  { o: [-HX, 0, -HZ], d: [PW, 0, 0], n: [0, 0, -1], bays: BAYS_X, tag: 'S' },
  { o: [HX, 0, -HZ], d: [0, 0, PW], n: [1, 0, 0], bays: BAYS_Z, tag: 'E' },
  { o: [HX, 0, HZ], d: [-PW, 0, 0], n: [0, 0, 1], bays: BAYS_X, tag: 'N' },
  { o: [-HX, 0, HZ], d: [0, 0, -PW], n: [-1, 0, 0], bays: BAYS_Z, tag: 'W' },
];

const PANELS = FACES.flatMap((face, fi) =>
  Array.from({ length: FLOORS * face.bays }, (_, i) => {
    const floor = Math.floor(i / face.bays);
    const bay = i % face.bays;
    const at = (b, f) => [
      face.o[0] + face.d[0] * b,
      f * FH,
      face.o[2] + face.d[2] * b,
    ];
    return {
      face: fi,
      floor,
      id: `${face.tag}-L${String(floor + 1).padStart(2, '0')}-${String(bay + 1).padStart(2, '0')}`,
      corners: [at(bay, floor), at(bay + 1, floor), at(bay + 1, floor + 1), at(bay, floor + 1)],
    };
  })
);
const TOTAL_PANELS = PANELS.length;
const STATUS = ['Installed', 'Fabrication', 'Pending'];

function statusOf(floor, front) {
  if (floor < front) return 0;
  if (floor < front + 2) return 1;
  return 2;
}

function insideQuad(pts, x, y) {
  let sign = 0;
  for (let i = 0; i < 4; i += 1) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % 4];
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (cross !== 0) {
      if (sign === 0) sign = Math.sign(cross);
      else if (Math.sign(cross) !== sign) return false;
    }
  }
  return true;
}

export default function SoftwareModel({ label }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const hud = useRef({});
  const tipRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduced = prefersReducedMotion();

    const view = { yaw: -0.6, pitch: 0.4, w: 0, h: 0, dpr: 1 };
    const pointer = { x: -1, y: -1, dragging: false, lastX: 0, lastY: 0, idleAt: 0 };
    let front = reduced ? 6 : 0;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let hovered = null;
    let lastHud = '';

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      view.dpr = Math.min(window.devicePixelRatio || 1, 2);
      view.w = rect.width;
      view.h = rect.height;
      canvas.width = Math.round(rect.width * view.dpr);
      canvas.height = Math.round(rect.height * view.dpr);
    };

    const project = ([x, y, z]) => {
      const cy = Math.cos(view.yaw);
      const sy = Math.sin(view.yaw);
      const cp = Math.cos(view.pitch);
      const sp = Math.sin(view.pitch);
      const yc = y - H / 2;
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      // Positive pitch looks down on the tower.
      const y2 = yc * cp + z1 * sp;
      const z2 = -yc * sp + z1 * cp;
      const dist = H * 1.9;
      const s = (Math.min(view.w, view.h * 0.9) * 1.55) / (dist + z2);
      return [view.w / 2 + x1 * s, view.h / 2 - y2 * s, z2];
    };

    // A face is visible when its normal points back at the camera.
    const faceVisible = (n) => {
      const cy = Math.cos(view.yaw);
      const sy = Math.sin(view.yaw);
      const nz1 = n[0] * sy + n[2] * cy;
      return nz1 * Math.cos(view.pitch) < 0;
    };

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reduced) {
        front = (front + (dt * (FLOORS + 3)) / CYCLE) % (FLOORS + 3);
        if (!pointer.dragging && now > pointer.idleAt) view.yaw += dt * 0.18;
      }
      const installFloor = Math.floor(front);

      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);

      // Ground grid
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      for (let i = -4; i <= 4; i += 1) {
        const a = project([i * 3, 0, -12]);
        const b = project([i * 3, 0, 12]);
        const c = project([-12, 0, i * 3]);
        const d = project([12, 0, i * 3]);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.moveTo(c[0], c[1]);
        ctx.lineTo(d[0], d[1]);
        ctx.stroke();
      }

      const shown = FACES.map((f) => faceVisible(f.n));
      const counts = [0, 0, 0];
      let hit = null;

      for (const p of PANELS) {
        const st = statusOf(p.floor, installFloor);
        counts[st] += 1;
        if (!shown[p.face]) continue;
        const pts = p.corners.map(project);
        p.screen = pts;
        if (!pointer.dragging && insideQuad(pts, pointer.x, pointer.y)) hit = p;

        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0)'][st];
        ctx.fill();
        ctx.setLineDash(st === 2 ? [3, 4] : []);
        ctx.strokeStyle = ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0.22)'][st];
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const roof = [[-HX, H, -HZ], [HX, H, -HZ], [HX, H, HZ], [-HX, H, HZ]].map(project);
      ctx.beginPath();
      roof.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.strokeStyle = installFloor >= FLOORS ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.2)';
      ctx.stroke();

      if (hit) {
        const pts = hit.screen;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fill();
      }

      if (hit !== hovered) {
        hovered = hit;
        const tip = tipRef.current;
        if (hit) {
          tip.textContent = `${hit.id} · 1500 × 3600 · ${STATUS[statusOf(hit.floor, installFloor)]}`;
          tip.style.opacity = '1';
        } else tip.style.opacity = '0';
      }
      if (hit) {
        tipRef.current.style.transform = `translate(${pointer.x + 14}px, ${pointer.y + 14}px)`;
      }

      const hudText = counts.join('|');
      if (hudText !== lastHud) {
        lastHud = hudText;
        hud.current.installed.textContent = counts[0];
        hud.current.fabrication.textContent = counts[1];
        hud.current.pending.textContent = counts[2];
        hud.current.glass.textContent = Math.round(counts[0] * PW * FH).toLocaleString('en-IN');
        hud.current.bar.style.width = `${(counts[0] / TOTAL_PANELS) * 100}%`;
      }

      if (visible) raf = requestAnimationFrame(draw);
    };

    const localPoint = (e) => {
      const rect = canvas.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };
    const onDown = (e) => {
      pointer.dragging = true;
      [pointer.lastX, pointer.lastY] = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      [pointer.x, pointer.y] = localPoint(e);
      if (!pointer.dragging) return;
      view.yaw -= (e.clientX - pointer.lastX) * 0.008;
      view.pitch = Math.max(0.05, Math.min(0.9, view.pitch + (e.clientY - pointer.lastY) * 0.005));
      [pointer.lastX, pointer.lastY] = [e.clientX, e.clientY];
      if (reduced) raf = requestAnimationFrame(draw);
    };
    const onUp = () => {
      pointer.dragging = false;
      pointer.idleAt = performance.now() + 2500; // let the user look before auto-rotate resumes
    };
    const onLeave = () => {
      [pointer.x, pointer.y] = [-1, -1];
      if (reduced) raf = requestAnimationFrame(draw);
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced || !visible) draw(performance.now());
    });
    ro.observe(canvas);

    // Only animate while on screen; reduced motion draws on demand instead.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !reduced;
      cancelAnimationFrame(raf);
      last = performance.now();
      if (visible) raf = requestAnimationFrame(draw);
    });
    io.observe(wrap);

    resize();
    visible = false;
    draw(performance.now());

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const setHud = (key) => (el) => {
    hud.current[key] = el;
  };

  return (
    <div ref={wrapRef} className={styles.window}>
      <div className={styles.bar}>
        <span className={styles.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className={styles.title}>{label}</span>
        <span className={styles.live}>● Live</span>
      </div>

      <div className={styles.body}>
        <div className={styles.stage}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            role="img"
            aria-label="Interactive 3D model of a curtain-wall tower, with panels shaded by installation status. Drag to rotate."
          />
          <div ref={tipRef} className={styles.tip} aria-hidden="true" />
          <span className={styles.hint} aria-hidden="true">
            Drag to rotate · hover a panel
          </span>
        </div>

        <dl className={styles.hud}>
          <div>
            <dt>Installed</dt>
            <dd ref={setHud('installed')}>0</dd>
          </div>
          <div>
            <dt>In fabrication</dt>
            <dd ref={setHud('fabrication')}>0</dd>
          </div>
          <div>
            <dt>Pending</dt>
            <dd ref={setHud('pending')}>0</dd>
          </div>
          <div>
            <dt>Glass installed, m²</dt>
            <dd ref={setHud('glass')}>0</dd>
          </div>
          <div className={styles.progress}>
            <dt>Progress · {TOTAL_PANELS} panels</dt>
            <dd>
              <span ref={setHud('bar')} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
