/**
 * Drives the captured Sympo board (public/embeds/sympo/board.*.html, made by
 * scripts/capture-sympo-embed.mjs) from scroll progress.
 *
 * seek(p) is a pure function of p: every element's state is computed from
 * the progress value alone, with no easing toward a target and no timers,
 * so the frame on screen is always the frame for the current scroll
 * position, forwards or backwards.
 *
 * The story is the demo's own recorded run:
 *   1. The board has a decision; a cue says new evidence just came in.
 *   2. The visitor adds it: the beta-test card lands in Gather and a
 *      counter wire runs to the adopted direction B.
 *   3. Strategist, then Critic, re-check B against it.
 *   4. The camera moves to B; Strategist's note opens on it.
 *   5. The visitor opens the decision; the panel slides in with the new
 *      evidence and the two choices, which stay with the visitor.
 */

export type WalkLayout = 'desk' | 'phone';

interface Cam {
  cx: number;
  cy: number;
  s: number;
}

interface CamKey extends Cam {
  p: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** 0→1 over [a, b], back to 0 over [c, d] */
const window4 = (p: number, a: number, b: number, c: number, d: number) => Math.min(seg(p, a, b), 1 - seg(p, c, d));

/* Progress marks for each beat. Holds between them give each state time
   on screen. */
export const BEAT = {
  cursorIn: [0.015, 0.085],
  press1: [0.095, 0.125],
  cueIntroOut: [0.125, 0.145],
  cueWaitIn: [0.15, 0.17],
  cardIn: [0.135, 0.205],
  wire: [0.195, 0.315],
  tag: [0.3, 0.335],
  counter: [0.325, 0.35],
  strategist: [0.37, 0.465],
  critic: [0.465, 0.56],
  dim: [0.4, 0.43],
  camera: [0.545, 0.665],
  pin: [0.625, 0.655],
  noteIn: [0.645, 0.705],
  cueWaitOut: [0.675, 0.695],
  cueNoteIn: [0.7, 0.72],
  cursorBack: [0.745, 0.825],
  press2: [0.835, 0.865],
  noteOut: [0.86, 0.885],
  cueNoteOut: [0.86, 0.88],
  panel: [0.865, 0.935],
  cursorRest: [0.905, 0.975],
} as const;

/* Cameras in board coordinates. Desktop starts from the demo's own fit
   (53% at 1440 × 900) and ends on its review view (75%). The phone frame
   follows the evidence along the wire instead, since the whole board does
   not fit a narrow screen at a readable size. */
function cameraKeys(layout: WalkLayout, vw: number): CamKey[] {
  if (layout === 'phone') {
    /* the existing evidence and the empty place the new card lands in */
    const near = { cx: 560, cy: 520, s: 0.64 };
    const wide = { cx: 1470, cy: 660, s: 0.5 };
    const onB = { cx: 1560, cy: 720, s: 0.78 };
    return [
      { p: 0, ...near },
      { p: BEAT.wire[0], ...near },
      { p: BEAT.wire[1], ...wide },
      { p: BEAT.camera[0], ...wide },
      { p: BEAT.camera[1], ...onB },
      { p: 1, ...onB },
    ];
  }
  const k = vw / 1440;
  const overview = { cx: 806, cy: 572, s: 0.526316 * k };
  const review = { cx: 1538, cy: 656, s: 0.75 * Math.max(k, 0.9) };
  return [
    { p: 0, ...overview },
    { p: BEAT.camera[0], ...overview },
    { p: BEAT.camera[1], ...review },
    { p: 1, ...review },
  ];
}

function camAt(keys: CamKey[], p: number): Cam {
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (p <= b.p) {
      const t = b.p === a.p ? 1 : easeInOut(clamp01((p - a.p) / (b.p - a.p)));
      return { cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), s: lerp(a.s, b.s, t) };
    }
  }
  const last = keys[keys.length - 1];
  return { cx: last.cx, cy: last.cy, s: last.s };
}

/* A dashed wire drawn progressively: the dash pattern up to the drawn
   length, then one gap as long as the whole path. */
function dashUpTo(drawn: number, total: number, dash: number[]): string {
  if (drawn >= total) return dash.length ? dash.join(' ') : 'none';
  if (!dash.length) return `${drawn.toFixed(1)} ${total.toFixed(1)}`;
  const out: number[] = [];
  let used = 0;
  let i = 0;
  /* alternating dash and gap lengths, cut where the drawn part ends */
  while (used < drawn) {
    const take = Math.min(dash[i % dash.length], drawn - used);
    out.push(take);
    used += take;
    i++;
  }
  if (out.length % 2 === 0) out.push(0);
  out.push(total + 10);
  return out.map((n) => n.toFixed(1)).join(' ');
}

