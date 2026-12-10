/**
 * Activity indicator engine: isometric block scenes drawn as SVG markup.
 * Framework free, so React, Vue and Svelte render the exact same frames.
 *
 * Every scene is drawn in hairline outlines on the surface color.
 *
 * Colors come from two CSS variables on the host element:
 * --ai-ink (the foreground) and --ai-surface (what the indicator sits on).
 */

export type ActivityKind =
  | "thinking"
  | "writing"
  | "planning"
  | "searching"
  | "summarizing"
  | "analyzing"
  | "building"
  | "generating";

export const ACTIVITY_KINDS: readonly ActivityKind[] = [
  "thinking",
  "writing",
  "planning",
  "searching",
  "summarizing",
  "analyzing",
  "building",
  "generating",
];

export const ACTIVITY_LABELS: Record<ActivityKind, string> = {
  thinking: "Thinking",
  writing: "Writing",
  planning: "Planning",
  searching: "Searching",
  summarizing: "Summarizing",
  analyzing: "Analyzing",
  building: "Building",
  generating: "Generating",
};

type Vec2 = [number, number];
type Vec3 = [number, number, number];

const U = 20;
const C = 0.866;
const P = (x: number, y: number, z: number): Vec2 => [(x - y) * C * U, (x + y) * 0.5 * U - z * U];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const eo = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const eio = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: number) =>
  `color-mix(in srgb, var(--ai-ink) ${Math.max(0, Math.min(100, a)).toFixed(1)}%, var(--ai-surface))`;
const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** Collects SVG markup and the bounds of everything drawn. */
class Canvas {
  parts: string[] = [];
  minX = Infinity;
  minY = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;
  /** Optional anchor for recentering, when the drawn bounds should not move the scene (a turn in place, for example). */
  center?: Vec2;

  poly(points: Vec2[], style: string) {
    for (const pt of points) this.include(pt);
    const d = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
    this.parts.push(`<polygon points="${d}" style="${style}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`);
  }

  include([x, y]: Vec2) {
    if (x < this.minX) this.minX = x;
    if (y < this.minY) this.minY = y;
    if (x > this.maxX) this.maxX = x;
    if (y > this.maxY) this.maxY = y;
  }
}

type Face = "top" | "left" | "right";

/** A hairline face on the surface; `p` tints the top (a pressed key) and darkens the outline. */
function face(cv: Canvas, points: Vec2[], which: Face, p = 0) {
  const f = which === "top" && p > 0 ? mix(100 * p) : "var(--ai-surface)";
  cv.poly(points, `fill:${f};stroke:${mix(lerp(55, 100, p))};stroke-width:var(--ai-stroke)`);
}

/** A hairline face at any angle (rotated blocks). */
function outline(cv: Canvas, points: Vec2[]) {
  cv.poly(points, `fill:var(--ai-surface);stroke:${mix(55)};stroke-width:var(--ai-stroke)`);
}

function box(cv: Canvas, x: number, y: number, z: number, dx: number, dy: number, dz: number, p = 0) {
  face(cv, [P(x, y + dy, z), P(x + dx, y + dy, z), P(x + dx, y + dy, z + dz), P(x, y + dy, z + dz)], "left", p);
  face(cv, [P(x + dx, y, z), P(x + dx, y + dy, z), P(x + dx, y + dy, z + dz), P(x + dx, y, z + dz)], "right", p);
  face(cv, [P(x, y, z + dz), P(x + dx, y, z + dz), P(x + dx, y + dy, z + dz), P(x, y + dy, z + dz)], "top", p);
}

