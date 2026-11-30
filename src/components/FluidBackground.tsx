import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const quadVertexShader = `
varying vec2 v_uv;
void main() {
  v_uv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

/* Flow-field pre-pass — streamfunction ψ, velocity = curl ψ (divergence-free:
 * the water is incompressible, vortices conserve).
 *
 * What makes it feel like water rather than a sliding texture:
 *  1. The potential domain is itself warped by a slower fbm — the riverbed
 *     breathes, so currents meander and reorganize instead of translating
 *     rigidly across the screen.
 *  2. The prevailing drift slowly veers (rotating drift vector) — tidal,
 *     not conveyor-belt.
 *  3. A finer second potential adds the small eddies real streams have.
 * Output: RG = velocity (unnormalized), B = speed. */
const flowFragmentShader = `
precision highp float;

uniform float u_time;
uniform float uAspect;

varying vec2 v_uv;

float rand(vec2 n) {
  return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = rand(i);
  float b = rand(i + vec2(1.0, 0.0));
  float c = rand(i + vec2(0.0, 1.0));
  float d = rand(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 4; i++) {
    sum += noise(p * freq) * amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum;
}

float psi(vec2 p, float t) {
  vec2 warp = vec2(
    fbm(p * 0.33 + vec2(t * 0.10, -t * 0.07)),
    fbm(p * 0.33 + vec2(-t * 0.06, t * 0.09) + 5.2)
  );
  vec2 q = p + (warp - 0.5) * 1.35;

  float veer = t * 0.06;
  vec2 drift = vec2(cos(veer), -sin(veer)) * t * 0.16;

  float body = fbm(q * 0.75 + drift);
  float eddies = fbm(q * 1.9 - drift * 1.6 + 11.3);
  return body + eddies * 0.35;
}

void main() {
  vec2 p = (v_uv * 2.0 - 1.0) * vec2(uAspect, 1.0);
  float t = u_time * 0.2;

  float e = 0.012;
  float n1 = psi(p + vec2(0.0, e), t);
  float n2 = psi(p - vec2(0.0, e), t);
  float n3 = psi(p + vec2(e, 0.0), t);
  float n4 = psi(p - vec2(e, 0.0), t);

  vec2 field = vec2(n1 - n2, n4 - n3) * 0.7;
  float speed = length(field);

  gl_FragColor = vec4(field, speed, 1.0);
}
`;

/* Particle update — 64×64 texels = 4096 passive tracers.
 *
 * Two changes from plain Euler advection, both about honesty of motion:
 *  1. RK2 midpoint integration: tracers follow curved streamlines without
 *     the Euler spiral-out, so paths bend the way water bends.
 *  2. The pointer injects real momentum: parcels near the hand are dragged
 *     along its (smoothed, clamped) velocity with a Gaussian falloff, so
 *     silk threads visibly part and curl around a moving cursor instead of
 *     the image merely warping.
 * RG = position in centered flow coords, B = age, A = lifetime. */
const particleUpdateShader = `
precision highp float;

uniform sampler2D uPosTex;
uniform sampler2D u_flowTex;
uniform float uFirst;
uniform float uAspect;
uniform float uDt;
uniform vec4 uPointer; /* xy: pos (flow coords), zw: velocity (flow units/s) */

varying vec2 v_uv;

float hash(vec2 n) {
  return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
}

vec2 flowVec(vec2 pos) {
  vec2 fuv = clamp(pos / vec2(uAspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  return texture2D(u_flowTex, fuv).rg;
}

void main() {
  vec2 cell = floor(v_uv * 64.0);
  vec4 prev = texture2D(uPosTex, v_uv);
  vec2 pos = prev.rg;
  float age = prev.b + uDt;
  float life = prev.a;

  if (uFirst > 0.5) {
    pos = vec2(
      (hash(cell + 1.7) * 2.0 - 1.0) * uAspect,
      hash(cell + 9.2) * 2.0 - 1.0
    );
    age = hash(cell + 3.3) * 8.0;
    life = 4.0 + hash(cell + 5.1) * 7.0;
  }

  /* RK2 midpoint — step scale 6.5/s: stately "deep water" pace */
  float step = 6.5 * uDt;
  vec2 v1 = flowVec(pos);
  vec2 mid = pos + v1 * step * 0.5;
  vec2 v2 = flowVec(mid);
  pos += v2 * step;

  /* the hand in the water */
  vec2 pd = pos - uPointer.xy;
  float fall = exp(-dot(pd, pd) * 2.6);
  pos += uPointer.zw * fall * uDt * 1.4;

  if (age > life || abs(pos.x) > uAspect || abs(pos.y) > 1.0) {
    float epoch = cell.x * 0.13 + cell.y * 0.29 + floor(age / max(life, 0.001)) * 7.31;
    pos = vec2(
      (hash(cell + epoch) * 2.0 - 1.0) * uAspect,
      hash(cell + epoch + 4.4) * 2.0 - 1.0
    );
    age = 0.0;
    life = 4.0 + hash(cell + epoch + 8.8) * 7.0;
  }

  gl_FragColor = vec4(pos, age, life);
}
`;

/* Trail fade — exponential decay plus a bare whisper of dispersion: just
 * enough to age threads like dye, never enough to blur them. */
const trailFadeShader = `
precision highp float;

uniform sampler2D uTrailTex;
uniform vec2 uTexel;

varying vec2 v_uv;

void main() {
  vec3 c = texture2D(uTrailTex, v_uv).rgb * 0.86;
  vec3 s = texture2D(uTrailTex, v_uv + vec2(uTexel.x, 0.0)).rgb
         + texture2D(uTrailTex, v_uv - vec2(uTexel.x, 0.0)).rgb
         + texture2D(uTrailTex, v_uv + vec2(0.0, uTexel.y)).rgb
         + texture2D(uTrailTex, v_uv - vec2(0.0, uTexel.y)).rgb;
  vec3 t = c + s * 0.03;
  /* long persistence: deposits overlap into unbroken silk ~2–3 s long */
  gl_FragColor = vec4(t * 0.976, 1.0);
}
`;

/* Parcel deposition — soft round dots drawn additively into the trail
 * buffer. Width and weight vary per parcel (hashed), so threads read as
 * many strands of slightly different gauge, not one uniform pen. Deposit
 * is gated by local water speed: still parcels paint nothing, calm water
 * stays truly calm. */
const pointsVertexShader = `
precision highp float;

uniform sampler2D uPosTex;
uniform sampler2D u_flowTex;
uniform float uAspect;
uniform float uPointScale;

attribute float aIndex;

varying float v_alpha;

void main() {
  vec2 texuv = (vec2(mod(aIndex, 64.0), floor(aIndex / 64.0)) + 0.5) / 64.0;
  vec2 pos = texture2D(uPosTex, texuv).rg;

  vec2 fuv = clamp(pos / vec2(uAspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  float speed = texture2D(u_flowTex, fuv).b;

  float gauge = fract(sin(aIndex * 12.9898) * 43758.5453);
  /* only the genuine fast cores paint — after the field rescale the
   * distribution sits higher, so the gate moves up with it and calm water
   * (the majority of the frame) stays truly calm. Alpha carries the
   * tighter, finer dot: small footprint needs more ink per stamp. */
  v_alpha = smoothstep(0.008, 0.022, speed) * 0.15 * (0.55 + 0.45 * gauge);

  gl_Position = vec4(pos.x / uAspect, pos.y, 0.0, 1.0);
  gl_PointSize = uPointScale * (0.75 + 0.5 * gauge);
}
`;

const pointsFragmentShader = `
precision highp float;

varying float v_alpha;

void main() {
  vec2 d = gl_PointCoord - 0.5;
  /* tight core, quick falloff — crisp silk strands, not soft blobs */
  float a = smoothstep(0.12, 0.01, dot(d, d));
  gl_FragColor = vec4(vec3(a * v_alpha), 1.0);
}
`;

/* Display — 4096 water parcels ride the curl field and deposit fading
 * trails: clean continuous silk threads, denser and brighter where the
 * current runs fast, open calm water elsewhere. The pointer bends the body
 * of water locally and leaves a faint wake, both computed from its own
 * smoothed motion.
 *
 * The palette is what makes it read as WATER rather than ink: a deep
 * blue-black body (dark absorbs, so open water stays nearly black), a cold
 * desaturated cyan on the threads (light carried by moving current), and a
 * sparse high-frequency glint riding only the live lanes — moonlight on a
 * night sea, not fog. The body shading is deliberately low-contrast: cloudy
 * fbm murk is what made the old version look dirty. */
const currentFragmentShader = `
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform sampler2D u_flowTex;
uniform sampler2D u_trailTex;
uniform vec4 uPointer; /* xy: pos (flow coords), zw: velocity (flow units/s) */

varying vec2 v_uv;

float rand(vec2 n) {
  return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = rand(i);
  float b = rand(i + vec2(1.0, 0.0));
  float c = rand(i + vec2(0.0, 1.0));
  float d = rand(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 4; i++) {
    sum += noise(p * freq) * amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum;
}

vec3 flowAt(vec2 c, float aspect) {
  vec2 fuv = clamp(c / vec2(aspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  return texture2D(u_flowTex, fuv).rgb;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;

  /* the hand bends the body of water locally, proportional to its speed */
  vec2 c0 = (uv * 2.0 - 1.0) * vec2(aspect, 1.0);
  vec2 pd = c0 - uPointer.xy;
  float pfall = exp(-dot(pd, pd) * 2.2);
  float pspeed = min(length(uPointer.zw), 6.0);
  uv += uPointer.zw * pfall * 0.018;

  vec2 c = (uv * 2.0 - 1.0) * vec2(aspect, 1.0);

  float t = u_time * 0.2;

  /* local current speed — thresholds track the rescaled field (fast cores
   * sit ~0.02–0.035; calm water below ~0.008) */
  float speed = flowAt(c, aspect).b;
  float speedGlow = smoothstep(0.008, 0.028, speed);

  /* deposited trails, filmic soft tone map */
  vec2 fuv = clamp(c / vec2(aspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  float trail = texture2D(u_trailTex, fuv).r;
  float v = 1.0 - exp(-trail * 3.8);
  float streaks = smoothstep(0.10, 0.70, v);
  streaks *= 0.35 + 0.65 * speedGlow;

  /* the hand's wake glows faintly */
  float wake = pfall * (pspeed / 6.0);
  streaks = clamp(streaks + wake * 0.14 + wake * 0.35 * streaks, 0.0, 1.0);

  /* deep-water body: gentle large-scale depth variation, compressed hard —
   * open water should read as clean dark depth, not cloudy murk */
  vec2 warp = vec2(fbm(uv * 0.5 + t), fbm(uv * 0.5 + t + 2.0));
  float haze = fbm(uv * 1.05 + warp * 0.6);
  haze = smoothstep(0.15, 0.95, haze);

  /* night-water palette: blue-black depth → clear cold teal → chromatic
   * cyan crest. Chroma carries the "water" read — gray reads as ink */
  vec3 deep  = vec3(0.010, 0.020, 0.034);
  vec3 mid   = vec3(0.024, 0.058, 0.082);
  vec3 crest = vec3(0.165, 0.335, 0.410);

  vec3 col = mix(deep, mid, haze * 0.35 + speedGlow * 0.10);

  /* depth vignette — the body darkens toward the edges like a real basin;
   * applied before the crest so threads keep their light */
  float vig = smoothstep(1.9, 0.6, length(c0));
  col *= 0.72 + 0.28 * vig;

  col = mix(col, crest, streaks * 0.92);

  /* glint: sparse sparkles riding only the live lanes — light catching
   * moving water. High-frequency, slow-drifting, tightly gated */
  float glint = noise(uv * 90.0 + vec2(t * 3.0, -t * 2.0));
  glint = smoothstep(0.90, 0.99, glint) * speedGlow * streaks;
  col += glint * vec3(0.10, 0.17, 0.20);

  gl_FragColor = vec4(col, 1.0);
}
`;

interface FluidBackgroundProps {
  isActive?: boolean;
}

export default function FluidBackground({ isActive = true }: FluidBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animFrameRef = useRef<number>(0);
  const isActiveRef = useRef(isActive);
  const restartRef = useRef<() => void>(() => {});
  const reducedMotion = usePrefersReducedMotion();
  const reducedRef = useRef(reducedMotion);

  /* Pointer state in centered flow coords. Raw events set the target
   * position and an instantaneous velocity; both are exponentially smoothed
   * per frame, and the target velocity decays between events — the water
   * feels the hand's intent, not its jitter. */
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, lastT: 0 });

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
    /* motion re-enabled: restart the render loop (it self-terminates
       on the next frame when reduced motion turns on) */
    if (!reducedMotion) restartRef.current();
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
    rendererRef.current = renderer;
    /* every pass below paints fullscreen (or draws additively on purpose),
     * so per-pass clearing is handled manually */
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1);

    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const simW = Math.floor(w * 0.5);
    const simH = Math.floor(h * 0.5);
    /* trail buffers run finer than the flow sim — thread sharpness is set
     * here, and half-res trails were the main source of the soft, blurry
     * read */
    const trailW = Math.floor(w * 0.75);
    const trailH = Math.floor(h * 0.75);

    const rtOptions: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.FloatType,
    };

    /* flow field texture: curl ψ + speed, refreshed every frame */
    const flowRT = new THREE.WebGLRenderTarget(simW, simH, rtOptions);

    /* particle state: 64×64 exact texels (nearest — positions must not
     * interpolate), ping-pong */
    const posOptions: THREE.RenderTargetOptions = {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.FloatType,
    };
    let posA = new THREE.WebGLRenderTarget(64, 64, posOptions);
    let posB = new THREE.WebGLRenderTarget(64, 64, posOptions);

    /* trail accumulation, ping-pong */
    let trailA = new THREE.WebGLRenderTarget(trailW, trailH, rtOptions);
    let trailB = new THREE.WebGLRenderTarget(trailW, trailH, rtOptions);

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const clearTarget = (rt: THREE.WebGLRenderTarget) => {
      renderer.setRenderTarget(rt);
      renderer.clear(true, false, false);
    };
    [flowRT, trailA, trailB].forEach(clearTarget);

    const flowMat = new THREE.ShaderMaterial({
      vertexShader: quadVertexShader,
      fragmentShader: flowFragmentShader,
      uniforms: {
        u_time: { value: 0 },
        uAspect: { value: w / h },
      },
    });

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: quadVertexShader,
      fragmentShader: particleUpdateShader,
      uniforms: {
        uPosTex: { value: posA.texture },
        u_flowTex: { value: flowRT.texture },
        uFirst: { value: 1 },
        uAspect: { value: w / h },
        uDt: { value: 1 / 60 },
        uPointer: { value: new THREE.Vector4(0, 0, 0, 0) },
      },
    });

    const trailFadeMat = new THREE.ShaderMaterial({
      vertexShader: quadVertexShader,
      fragmentShader: trailFadeShader,
      uniforms: {
        uTrailTex: { value: trailA.texture },
        uTexel: { value: new THREE.Vector2(1 / trailW, 1 / trailH) },
      },
    });

    /* 4096 tracers as points; positions live in posRT, fetched in the
     * vertex shader by index (WebGL2 vertex texture fetch) */
    const parcelCount = 64 * 64;
    const pointsGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(parcelCount * 3);
    const indices = new Float32Array(parcelCount);
    for (let i = 0; i < parcelCount; i++) indices[i] = i;
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pointsGeo.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1));

    const pointsMat = new THREE.ShaderMaterial({
      vertexShader: pointsVertexShader,
      fragmentShader: pointsFragmentShader,
      uniforms: {
        uPosTex: { value: posA.texture },
        u_flowTex: { value: flowRT.texture },
        uAspect: { value: w / h },
        uPointScale: { value: 2.6 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    const points = new THREE.Points(pointsGeo, pointsMat);
    points.frustumCulled = false;
    const pointsScene = new THREE.Scene();
    pointsScene.add(points);

    const displayMat = new THREE.ShaderMaterial({
      vertexShader: quadVertexShader,
      fragmentShader: currentFragmentShader,
      uniforms: {
        u_time: { value: 0 },
        u_resolution: { value: new THREE.Vector2(w, h) },
        u_flowTex: { value: flowRT.texture },
        u_trailTex: { value: trailA.texture as THREE.Texture },
        uPointer: { value: new THREE.Vector4(0, 0, 0, 0) },
      },
    });

    const flowScene = new THREE.Scene();
    const flowQuad = new THREE.Mesh(quadGeo, flowMat);
    flowScene.add(flowQuad);

    const particleScene = new THREE.Scene();
    const particleQuad = new THREE.Mesh(quadGeo, particleMat);
    particleScene.add(particleQuad);

    const trailFadeScene = new THREE.Scene();
    const trailFadeQuad = new THREE.Mesh(quadGeo, trailFadeMat);
    trailFadeScene.add(trailFadeQuad);

    const displayScene = new THREE.Scene();
    const displayQuad = new THREE.Mesh(quadGeo, displayMat);
    displayScene.add(displayQuad);

    const startTime = performance.now();
    let firstFrame = true;
    let lastT = startTime;

    /* Reduced-motion path: freeze the field at one moment, then pre-run the
     * tracer sim so the still frame still shows settled silk threads rather
     * than bare water. One burst of compute, no animation loop. */
    const renderStaticFrame = () => {
      flowMat.uniforms.u_time.value = 8;
      renderer.setRenderTarget(flowRT);
      renderer.render(flowScene, camera);

      particleMat.uniforms.uDt.value = 1 / 60;
      particleMat.uniforms.uPointer.value.set(0, 0, 0, 0);
      for (let i = 0; i < 200; i++) {
        particleMat.uniforms.uPosTex.value = posA.texture;
        particleMat.uniforms.uFirst.value = firstFrame ? 1 : 0;
        firstFrame = false;
        renderer.setRenderTarget(posB);
        renderer.render(particleScene, camera);
        const tp = posA;
        posA = posB;
        posB = tp;

        trailFadeMat.uniforms.uTrailTex.value = trailA.texture;
        pointsMat.uniforms.uPosTex.value = posA.texture;
        renderer.setRenderTarget(trailB);
        renderer.render(trailFadeScene, camera);
        renderer.render(pointsScene, camera);
        const tt = trailA;
        trailA = trailB;
        trailB = tt;
      }

      displayMat.uniforms.u_time.value = 8;
      displayMat.uniforms.u_trailTex.value = trailA.texture;
      displayMat.uniforms.uPointer.value.set(0, 0, 0, 0);
      renderer.setRenderTarget(null);
      renderer.clear(true, true, false);
      renderer.render(displayScene, camera);
    };

    const animate = () => {
      if (reducedRef.current) {
        renderStaticFrame();
        return; /* do not schedule another frame */
      }
      animFrameRef.current = requestAnimationFrame(animate);

      if (!isActiveRef.current) return;

      const now = performance.now();
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;
      const elapsed = (now - startTime) / 1000;

      /* pointer: ease position toward target, ease velocity toward the
       * event-injected target, decay the target between events */
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.28;
      p.y += (p.ty - p.y) * 0.28;
      const svx = displayMat.uniforms.uPointer.value.z + (p.vx - displayMat.uniforms.uPointer.value.z) * 0.16;
      const svy = displayMat.uniforms.uPointer.value.w + (p.vy - displayMat.uniforms.uPointer.value.w) * 0.16;
      p.vx *= 0.86;
      p.vy *= 0.86;
      displayMat.uniforms.uPointer.value.set(p.x, p.y, svx, svy);
      particleMat.uniforms.uPointer.value.set(p.x, p.y, svx, svy);
      particleMat.uniforms.uDt.value = dt;

      // 1. Flow pass: curl ψ + speed -> flowRT
      flowMat.uniforms.u_time.value = elapsed;
      renderer.setRenderTarget(flowRT);
      renderer.render(flowScene, camera);

      // 2. Tracers advect (RK2 + pointer impulse): posA -> posB
      particleMat.uniforms.uPosTex.value = posA.texture;
      particleMat.uniforms.uFirst.value = firstFrame ? 1 : 0;
      renderer.setRenderTarget(posB);
      renderer.render(particleScene, camera);
      const tp = posA;
      posA = posB;
      posB = tp;
      firstFrame = false;

      // 3. Trails: fade + disperse previous (trailA -> trailB), deposit on top
      trailFadeMat.uniforms.uTrailTex.value = trailA.texture;
      pointsMat.uniforms.uPosTex.value = posA.texture;
      renderer.setRenderTarget(trailB);
      renderer.render(trailFadeScene, camera);
      renderer.render(pointsScene, camera);
      const tt = trailA;
      trailA = trailB;
      trailB = tt;

      // 4. Display pass
      displayMat.uniforms.u_time.value = elapsed;
      displayMat.uniforms.u_trailTex.value = trailA.texture;
      renderer.setRenderTarget(null);
      renderer.clear(true, true, false);
      renderer.render(displayScene, camera);
    };

    animate();
    /* allow the reduced-motion toggle to restart the loop */
    restartRef.current = () => {
      cancelAnimationFrame(animFrameRef.current);
      lastT = performance.now();
      animFrameRef.current = requestAnimationFrame(animate);
    };

    const onPointerMove = (e: PointerEvent) => {
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      const fx = ((e.clientX / cw) * 2 - 1) * (cw / ch);
      const fy = 1 - (e.clientY / ch) * 2;
      const p = pointerRef.current;
      const now = performance.now();
      if (p.lastT) {
        const dtm = Math.max((now - p.lastT) / 1000, 0.008);
        let ivx = (fx - p.tx) / dtm;
        let ivy = (fy - p.ty) / dtm;
        const sp = Math.hypot(ivx, ivy);
        if (sp > 6) {
          ivx = (ivx / sp) * 6;
          ivy = (ivy / sp) * 6;
        }
        p.vx = ivx;
        p.vy = ivy;
      }
      p.tx = fx;
      p.ty = fy;
      p.lastT = now;
    };

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      renderer.setSize(nw, nh);
      displayMat.uniforms.u_resolution.value.set(nw, nh);

      const nsw = Math.floor(nw * 0.5);
      const nsh = Math.floor(nh * 0.5);
      const ntw = Math.floor(nw * 0.75);
      const nth = Math.floor(nh * 0.75);
      flowRT.setSize(nsw, nsh);
      trailA.setSize(ntw, nth);
      trailB.setSize(ntw, nth);
      clearTarget(trailA);
      clearTarget(trailB);
      trailFadeMat.uniforms.uTexel.value.set(1 / ntw, 1 / nth);
      flowMat.uniforms.uAspect.value = nw / nh;
      particleMat.uniforms.uAspect.value = nw / nh;
      pointsMat.uniforms.uAspect.value = nw / nh;

      /* loop is stopped under reduced motion — repaint the static frame */
      if (reducedRef.current) renderStaticFrame();
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      flowRT.dispose();
      posA.dispose();
      posB.dispose();
      trailA.dispose();
      trailB.dispose();
      flowMat.dispose();
      particleMat.dispose();
      trailFadeMat.dispose();
      pointsMat.dispose();
      pointsGeo.dispose();
      displayMat.dispose();
      quadGeo.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
      }}
    />
  );
}