export interface SympoPlayer {
  /** Re-reads geometry after the frame resizes or fonts settle. */
  measure(): void;
  /** Shows the frame for progress p in [0, 1]. */
  seek(p: number): void;
}

export function createSympoPlayer(doc: Document, layout: WalkLayout): SympoPlayer {
  const q = <T extends Element = HTMLElement>(name: string) => doc.querySelector<T & Element>(`[data-sx="${name}"]`);
  const qa = <T extends Element = HTMLElement>(sel: string) => Array.from(doc.querySelectorAll<T & Element>(sel));
  const win = doc.defaultView!;

  const world = q('world') as HTMLElement;
  const dots = q('dots') as HTMLElement | null;
  const newCard = q('new-card') as HTMLElement | null;
  const newWire = q<SVGPathElement>('new-wire') as SVGPathElement | null;
  const newRoot = q<SVGPathElement>('new-root') as SVGPathElement | null;
  const newTag = q('new-tag') as HTMLElement | null;
  const bCard = q('b-card') as HTMLElement | null;
  const bCounter = q('b-ctr') as HTMLElement | null;
  const bCounterSep = q('b-ctr-sep') as HTMLElement | null;
  const bPin = q('b-pin') as HTMLElement | null;
  const decDot = q('dec-dot') as HTMLElement | null;
  const decBtn = q('dec-btn') as HTMLElement | null;
  const undo = q('undo') as HTMLElement | null;
  const crew = q('crew') as HTMLElement | null;
  const seatStrategist = q('seat-muse') as HTMLElement | null;
  const seatCritic = q('seat-critic') as HTMLElement | null;
  const note = q('note') as HTMLElement | null;
  const panel = q('decision') as HTMLElement | null;
  const map = q('map') as HTMLElement | null;
  const tools = q('tools') as HTMLElement | null;
  const zoomTxt = q('zoom-txt') as HTMLElement | null;
  const cueIntro = q('cue-intro') as HTMLElement | null;
  const cueWait = q('cue-wait') as HTMLElement | null;
  const cueNote = q('cue-note') as HTMLElement | null;
  const cursor = q('cursor') as HTMLElement | null;
  const mapSvg = doc.getElementById('mapCanvas') as SVGSVGElement | null;
  const mapZone = q<SVGRectElement>('map-zone') as SVGRectElement | null;
  const mapShade = q<SVGPathElement>('map-shade') as SVGPathElement | null;
  const mapFrame = q<SVGRectElement>('map-frame') as SVGRectElement | null;
  const mapNew = qa<SVGElement>('[data-sx="map-new"]');
  const dimmed = qa<SVGPathElement>('[data-sx="dim-wire"],[data-sx="dim-root"]');
  const stages = qa<HTMLElement>('[data-sx^="stage-"]');
  /* every other card steps back once the new evidence arrives, so the eye
     stays on the new card and the page it challenges */
  const others = qa<HTMLElement>('.card').filter((el) => el !== newCard && el !== bCard);

  const mapWorld = (mapSvg?.dataset.world ?? '0 0 1 1').split(' ').map(Number);
  const zones = (mapSvg?.dataset.zones ?? '').split(' ').map(Number);

  let vw = 0;
  let vh = 0;
  let wireLen = 0;
  let wireDash: number[] = [];
  let dimFrom: number[] = [];
  let dimTo: number[] = [];
  let bBox: Box = { x: 0, y: 0, w: 0, h: 0 };
  let start = { x: 0, y: 0 };
  let goIntro = { x: 0, y: 0 };
  let goNote = { x: 0, y: 0 };
  let rest = { x: 0, y: 0 };
  let noteW = 364;
  let keys: CamKey[] = [];
  let last = -1;

  const centre = (el: Element | null | undefined) => {
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  function measure() {
    vw = doc.documentElement.clientWidth;
    vh = doc.documentElement.clientHeight;
    keys = cameraKeys(layout, vw);

    /* geometry is read with every animated element at rest */
    for (const el of [cueIntro, cueWait, cueNote, panel, note]) {
      if (!el) continue;
      el.style.transform = '';
      el.style.opacity = '';
      el.style.visibility = '';
    }
    goIntro = centre(cueIntro?.querySelector('.dm-go'));
    goNote = centre(cueNote?.querySelector('.dm-go'));
    const acts = panel ? Array.from(panel.querySelectorAll('.sx-since .dv-act')) : [];
    if (acts.length >= 2) {
      const a = acts[0].getBoundingClientRect();
      const b = acts[1].getBoundingClientRect();
      rest = { x: (a.right + b.left) / 2 + 2, y: a.bottom + 10 };
    } else rest = { x: vw * 0.3, y: vh * 0.8 };
    start = { x: vw * (layout === 'phone' ? 0.86 : 0.7), y: vh + 24 };
    noteW = note ? note.getBoundingClientRect().width || 364 : 364;

    if (newWire) {
      newWire.style.strokeDasharray = '';
      wireLen = newWire.getTotalLength();
      const dash = win.getComputedStyle(newWire).strokeDasharray;
      wireDash = dash && dash !== 'none' ? dash.split(/[\s,]+/).map(parseFloat).filter((n) => n > 0) : [];
    }
    if (bCard) bBox = { x: parseFloat(bCard.style.left), y: parseFloat(bCard.style.top), w: bCard.offsetWidth, h: bCard.offsetHeight };

    /* wires the demo fades while B is under review: read both opacities */
    dimFrom = dimmed.map((p) => {
      p.style.opacity = '';
      p.classList.remove('faded');
      return parseFloat(win.getComputedStyle(p).opacity) || 1;
    });
    dimTo = dimmed.map((p, i) => {
      p.classList.add('faded');
      const o = parseFloat(win.getComputedStyle(p).opacity);
      p.classList.remove('faded');
      return Number.isFinite(o) ? o : dimFrom[i] * 0.3;
    });

    const p = last;
    last = -1;
    if (p >= 0) seek(p);
  }

  function setCam(cam: Cam) {
    const tx = vw / 2 - cam.cx * cam.s;
    const ty = vh / 2 - cam.cy * cam.s;
    world.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) scale(${cam.s.toFixed(5)})`;
    world.style.setProperty('--inv-s', Math.min(1.75, 1 / cam.s).toFixed(2));
    world.style.setProperty('--far-s', (1 / cam.s).toFixed(4));
    world.classList.toggle('is-zoomed-out', cam.s < 0.6);
    if (dots) {
      const size = 22 * cam.s;
      dots.style.backgroundSize = `${size.toFixed(3)}px ${size.toFixed(3)}px`;
      dots.style.backgroundPosition = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;
      dots.style.opacity = Math.min(1, (cam.s - 0.25) / 0.41).toFixed(3);
    }
    if (zoomTxt) zoomTxt.textContent = `${Math.round(cam.s * 100)}%`;

    /* minimap: the demo's drawMap() viewport frame and current-zone wash */
    const v0 = { x: -tx / cam.s, y: -ty / cam.s };
    const v1 = { x: (vw - tx) / cam.s, y: (vh - ty) / cam.s };
    const midX = (v0.x + v1.x) / 2;
    let zone = 0;
    for (let i = 0; i < 4; i++) if (midX >= zones[i]) zone = i;
    stages.forEach((b, i) => b.classList.toggle('on', i === zone));
    if (mapSvg && mapFrame && mapShade && mapZone) {
      const [x0, y0, x1, y1] = mapWorld;
      const W = 230;
      const H = 102;
      const m = (x: number) => ((x - x0) * W) / (x1 - x0);
      const g = (y: number) => ((y - y0) * H) / (y1 - y0);
      mapZone.setAttribute('x', m(zones[zone]).toFixed(2));
      mapZone.setAttribute('width', (m(zones[zone + 1]) - m(zones[zone])).toFixed(2));
      const C = m(v0.x);
      const k = g(v0.y);
      const E = 2;
      const T = Math.min(Math.max(C, E), W - E - 10);
      const j = Math.min(Math.max(k, E), H - E - 8);
      const I = Math.min(Math.max(m(v1.x), T + 10), W - E);
      const V = Math.min(Math.max(g(v1.y), j + 8), H - E);
      const r = 5;
      mapFrame.setAttribute('x', T.toFixed(2));
      mapFrame.setAttribute('y', j.toFixed(2));
      mapFrame.setAttribute('width', (I - T).toFixed(2));
      mapFrame.setAttribute('height', (V - j).toFixed(2));
      const rr = `M${(T + r).toFixed(2)} ${j.toFixed(2)}H${(I - r).toFixed(2)}A${r} ${r} 0 0 1 ${I.toFixed(2)} ${(j + r).toFixed(2)}V${(V - r).toFixed(2)}A${r} ${r} 0 0 1 ${(I - r).toFixed(2)} ${V.toFixed(2)}H${(T + r).toFixed(2)}A${r} ${r} 0 0 1 ${T.toFixed(2)} ${(V - r).toFixed(2)}V${(j + r).toFixed(2)}A${r} ${r} 0 0 1 ${(T + r).toFixed(2)} ${j.toFixed(2)}Z`;
      mapShade.setAttribute('d', `M0 0H${W}V${H}H0Z${rr}`);
    }
    return { tx, ty };
  }

  function fade(el: HTMLElement | null, o: number, y = 0, scale = 1) {
    if (!el) return;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o <= 0.001 ? 'hidden' : '';
    el.style.transform = y || scale !== 1 ? `translateY(${y.toFixed(2)}px) scale(${scale.toFixed(4)})` : '';
  }

  /* the demo's cue sits centred with translate(-50%); keep that, add the rise */
  function cue(el: HTMLElement | null, o: number) {
    if (!el) return;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o <= 0.001 ? 'hidden' : '';
    const y = (1 - o) * 8;
    el.style.transform = layout === 'phone' ? `translateY(${y.toFixed(2)}px)` : `translate(-50%, ${y.toFixed(2)}px)`;
  }

  function press(el: Element | null | undefined, p: number, range: readonly [number, number]) {
    if (!(el instanceof win.HTMLElement)) return;
    const t = seg(p, range[0], range[1]);
    const down = t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
    el.style.transform = down ? `scale(${(1 - 0.05 * down).toFixed(4)})` : '';
  }

  function seek(raw: number) {
    const p = clamp01(raw);
    if (!vw) return;
    last = p;

    /* camera and minimap */
    const cam = camAt(keys, p);
    const { tx, ty } = setCam(cam);

    /* 1 · the cue, and the visitor's click on it */
    cue(cueIntro, 1 - seg(p, ...BEAT.cueIntroOut));
    press(cueIntro?.querySelector('.dm-go'), p, BEAT.press1);

    /* 2 · the evidence lands and its counter wire reaches B */
    const card = easeOut(seg(p, ...BEAT.cardIn));
    if (newCard) {
      newCard.style.opacity = card.toFixed(3);
      newCard.style.visibility = card <= 0.001 ? 'hidden' : '';
      newCard.style.transform = card < 1 ? `translateY(${(-22 * (1 - card)).toFixed(2)}px) scale(${(0.96 + 0.04 * card).toFixed(4)})` : '';
    }
    mapNew.forEach((el) => el.setAttribute('opacity', card.toFixed(3)));
    undo?.toggleAttribute('disabled', card <= 0);

    const wire = easeInOut(seg(p, ...BEAT.wire));
    if (newWire && wireLen) {
      newWire.style.strokeDasharray = dashUpTo(wire * wireLen, wireLen, wireDash);
      newWire.style.visibility = wire <= 0 ? 'hidden' : '';
    }
    if (newRoot) newRoot.style.opacity = seg(p, BEAT.wire[0] + 0.06, BEAT.wire[1]).toFixed(3);
    const tag = easeOut(seg(p, ...BEAT.tag));
    if (newTag) {
      newTag.style.opacity = tag.toFixed(3);
      newTag.style.visibility = tag <= 0.001 ? 'hidden' : '';
      newTag.style.scale = (0.7 + 0.3 * tag).toFixed(4);
    }
    const counter = seg(p, ...BEAT.counter);
    for (const el of [bCounter, bCounterSep]) {
      if (!el) continue;
      el.style.display = counter > 0 ? '' : 'none';
      el.style.opacity = counter.toFixed(3);
    }
    decDot?.classList.toggle('ctr', counter >= 0.5);

    cue(cueWait, Math.min(seg(p, ...BEAT.cueWaitIn), 1 - seg(p, ...BEAT.cueWaitOut)));

    /* 3 · Strategist, then Critic, re-check B */
    const seats: [HTMLElement | null, readonly [number, number]][] = [
      [seatStrategist, BEAT.strategist],
      [seatCritic, BEAT.critic],
    ];
    let anyBusy = false;
    for (const [seat, range] of seats) {
      if (!seat) continue;
      const on = p >= range[0] && p < range[1];
      anyBusy ||= on;
      seat.classList.toggle('rg', on);
      seat.classList.toggle('busy', on);
      /* the demo spreads the busy seat apart; ease the spacing in and out */
      const spread = window4(p, range[0], range[0] + 0.012, range[1] - 0.012, range[1]);
      seat.style.margin = spread > 0 ? `0 ${(8 * spread).toFixed(2)}px` : '';
      const ring = seat.querySelector<SVGElement>('.ring');
      if (ring) {
        const turn = seg(p, range[0], range[1]) * 720;
        ring.style.transform = `translate(-50%, -50%) rotate(${(-90 + turn).toFixed(1)}deg)`;
      }
    }
    crew?.classList.toggle('busy', anyBusy);
    const dim = seg(p, ...BEAT.dim);
    dimmed.forEach((path, i) => {
      path.style.opacity = lerp(dimFrom[i] ?? 1, dimTo[i] ?? 0.3, dim).toFixed(3);
    });
    const focus = easeOut(seg(p, BEAT.cardIn[0], BEAT.cardIn[1]));
    others.forEach((el) => {
      el.style.opacity = focus > 0.001 ? (1 - 0.58 * focus).toFixed(3) : '';
    });

    /* 4 · the camera reaches B and Strategist's note opens on it */
    if (bPin) bPin.style.opacity = seg(p, ...BEAT.pin).toFixed(3);
    const noteO = window4(p, BEAT.noteIn[0], BEAT.noteIn[1], BEAT.noteOut[0], BEAT.noteOut[1]);
    if (note) {
      const pinX = bBox.x * cam.s + tx + bBox.w * cam.s - 30;
      const top = bBox.y * cam.s + ty + 21;
      const left = Math.min(Math.max(12, pinX - (noteW - 42)), vw - noteW - 12);
      note.style.left = `${left.toFixed(1)}px`;
      note.style.top = `${top.toFixed(1)}px`;
      note.style.setProperty('--tail-x', `${(pinX - left).toFixed(1)}px`);
      fade(note, easeOut(noteO), -6 * (1 - noteO), 0.97 + 0.03 * easeOut(noteO));
    }
    cue(cueNote, Math.min(seg(p, ...BEAT.cueNoteIn), 1 - seg(p, ...BEAT.cueNoteOut)));
    press(cueNote?.querySelector('.dm-go'), p, BEAT.press2);

    /* 5 · the decision panel, with the choice left to the visitor */
    const pan = easeOut(seg(p, ...BEAT.panel));
    if (panel) {
      panel.style.opacity = pan.toFixed(3);
      panel.style.visibility = pan <= 0.001 ? 'hidden' : '';
      panel.style.transform = pan < 1 ? `translateX(${(-22 * (1 - pan)).toFixed(2)}px) scale(${(0.98 + 0.02 * pan).toFixed(4)})` : '';
    }
    decBtn?.setAttribute('aria-expanded', pan > 0.5 ? 'true' : 'false');
    for (const el of [map, tools]) {
      if (!el) continue;
      el.style.opacity = (1 - pan).toFixed(3);
      el.style.translate = pan > 0 ? `${(-10 * pan).toFixed(2)}px 0` : '';
    }

    /* the visitor's pointer: in to add the evidence, back to open the
       decision, then resting between the two choices */
    if (cursor) {
      let x = start.x;
      let y = start.y;
      let o = 0;
      let s = 1;
      const travel = (from: { x: number; y: number }, to: { x: number; y: number }, t: number) => {
        const e = easeInOut(t);
        /* a slight arc, as a hand moves */
        const lift = Math.sin(e * Math.PI) * Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.12);
        x = lerp(from.x, to.x, e);
        y = lerp(from.y, to.y, e) - lift;
      };
      if (p < BEAT.cueIntroOut[1] + 0.03) {
        travel(start, goIntro, seg(p, ...BEAT.cursorIn));
        o = Math.min(seg(p, BEAT.cursorIn[0], BEAT.cursorIn[0] + 0.02), 1 - seg(p, BEAT.cueIntroOut[1], BEAT.cueIntroOut[1] + 0.03));
        const t = seg(p, ...BEAT.press1);
        if (t > 0 && t < 1) s = 1 - 0.14 * Math.sin(t * Math.PI);
      } else if (p < BEAT.panel[0]) {
        const from = { x: goNote.x + vw * 0.12, y: vh + 24 };
        travel(from, goNote, seg(p, ...BEAT.cursorBack));
        o = seg(p, BEAT.cursorBack[0], BEAT.cursorBack[0] + 0.02);
        const t = seg(p, ...BEAT.press2);
        if (t > 0 && t < 1) s = 1 - 0.14 * Math.sin(t * Math.PI);
      } else {
        travel(goNote, rest, seg(p, ...BEAT.cursorRest));
        o = 1;
      }
      cursor.style.opacity = o.toFixed(3);
      cursor.style.visibility = o <= 0.001 ? 'hidden' : '';
      cursor.style.transform = `translate(${(x - 3).toFixed(1)}px, ${(y - 2).toFixed(1)}px) scale(${s.toFixed(3)})`;
    }
  }

  measure();
  return { measure, seek };
}