/** Every scene sits on the same 2x2 footprint: unit blocks at a 1.3 step. */
const G: Vec2[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
const ST = 1.3;

/** Typing rhythm: short presses in bursts, a longer pause between words. */
function typist(seed: number, keys: number) {
  const rnd = seeded(seed);
  const presses: { k: number; t: number; hold: number }[] = [];
  let t = 0;
  let last = -1;
  let inWord = 0;
  return (now: number) => {
    // Restart cleanly if time runs backwards (a reset clock) or jumps far ahead (a tab that slept).
    if ((presses.length && now < presses[0].t - 1000) || now - t > 2000) {
      presses.length = 0;
      t = now;
    }
    while (t < now + 1000) {
      let k: number;
      do k = Math.floor(rnd() * keys);
      while (k === last && rnd() < 0.85);
      last = k;
      presses.push({ k, t, hold: 50 + rnd() * 60 });
      if (++inWord > 3 + rnd() * 4) {
        inWord = 0;
        t += 380 + rnd() * 320;
      } else t += 95 + rnd() * 110;
    }
    while (presses.length && presses[0].t + presses[0].hold + 400 < now) presses.shift();
    const ps = new Array<number>(keys).fill(0);
    for (const p of presses) {
      const a = now - p.t;
      if (a < 0) continue;
      const v = a < 55 ? eo(a / 55) : a < 55 + p.hold ? 1 : 1 - eo((a - 55 - p.hold) / 190);
      ps[p.k] = Math.max(ps[p.k], v);
    }
    return ps;
  };
}

type Scene = (cv: Canvas, t: number) => void;

interface SceneDef {
  make: () => Scene;
  /** Optical size relative to the box (the puzzle cube reads large). */
  scale?: number;
  /** Moved back to the middle on every frame (around `cv.center` when the scene sets one). */
  recenter?: boolean;
}

/** The middle of the drawn bounds of whatever `draw` puts on a scratch canvas. */
function boundsCenter(draw: (cv: Canvas) => void): Vec2 {
  const cv = new Canvas();
  draw(cv);
  return [(cv.minX + cv.maxX) / 2, (cv.minY + cv.maxY) / 2];
}

const SCENES: Record<ActivityKind, SceneDef> = {
  /* A 2x2x2 puzzle cube twists one layer at a time, around every axis. */
  thinking: {
    scale: 0.855,
    make: () => {
      const rnd = seeded(31);
      const moves: { ax: number; layer: number; dir: number }[] = [];
      for (let i = 0; i < 64; i++) {
        const prev = moves[i - 1]?.ax ?? -1;
        let ax: number;
        do ax = Math.floor(rnd() * 3);
        while (ax === prev);
        moves.push({ ax, layer: rnd() < 0.5 ? 0 : 1, dir: rnd() < 0.5 ? -1 : 1 });
      }
      // The list loops, so the last move must not share its axis with the first.
      if (moves[63].ax === moves[0].ax) moves[63].ax = 3 - moves[0].ax - moves[62].ax;
      const per = 850;
      return (cv, t) => {
        const n = Math.floor(t / per);
        const f = eio((t % per) / 440);
        const mv = moves[n % moves.length];
        const ang = (mv.dir * f * Math.PI) / 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const rot = ([x, y, z]: Vec3): Vec3 =>
          mv.ax === 0 ? [x, y * ca - z * sa, y * sa + z * ca]
          : mv.ax === 1 ? [x * ca + z * sa, y, -x * sa + z * ca]
          : [x * ca - y * sa, x * sa + y * ca, z];
        const R = (v: Vec3, moving: boolean) => (moving ? rot(v) : v);
        const cubies: { c: Vec3; moving: boolean; side: number }[] = [];
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++)
            for (let k = 0; k < 2; k++) {
              const c: Vec3 = [i, j, k];
              cubies.push({ c: [i - 0.5, j - 0.5, k - 0.5], moving: c[mv.ax] === mv.layer, side: c[mv.ax] });
            }
        // The far layer along the axis first; inside a layer, back to front.
        const depth = (q: (typeof cubies)[number]) => {
          const c = R(q.c, q.moving);
          return c[0] + c[1] + c[2];
        };
        cubies.sort((a, b) => a.side - b.side || depth(a) - depth(b));
        for (const q of cubies) {
          for (const axis of [0, 1, 2]) {
            for (const sign of [1, -1]) {
              const nrm: Vec3 = [0, 0, 0];
              nrm[axis] = sign;
              const nr = R(nrm, q.moving);
              if (nr[0] + nr[1] + nr[2] <= 1e-6) continue;
              const u = (axis + 1) % 3;
              const v = (axis + 2) % 3;
              const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Vec2[]).map(([a, b]) => {
                const p: Vec3 = [0, 0, 0];
                p[axis] = sign * 0.5;
                p[u] = a * 0.5;
                p[v] = b * 0.5;
                const w = R([q.c[0] + p[0], q.c[1] + p[1], q.c[2] + p[2]], q.moving);
                return P(w[0] + 1, w[1] + 1, w[2]);
              });
              outline(cv, corners);
            }
          }
        }
      };
    },
  },

  /* Four keys, pressed in a typing rhythm. */
  writing: {
    make: () => {
      const ty = typist(4242, 4);
      return (cv, t) => {
        const p = ty(t);
        G.forEach(([i, j], k) => box(cv, i * ST, j * ST, 0, 1, 1, 0.34 - 0.22 * p[k], 0.15 * p[k]));
      };
    },
  },

  /* Planning: steps are laid out one by one, then rise to full height in the same order, sink and clear. */
  planning: {
    make: () => {
      // The route: back, right, front, left (indices into G).
      const route = [0, 1, 3, 2];
      const per = 3600;
      const seg = (k: number, a: number, d: number) => eio((k - a) / d);
      return (cv, t) => {
        const k = t % per;
        // Steps: appear in route order as low blocks, rise to full height one by one, then sink and disappear.
        G.forEach(([i, j], g) => {
          const n = route.indexOf(g);
          // The first step is the starting point and stays; the others come and go.
          const size = n === 0 ? 1 : seg(k, n * 300, 260) - seg(k, 2950 + n * 120, 240);
          if (size <= 0.01) return;
          const rise = seg(k, 1300 + n * 180, 300) - seg(k, 2500 + n * 120, 250);
          const sz = lerp(0.2, 1, size);
          const o = (1 - sz) / 2;
          box(cv, i * ST + o, j * ST + o, 0, sz, sz, lerp(0.5, 1, rise) * size);
        });
      };
    },
  },

  /* Rummaging: one block is pushed aside, then another, a look into the gap, then both go back. */
  searching: {
    make: () => {
      const per = 1900;
      const step = (k: number, a: number, b: number) => eio((k - a) / (b - a));
      // Each round picks two different blocks at random, each pushed out along a random axis.
      const round = (n: number) => {
        const rnd = seeded(n * 7919 + 13);
        rnd();
        const a = Math.floor(rnd() * 4);
        const b = (a + 1 + Math.floor(rnd() * 3)) % 4;
        return [
          { block: a, axis: rnd() < 0.5 ? 0 : 1 },
          { block: b, axis: rnd() < 0.5 ? 0 : 1 },
        ];
      };
      return (cv, t) => {
        const n = Math.floor(t / per);
        const k = t % per;
        const moves = round(n);
        // First block out, second block out, a look, then both back one after the other.
        const out = [step(k, 0, 300) - step(k, 1150, 1420), step(k, 360, 660) - step(k, 1250, 1520)];
        G.forEach(([i, j], idx) => {
          let dx = 0;
          let dy = 0;
          moves.forEach((m, o) => {
            if (m.block !== idx) return;
            const d = 0.5 * out[o];
            if (m.axis === 0) dx = i === 0 ? -d : d;
            else dy = j === 0 ? -d : d;
          });
          box(cv, i * ST + dx, j * ST + dy, 0, 1, 1, 0.5);
        });
      };
    },
  },

  /* Four blocks open, turn a quarter around the middle, then close up into one again. */
  summarizing: {
    recenter: true,
    make: () => (cv, t) => {
      const k = t % 2600;
      // Open, the whole square turns a quarter like a turntable, close up, open again. f is how far the blocks are closed.
      const r = k < 150 ? 0 : k < 800 ? eio((k - 150) / 650) : 1;
      const f = k < 900 ? 0 : k < 1350 ? eio((k - 900) / 450) : k < 2000 ? 1 : k < 2450 ? 1 - eio((k - 2000) / 450) : 0;
      const st = lerp(ST, 1, f);
      const h = lerp(0.62, 0.5, f);
      const c = (ST + 1) / 2;
      // A quarter turn clockwise on screen: top goes to the right, right to the bottom and so on.
      const a = (r * Math.PI) / 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const turn = (x: number, y: number): [number, number] => [c + x * ca - y * sa, c + x * sa + y * ca];
      // Anchor on the middle of the square, so the turn never moves the scene.
      cv.center = P(c, c, h / 2);
      G.map(([i, j]) => {
        const m = (st * (2 * i - 1)) / 2;
        const n = (st * (2 * j - 1)) / 2;
        return { m, n, depth: turn(m, n).reduce((p, q) => p + q, 0) };
      })
        .sort((p, q) => p.depth - q.depth)
        .forEach(({ m, n }) => {
          const corners = ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as Vec2[]).map(([u, v]) => turn(m + u, n + v));
          // Sides facing the viewer, then the top.
          for (let e = 0; e < 4; e++) {
            const [x0, y0] = corners[e];
            const [x1, y1] = corners[(e + 1) % 4];
            const nx = y1 - y0;
            const ny = -(x1 - x0);
            if (nx + ny <= 0.0001) continue;
            outline(cv, [P(x0, y0, 0), P(x1, y1, 0), P(x1, y1, h), P(x0, y0, h)]);
          }
          outline(cv, corners.map(([x, y]) => P(x, y, h)));
        });
    },
  },

  /* Three blocks, one gap: the neighbour slides straight into the free spot, round and round. */
  building: {
    recenter: true,
    make: () => {
      const ring: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const move = 520;
      const seg = move + 300;
      return (cv, t) => {
        const n = Math.floor(t / seg);
        const f = eio((t % seg) / move);
        const gap = (((-n) % 4) + 4) % 4;
        const mover = (gap + 3) % 4;
        const items: Vec2[] = [];
        for (let slot = 0; slot < 4; slot++) {
          if (slot === gap) continue;
          let x = ring[slot][0] * ST;
          let y = ring[slot][1] * ST;
          if (slot === mover) {
            x = lerp(x, ring[gap][0] * ST, f);
            y = lerp(y, ring[gap][1] * ST, f);
          }
          items.push([x, y]);
        }
        items.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
        for (const [x, y] of items) box(cv, x, y, 0, 1, 1, 1);
      };
    },
  },

  /* Four bars rise and fall at random as numbers come in. */
  analyzing: {
    recenter: true,
    make: () => {
      // A long random sequence of states as [back, right, left, front]. Each step moves one or two random blocks.
      // A block in front is never about 0.3 taller than the one behind it, or its top edge would run right along
      // the edge behind it, so every state keeps those edges at least 0.2 apart.
      const pairs = [[0, 1], [0, 2], [1, 3], [2, 3]];
      const clear = (h: number[]) => pairs.every(([b, f]) => Math.abs(h[f] - h[b] - 0.3) >= 0.2);
      const rnd = seeded(5150);
      const states: number[][] = [[0.4, 0.5, 0.9, 0.6]];
      const STEPS = 48;
      while (states.length < STEPS) {
        const prev = states[states.length - 1];
        const next = [...prev];
        const count = rnd() < 0.55 ? 1 : 2;
        let moved = 0;
        for (let tries = 0; moved < count && tries < 200; tries++) {
          const b = Math.floor(rnd() * 4);
          if (next[b] !== prev[b]) continue;
          const h = 0.35 + Math.round(rnd() * 12) * 0.05;
          if (Math.abs(h - prev[b]) < 0.2) continue;
          const trial = [...next];
          trial[b] = h;
          if (!clear(trial)) continue;
          next[b] = h;
          moved++;
        }
        states.push(next);
      }
      const per = 520;
      return (cv, t) => {
        const n = Math.floor(t / per);
        const f = eio((t % per) / 380);
        const from = states[n % STEPS];
        const to = states[(n + 1) % STEPS];
        G.forEach(([i, j], k) => box(cv, i * ST, j * ST, 0, 1, 1, lerp(from[k], to[k], f)));
      };
    },
  },

  /* Tiles rise one by one from flat, like pixels resolving. */
  generating: {
    recenter: true,
    make: () => {
      const order = [1, 2, 3, 0];
      // [back, right, left, front]: the back tile ends highest, and no two edges run along each other.
      const tones = [0.9, 0.3, 0.45, 0.6];
      const top = (idx: number) => (0.8 * (0.6 + 0.4 * tones[idx])) / 0.96;
      // The anchor follows the mean height, so the centring runs with every block that rises,
      // from the middle of the flat tiles to the middle of the full layout.
      const flat = boundsCenter((g) => G.forEach(([i, j]) => box(g, i * ST, j * ST, 0, 1, 1, 0)));
      const tall = boundsCenter((g) => G.forEach(([i, j], idx) => box(g, i * ST, j * ST, 0, 1, 1, top(idx))));
      const peak = G.reduce((a, _, idx) => a + top(idx), 0);
      return (cv, t) => {
        const k = t % 2200;
        const back = k > 1750 ? eo((k - 1750) / 350) : 0;
        let sum = 0;
        G.forEach(([i, j], idx) => {
          const a = k - order.indexOf(idx) * 220;
          const up = a < 0 ? 0 : eo(a / 300) * (1 - back);
          // The back tile rises to 0.8, high enough to read, low enough to stay centred in a pill.
          box(cv, i * ST, j * ST, 0, 1, 1, up * top(idx));
          sum += up * top(idx);
        });
        // Only part of the way: the layout drifts gently instead of following every block.
        const m = lerp(0.5, sum / peak, 0.4);
        cv.center = [lerp(flat[0], tall[0], m), lerp(flat[1], tall[1], m)];
      };
    },
  },
};

