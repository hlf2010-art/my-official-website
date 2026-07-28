import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useBackgroundMode } from './backgroundMode';
import BackgroundModeToggle from './BackgroundModeToggle';

const fluidVertexShader = `
varying vec2 v_uv;
void main() {
  v_uv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

const fluidFragmentShader = `
precision highp float;

uniform sampler2D uFluidTex;
uniform vec2 uResolution;
uniform vec4 iMouse;
uniform float uBrushSize;
uniform float uBrushStrength;
uniform float uFluidDecay;
uniform float uTrailLength;
uniform float uStopDecay;

varying vec2 v_uv;

vec3 encodeFluid(vec3 state) {
  return state / 0.8 + 0.5;
}

vec3 decodeFluid(vec3 raw) {
  return (raw - 0.5) * 0.8;
}

float lineDistance(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  return length(p - (a + t * ab));
}

void main() {
  vec2 pixel = v_uv * uResolution;
  vec2 texel = 1.0 / uResolution;

  vec3 prev = decodeFluid(texture2D(uFluidTex, v_uv).rgb);
  vec2 vel = prev.rg;
  float ink = prev.b;

  vec3 left = decodeFluid(texture2D(uFluidTex, v_uv + vec2(-texel.x, 0.0)).rgb);
  vec3 right = decodeFluid(texture2D(uFluidTex, v_uv + vec2(texel.x, 0.0)).rgb);
  vec3 up = decodeFluid(texture2D(uFluidTex, v_uv + vec2(0.0, texel.y)).rgb);
  vec3 down = decodeFluid(texture2D(uFluidTex, v_uv + vec2(0.0, -texel.y)).rgb);

  vec2 avgVel = (left.rg + right.rg + up.rg + down.rg) * 0.25;
  float avgInk = (left.b + right.b + up.b + down.b) * 0.25;
  vel = mix(vel, avgVel, 0.28);
  ink = mix(ink, avgInk, 0.28);

  vec2 advUV = v_uv - vel * texel * 1.2;
  vec3 advected = decodeFluid(texture2D(uFluidTex, advUV).rgb);
  vel = mix(vel, advected.rg, 0.45);
  ink = mix(ink, advected.b, 0.45);

  vec2 mousePos = iMouse.xy;
  vec2 mousePrev = iMouse.zw;
  vec2 motionVec = mousePos - mousePrev;
  float motionLen = length(motionVec);
  if (motionLen > 6.0) {
    motionVec = motionVec / motionLen * 6.0;
  }

  bool hasMotion = length(iMouse.xy) > 0.0;

  if (hasMotion) {
    float qLine = lineDistance(pixel, mousePos, mousePrev);
    float qPoint = distance(pixel, mousePos);
    float q = mix(qLine, qPoint, 0.4);

    float brushSizeFactor = 2.2e-4 / uBrushSize;
    float strengthFactor = 0.03 * uBrushStrength;
    float brushMask = exp(-q * q * brushSizeFactor);

    vel += motionVec * brushMask * strengthFactor;
    ink += brushMask * strengthFactor * 3.0;
  }

  vel *= uFluidDecay;
  ink *= uTrailLength;

  if (hasMotion && motionLen < 0.5) {
    float cursorDist = distance(pixel, mousePos);
    float nearCursor = exp(-cursorDist * cursorDist * 1e-5);
    vel *= mix(1.0, uStopDecay, nearCursor);
    ink *= mix(1.0, uStopDecay, nearCursor);
  }

  vel = clamp(vel, vec2(-0.4), vec2(0.4));
  ink = clamp(ink, -0.4, 0.4);

  gl_FragColor = vec4(encodeFluid(vec3(vel, ink)), 1.0);
}
`;

const displayVertexShader = `
varying vec2 v_uv;
void main() {
  v_uv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

/* White smoke (default) — domain-warped fbm fog */
const displayFragmentShader = `
precision highp float;

uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_resolution;
uniform sampler2D u_fluid;
uniform sampler2D u_flowTex;
uniform sampler2D u_trailTex;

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
  for (int i = 0; i < 6; i++) {
    sum += noise(p * freq) * amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum;
}

vec3 sampleFluidState(vec2 uv) {
  vec3 raw = texture2D(u_fluid, uv).rgb;
  return (raw - 0.5) * 0.8;
}

void main() {
  vec2 uv = v_uv;

  vec3 fluidState = sampleFluidState(v_uv);
  vec2 fluidVel = fluidState.rg;
  float fluidInk = fluidState.b;

  uv += fluidVel * (0.038 + 0.18 * fluidInk);

  uv = uv * 2.0 - 1.0;

  vec2 aspect = vec2(u_resolution.x / u_resolution.y, 1.0);
  uv *= aspect;

  float t = u_time * 0.2;

  vec2 movement;
  movement.x = fbm(uv * 0.5 + t);
  movement.y = fbm(uv * 0.5 + t + 2.0);

  float pattern = fbm(uv + movement);
  pattern = smoothstep(0.0, 1.0, pattern);

  /* White smoke: same perceived-luminance ramp as the original blue
   * (0.037 / 0.136 / 0.59), so legibility and structure are unchanged. */
  vec3 color1 = vec3(0.037, 0.037, 0.037);
  vec3 color2 = vec3(0.136, 0.136, 0.136);
  vec3 color3 = vec3(0.590, 0.590, 0.590);

  vec3 finalColor = mix(mix(color1, color2, pattern), color3, pattern * pattern);

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

/* Flow-field pre-pass for the ocean-current mode.
 *
 * Streamfunction ψ: a slow fbm potential carried by a prevailing drift.
 * Velocity = curl ψ = (∂ψ/∂y, −∂ψ/∂x), divergence-free by construction:
 * the water is incompressible — no sources, no sinks, vortices conserve.
 * Fast lanes appear naturally where ψ contours bunch (continuity).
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

void main() {
  vec2 p = (v_uv * 2.0 - 1.0) * vec2(uAspect, 1.0);
  float t = u_time * 0.2;
  vec2 drift = vec2(t * 0.055, -t * 0.033);

  float e = 0.012;
  float n1 = fbm((p + vec2(0.0, e)) * 0.75 + drift);
  float n2 = fbm((p - vec2(0.0, e)) * 0.75 + drift);
  float n3 = fbm((p + vec2(e, 0.0)) * 0.75 + drift);
  float n4 = fbm((p - vec2(e, 0.0)) * 0.75 + drift);

  vec2 field = vec2(n1 - n2, n4 - n3);
  float speed = length(field);

  gl_FragColor = vec4(field, speed, 1.0);
}
`;

/* Particle update — 64×64 texels = 4096 water parcels.
 * Lagrangian advection: each parcel rides the Eulerian curl field.
 * Parcels older than their lifetime (or swept out of frame) respawn at a
 * hashed position, so the population and coverage stay statistically
 * steady. RG = position in centered flow coords, B = age, A = lifetime. */
const particleUpdateShader = `
precision highp float;

uniform sampler2D uPosTex;
uniform sampler2D u_flowTex;
uniform float uFirst;
uniform float uAspect;

varying vec2 v_uv;

float hash(vec2 n) {
  return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
}

void main() {
  vec2 cell = floor(v_uv * 64.0);
  vec4 prev = texture2D(uPosTex, v_uv);
  vec2 pos = prev.rg;
  float age = prev.b + 0.016;
  float life = prev.a;

  if (uFirst > 0.5) {
    pos = vec2(
      (hash(cell + 1.7) * 2.0 - 1.0) * uAspect,
      hash(cell + 9.2) * 2.0 - 1.0
    );
    age = hash(cell + 3.3) * 8.0;
    life = 4.0 + hash(cell + 5.1) * 7.0;
  }

  vec2 fuv = clamp(pos / vec2(uAspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  vec3 f = texture2D(u_flowTex, fuv).rgb;

  /* one Euler step per frame (~60 fps): parcels in fast lanes travel
   * visibly faster — real advection, no fake motion. Step size is kept
   * well below the deposit dot size so threads stay continuous, and the
   * whole field moves at "deep water" pace — felt, not watched. */
  pos += f.rg * 0.14;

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

/* Trail fade — previous frame's trails decay exponentially */
const trailFadeShader = `
precision highp float;

uniform sampler2D uTrailTex;

varying vec2 v_uv;

void main() {
  vec3 t = texture2D(uTrailTex, v_uv).rgb;
  /* long persistence: deposits overlap frame-over-frame into unbroken
   * silk threads ~2–3 s long, not dashed segments */
  gl_FragColor = vec4(t * 0.968, 1.0);
}
`;

/* Parcel deposition — soft round dots drawn additively into the trail
 * buffer; consecutive frames overlap into continuous silky threads.
 * Deposit is gated by local water speed: still parcels paint nothing,
 * so calm water stays truly calm and only live current shows silk. */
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
  /* balanced gate: about half the parcels (the genuine fast lanes)
   * deposit continuously, so threads stay unbroken while ~40–50% of
   * the frame remains open calm water */
  v_alpha = smoothstep(0.0060, 0.0145, speed) * 0.050;

  gl_Position = vec4(pos.x / uAspect, pos.y, 0.0, 1.0);
  gl_PointSize = uPointScale;
}
`;

const pointsFragmentShader = `
precision highp float;

varying float v_alpha;

void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.25, 0.02, dot(d, d));
  gl_FragColor = vec4(vec3(a * v_alpha), 1.0);
}
`;

/* Ocean current (prototype) — GPU particle trails over deep water.
 * 4096 water parcels ride a divergence-free curl field and deposit fading
 * trails: clean continuous silk threads, denser and brighter where the
 * current runs fast, open calm water elsewhere. Pointer input stirs the
 * whole body. Monochrome, quiet, physically honest. */
const currentFragmentShader = `
precision highp float;

uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_resolution;
uniform sampler2D u_fluid;
uniform sampler2D u_flowTex;
uniform sampler2D u_trailTex;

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

vec3 sampleFluidState(vec2 uv) {
  vec3 raw = texture2D(u_fluid, uv).rgb;
  return (raw - 0.5) * 0.8;
}

vec3 flowAt(vec2 c, float aspect) {
  vec2 fuv = clamp(c / vec2(aspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  return texture2D(u_flowTex, fuv).rgb;
}

void main() {
  vec2 uv = v_uv;

  vec3 fluidState = sampleFluidState(v_uv);
  vec2 fluidVel = fluidState.rg;
  float fluidInk = fluidState.b;

  /* the pointer's wake bends the whole body of water */
  uv += fluidVel * (0.05 + 0.22 * fluidInk);

  float aspect = u_resolution.x / u_resolution.y;
  vec2 c = (uv * 2.0 - 1.0) * vec2(aspect, 1.0);

  float t = u_time * 0.2;

  /* local current speed — measured at potential scale 0.75:
   * p25=0.0059, p50=0.0100, p75=0.0147, p90=0.0202 */
  float speed = flowAt(c, aspect).b;
  float speedGlow = smoothstep(0.006, 0.020, speed);

  /* deposited trails, filmic soft tone map (deposit alpha is halved in
   * the calm profile, so the gain rises to keep mid-tone variation) */
  vec2 fuv = clamp(c / vec2(aspect, 1.0) * 0.5 + 0.5, 0.001, 0.999);
  float trail = texture2D(u_trailTex, fuv).r;
  float v = 1.0 - exp(-trail * 4.0);
  float streaks = smoothstep(0.05, 0.75, v);
  streaks *= 0.35 + 0.65 * speedGlow;

  /* the pointer's wake glows faintly */
  float wake = max(fluidInk, 0.0);
  streaks = clamp(streaks + wake * 0.08 + wake * 0.4 * streaks, 0.0, 1.0);

  /* deep-water body: very dim domain-warped shading */
  vec2 warp = vec2(fbm(uv * 0.5 + t), fbm(uv * 0.5 + t + 2.0));
  float haze = fbm(uv * 1.05 + warp * 0.6);
  haze = smoothstep(0.0, 1.0, haze);

  /* "deep undercurrent" profile: crest at 0.36 — well below the smoke's
   * 0.59, because crisp moving edges read brighter than soft clouds at
   * equal luminance */
  vec3 deep  = vec3(0.026, 0.026, 0.026);
  vec3 mid   = vec3(0.085, 0.085, 0.085);
  vec3 crest = vec3(0.320, 0.320, 0.320);

  vec3 col = mix(deep, mid, haze * 0.5 + speedGlow * 0.08);
  col = mix(col, crest, streaks * 0.92);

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
  const mouseRef = useRef({ x: 0, y: 0, px: 0, py: 0 });
  const mouseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isActiveRef = useRef(isActive);
  const restartRef = useRef<() => void>(() => {});
  const reducedMotion = usePrefersReducedMotion();
  const reducedRef = useRef(reducedMotion);
  const bgMode = useBackgroundMode();
  const bgModeRef = useRef(bgMode);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    bgModeRef.current = bgMode;
  }, [bgMode]);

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

    const rtOptions: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.FloatType,
    };

    let fluidA = new THREE.WebGLRenderTarget(simW, simH, rtOptions);
    let fluidB = new THREE.WebGLRenderTarget(simW, simH, rtOptions);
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
    let trailA = new THREE.WebGLRenderTarget(simW, simH, rtOptions);
    let trailB = new THREE.WebGLRenderTarget(simW, simH, rtOptions);

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const clearTarget = (rt: THREE.WebGLRenderTarget) => {
      renderer.setRenderTarget(rt);
      renderer.clear(true, false, false);
    };
    [fluidA, fluidB, flowRT, trailA, trailB].forEach(clearTarget);

    const fluidMat = new THREE.ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: fluidFragmentShader,
      uniforms: {
        uFluidTex: { value: fluidA.texture },
        uResolution: { value: new THREE.Vector2(simW, simH) },
        iMouse: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBrushSize: { value: 1.0 },
        uBrushStrength: { value: 1.0 },
        uFluidDecay: { value: 0.985 },
        uTrailLength: { value: 0.97 },
        uStopDecay: { value: 0.92 },
      },
    });

    const flowMat = new THREE.ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: flowFragmentShader,
      uniforms: {
        u_time: { value: 0 },
        uAspect: { value: w / h },
      },
    });

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: particleUpdateShader,
      uniforms: {
        uPosTex: { value: posA.texture },
        u_flowTex: { value: flowRT.texture },
        uFirst: { value: 1 },
        uAspect: { value: w / h },
      },
    });

    const trailFadeMat = new THREE.ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: trailFadeShader,
      uniforms: {
        uTrailTex: { value: trailA.texture },
      },
    });

    /* 4096 parcels as points; positions live in posRT, fetched in the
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
        uPointScale: { value: 2.8 },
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

    /* Shared uniform objects — one update per frame feeds both display
     * materials; the mode toggle only swaps which one is on the quad. */
    const sharedUniforms = {
      u_time: { value: 0 },
      u_mouse: { value: new THREE.Vector2(-10, -10) },
      u_resolution: { value: new THREE.Vector2(w, h) },
      u_fluid: { value: fluidA.texture as THREE.Texture },
      u_flowTex: { value: flowRT.texture as THREE.Texture },
      u_trailTex: { value: trailA.texture as THREE.Texture },
    };

    const smokeMat = new THREE.ShaderMaterial({
      vertexShader: displayVertexShader,
      fragmentShader: displayFragmentShader,
      uniforms: sharedUniforms,
    });

    const currentMat = new THREE.ShaderMaterial({
      vertexShader: displayVertexShader,
      fragmentShader: currentFragmentShader,
      uniforms: sharedUniforms,
    });

    const fluidScene = new THREE.Scene();
    const fluidQuad = new THREE.Mesh(quadGeo, fluidMat);
    fluidScene.add(fluidQuad);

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
    const displayQuad = new THREE.Mesh(quadGeo, smokeMat);
    displayScene.add(displayQuad);

    const startTime = performance.now();
    let firstFrame = true;

    const pickMaterial = () => {
      displayQuad.material = bgModeRef.current === 'current' ? currentMat : smokeMat;
    };

    /* Reduced-motion path: freeze the ambient drift at one static frame,
       no fluid sim, no pointer brush, no animation loop. */
    const renderStaticFrame = () => {
      flowMat.uniforms.u_time.value = 8;
      renderer.setRenderTarget(flowRT);
      renderer.render(flowScene, camera);

      sharedUniforms.u_time.value = 8;
      pickMaterial();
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

      const elapsed = (performance.now() - startTime) / 1000;

      // 1. Pointer-fluid pass: read A -> write B
      fluidMat.uniforms.uFluidTex.value = fluidA.texture;
      const mx = mouseRef.current;
      fluidMat.uniforms.iMouse.value.set(
        mx.x * simW / w,
        (1 - mx.y / h) * simH,
        mx.px * simW / w,
        (1 - mx.py / h) * simH
      );
      renderer.setRenderTarget(fluidB);
      renderer.render(fluidScene, camera);
      const tf = fluidA;
      fluidA = fluidB;
      fluidB = tf;

      /* the ocean-current pipeline (flow field, parcels, trails) only
       * runs while that mode is on screen */
      const isCurrent = bgModeRef.current === 'current';
      if (isCurrent) {
        // 2. Flow pass: curl ψ + speed -> flowRT
        flowMat.uniforms.u_time.value = elapsed;
        renderer.setRenderTarget(flowRT);
        renderer.render(flowScene, camera);

        // 3. Parcels advect: posA -> posB
        particleMat.uniforms.uPosTex.value = posA.texture;
        particleMat.uniforms.uFirst.value = firstFrame ? 1 : 0;
        renderer.setRenderTarget(posB);
        renderer.render(particleScene, camera);
        const tp = posA;
        posA = posB;
        posB = tp;
        firstFrame = false;

        // 4. Trails: fade previous (trailA -> trailB), deposit parcels on top
        trailFadeMat.uniforms.uTrailTex.value = trailA.texture;
        pointsMat.uniforms.uPosTex.value = posA.texture;
        renderer.setRenderTarget(trailB);
        renderer.render(trailFadeScene, camera);
        renderer.render(pointsScene, camera);
        const tt = trailA;
        trailA = trailB;
        trailB = tt;
      }

      // 5. Display pass
      sharedUniforms.u_time.value = elapsed;
      sharedUniforms.u_fluid.value = fluidA.texture;
      sharedUniforms.u_trailTex.value = trailA.texture;
      pickMaterial();
      renderer.setRenderTarget(null);
      renderer.clear(true, true, false);
      renderer.render(displayScene, camera);
    };

    animate();
    /* allow the reduced-motion toggle to restart the loop */
    restartRef.current = () => {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = requestAnimationFrame(animate);
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current.px = mouseRef.current.x;
      mouseRef.current.py = mouseRef.current.y;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;

      if (mouseTimerRef.current) clearTimeout(mouseTimerRef.current);
      mouseTimerRef.current = setTimeout(() => {
        mouseRef.current.x = 0;
        mouseRef.current.y = 0;
        mouseRef.current.px = 0;
        mouseRef.current.py = 0;
      }, 100);
    };

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      renderer.setSize(nw, nh);
      sharedUniforms.u_resolution.value.set(nw, nh);

      const nsw = Math.floor(nw * 0.5);
      const nsh = Math.floor(nh * 0.5);
      fluidA.setSize(nsw, nsh);
      fluidB.setSize(nsw, nsh);
      flowRT.setSize(nsw, nsh);
      trailA.setSize(nsw, nsh);
      trailB.setSize(nsw, nsh);
      clearTarget(trailA);
      clearTarget(trailB);
      fluidMat.uniforms.uResolution.value.set(nsw, nsh);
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
      if (mouseTimerRef.current) clearTimeout(mouseTimerRef.current);
      fluidA.dispose();
      fluidB.dispose();
      flowRT.dispose();
      posA.dispose();
      posB.dispose();
      trailA.dispose();
      trailB.dispose();
      fluidMat.dispose();
      flowMat.dispose();
      particleMat.dispose();
      trailFadeMat.dispose();
      pointsMat.dispose();
      pointsGeo.dispose();
      smokeMat.dispose();
      currentMat.dispose();
      quadGeo.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 0,
        }}
      />
      <BackgroundModeToggle />
    </>
  );
}