/** Fixed square frame per activity, measured once from its own motion. */
interface Frame {
  cx: number;
  cy: number;
  half: number;
}

const frames = new Map<ActivityKind, Frame>();

function measure(kind: ActivityKind): Frame {
  const cached = frames.get(kind);
  if (cached) return cached;
  const def = SCENES[kind];
  const draw = def.make();
  const boxes: [number, number, number, number][] = [];
  const anchors: Vec2[] = [];
  for (let t = 0; t < 8000; t += 40) {
    const cv = new Canvas();
    draw(cv, t);
    if (!Number.isFinite(cv.minX)) continue;
    boxes.push([cv.minX, cv.minY, cv.maxX, cv.maxY]);
    anchors.push(cv.center ?? [(cv.minX + cv.maxX) / 2, (cv.minY + cv.maxY) / 2]);
  }
  // Centre on the middle of all frame centres, so every state sits near the optical middle.
  const mid = (i: 0 | 1) => {
    const cs = boxes.map((b) => (b[i] + b[i + 2]) / 2);
    return (Math.min(...cs) + Math.max(...cs)) / 2;
  };
  const cx = mid(0);
  const cy = mid(1);
  let hw = 0;
  let hh = 0;
  boxes.forEach((b, n) => {
    const ox = def.recenter ? cx - anchors[n][0] : 0;
    const oy = def.recenter ? cy - anchors[n][1] : 0;
    hw = Math.max(hw, cx - (b[0] + ox), b[2] + ox - cx);
    hh = Math.max(hh, cy - (b[1] + oy), b[3] + oy - cy);
  });
  const frame = { cx, cy, half: (Math.max(hw, hh) + 2) / (def.scale ?? 1) };
  frames.set(kind, frame);
  return frame;
}

/** A square viewBox for the activity, shared by every frame. */
export function activityViewBox(kind: ActivityKind): string {
  const { cx, cy, half } = measure(kind);
  return [cx - half, cy - half, half * 2, half * 2].map((v) => v.toFixed(2)).join(" ");
}

/**
 * Creates a renderer for one indicator. Each call keeps its own rhythm state;
 * the rhythm is seeded, so the same activity always plays the same way.
 * Returns the inner SVG markup for time `t` in milliseconds.
 */
export function createActivityRenderer(kind: ActivityKind) {
  const def = SCENES[kind];
  const draw = def.make();
  const frame = measure(kind);
  return (t: number): string => {
    const cv = new Canvas();
    draw(cv, Math.max(0, t));
    const body = cv.parts.join("");
    if (!def.recenter) return body;
    const [ax, ay] = cv.center ?? [(cv.minX + cv.maxX) / 2, (cv.minY + cv.maxY) / 2];
    const dx = frame.cx - ax;
    const dy = frame.cy - ay;
    return `<g transform="translate(${dx.toFixed(3)} ${dy.toFixed(3)})">${body}</g>`;
  };
}

/** The frame shown when motion is reduced: a calm, readable pose for each activity. */
export const STILL_TIME = 900;
