// Porte para Angular do GradientASCII do React Bits (reactbits.dev), só com o que o login usa.
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, viewChild } from "@angular/core";

/** Roxos do app, da borda da sombra ao ponto mais distante da luz. */
const COLORS = ["#7d32ad", "#d9a7f0", "#af52de", "#9a3fd0"];
const CHARACTERS = " =+xX0S8#@";
const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const CELL_SIZE = 18;
const SCRAMBLE_RADIUS = 0.1;
const GLOW = 0.2;

const MAX_CLICKS = 4;
const MAX_TRAIL = 24;
const CLICK_LIFE = 1.2;
const TRAIL_LIFE = 0.7;
const TRAIL_STEP = 0.015;
const INTRO_SECONDS = 2.4;
const ATLAS_CELL_W = 60;
const ATLAS_CELL_H = 100;

const VERTEX = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const COMMON = `
float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`;

const FIELD = `#version 300 es
precision highp float;
precision highp int;
uniform float uAspect;
uniform float uTime;
uniform vec3 uRamp[4];
uniform vec4 uTrail[24];
uniform float uRadius;
uniform vec4 uClicks[4];
uniform float uIntro;
uniform float uFrame;
in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAux;
${COMMON}
vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(i), f);
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 0.5 + 0.5 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 labToRgb(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );
}

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 horizon(vec2 p, float time, out float order) {
  float span = 0.5 * max(uAspect, 1.0);
  float x = p.x / span;
  float arch = -0.17 - 0.2 * x * x + 0.02 * sin(time * 0.6);
  float soft = 0.135;
  float edge = p.y - arch;
  float rim = 0.38 * smoothstep(-soft, 0.42, edge);
  vec2 sun = vec2(0.08 * sin(time * 0.31) * span, 0.58);
  float spread = length((p - sun) / vec2(0.95 * span, 0.75));
  float sky = mix(0.55, 1.0, smoothstep(0.2, 0.95, spread));
  order = clamp(edge * 1.3, 0.0, 1.0);
  return vec3(rim, sky, smoothstep(0.18, 0.62, edge));
}

vec4 tone(float t) {
  float x = smoothstep(0.3, 1.0, t) * 3.0;
  int index = int(floor(x));
  return vec4(mix(uRamp[index], uRamp[min(index + 1, 3)], fract(x)), smoothstep(0.0, 0.38, t));
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float time = uTime;
  vec2 q = p;
  vec2 warp = vec2(
    noise(q * 1.6 + vec2(0.0, time * 0.3)),
    noise(q * 1.6 + vec2(4.3, -time * 0.24))
  ) - 0.5;
  q += warp * 0.09;
  float order = 0.0;
  vec3 shape = horizon(q, time, order);

  float reveal = clamp((uIntro * 1.45 - order) / 0.45, 0.0, 1.0);
  reveal = reveal * reveal * (3.0 - 2.0 * reveal);

  float scramble = 0.0;
  for (int i = 0; i < 24; i++) {
    vec4 point = uTrail[i];
    if (point.z <= 0.0) continue;
    vec2 d = p - point.xy;
    scramble = max(scramble, point.z * exp(-dot(d, d) / (uRadius * uRadius)));
  }
  for (int i = 0; i < 4; i++) {
    vec4 c = uClicks[i];
    if (c.w <= 0.0) continue;
    float d = length(p - c.xy);
    scramble = max(scramble, exp(-pow((d - c.z * 0.75) / 0.06, 2.0)) * c.w);
  }
  vec2 t = clamp(shape.xy * mix(0.7, 1.0, reveal), 0.0, 1.0);
  vec4 mixed = mix(tone(t.x), tone(t.y), shape.z);
  vec3 color = encode(labToRgb(mixed.rgb));
  float alpha = mixed.a * reveal;
  float dither = (hash12(gl_FragCoord.xy + uFrame * 13.7) - 0.5) / 255.0;
  outColor = clamp(vec4(color * alpha + dither, alpha + dither), 0.0, 1.0);
  outAux = vec4(reveal, scramble, 0.0, 1.0);
}`;

const GLYPHS = `
uniform sampler2D uField;
uniform sampler2D uAux;
uniform sampler2D uAtlas;
uniform vec2 uResolution;
uniform vec2 uCell;
uniform vec2 uOffset;
uniform float uCount;
uniform float uFlicker;
uniform float uGlyphTime;
${COMMON}
float sampleGlyph(float index, vec2 local, vec2 coord) {
  vec2 grid = vec2(uCount, 1.0);
  vec2 atlasUv = vec2((index + local.x) / uCount, 1.0 - local.y);
  vec2 continuous = coord / grid;
  return textureGrad(uAtlas, atlasUv, dFdx(continuous), dFdy(continuous)).a;
}

vec4 glyphAt(vec2 px) {
  vec2 coord = (px - uOffset) / uCell;
  vec2 cell = floor(coord);
  vec2 local = coord - cell;
  vec2 uv = clamp(((cell + 0.5) * uCell + uOffset) / uResolution, vec2(0.0), vec2(1.0));
  vec4 field = texture(uField, uv);
  vec4 aux = texture(uAux, uv);
  float value = dot(field.rgb, vec3(0.2126, 0.7152, 0.0722));
  float pick = hash12(cell);
  float level = hash12(cell * 1.73 + 4.1);
  float tick = floor(uGlyphTime * 9.0 + level * 9.0);
  float wobble = (hash12(cell * 2.31 + tick * 17.7) - 0.5) * uFlicker * 0.4 + (level - 0.5) * 0.1;
  float tone = clamp(pow(value, 0.75) + wobble, 0.0, 1.0);
  float index = floor(tone * (uCount - 1.0) + 0.5);
  float decode = max(aux.g, 1.0 - aux.r);
  if (decode > 0.02) {
    float frame = floor(uGlyphTime * 20.0);
    if (hash12(cell * 3.7 + frame * 5.3) < decode * 1.25) index = 1.0 + floor(hash12(cell + frame * 1.37) * (uCount - 1.0));
  }
  float present = step(pick, 0.8 * mix(1.0, 0.3 + tone * 1.1, 0.55));
  float cutoff = smoothstep(0.03, 0.1, value);
  float coverage = sampleGlyph(index, local, coord);
  float alpha = 0.85 * present * cutoff * coverage * mix(1.0, 0.35 + 0.65 * level, 0.55);
  vec3 light = field.rgb * 0.55;
  return vec4(light * alpha, 0.6 * field.a * alpha);
}
`;

const HALO = `#version 300 es
precision highp float;
uniform float uDownscale;
in vec2 vUv;
out vec4 outColor;
${GLYPHS}
void main() {
  outColor = glyphAt(gl_FragCoord.xy * uDownscale);
}`;

const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 sum = texture(uSource, vUv) * 0.2270270270;
  sum += texture(uSource, vUv + uStep * 1.3846153846) * 0.3162162162;
  sum += texture(uSource, vUv - uStep * 1.3846153846) * 0.3162162162;
  sum += texture(uSource, vUv + uStep * 3.2307692308) * 0.0702702703;
  sum += texture(uSource, vUv - uStep * 3.2307692308) * 0.0702702703;
  outColor = sum;
}`;

const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uHalo;
uniform float uGlow;
uniform float uFrame;
in vec2 vUv;
out vec4 outColor;
${GLYPHS}
void main() {
  vec4 color = texture(uField, vUv) * 0.9 + glyphAt(gl_FragCoord.xy) + texture(uHalo, vUv) * uGlow;
  float grain = (hash12(gl_FragCoord.xy + uFrame * vec2(17.0, 59.0)) + hash12(gl_FragCoord.xy * 1.31 + uFrame * 7.0) - 1.0) * 0.08;
  float body = clamp(color.a, 0.0, 1.0);
  color.rgb += grain * (0.25 + body) * 0.5 * vec3(0.62, 0.25, 0.82);
  color.a = clamp(color.a, 0.0, 1.0);
  color.rgb = clamp(color.rgb, 0.0, color.a);
  outColor = color;
}`;

/** Hex sRGB para OKLab, o espaço em que o shader mistura as cores. */
function toLab(hex: string): number[] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}

type Point = { x: number; y: number; age: number };
type Target = { textures: (WebGLTexture | null)[]; framebuffer: WebGLFramebuffer | null; width: number; height: number };

@Component({
  selector: "isumi-gradient-ascii",
  standalone: true,
  host: { class: "block overflow-hidden" },
  template: `<canvas #canvas class="block size-full" aria-hidden="true"></canvas>`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GradientAsciiComponent implements AfterViewInit {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);

  ngAfterViewInit(): void {
    // Fora da zona: o laço de animação não deve disparar detecção de mudanças.
    this.zone.runOutsideAngular(() => this.start());
  }

  private start(): void {
    const canvas = this.canvas().nativeElement;
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false });
    if (!gl) return; // sem WebGL2 fica só o fundo liso

    const link = (fragmentSource: string) => {
      const program = gl.createProgram()!;
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
      const locations = new Map<string, WebGLUniformLocation | null>();
      const u = (name: string) => {
        if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
        return locations.get(name)!;
      };
      return { program, u };
    };
    const field = link(FIELD);
    const halo = link(HALO);
    const blur = link(BLUR);
    const composite = link(COMPOSITE);
    if (!field || !halo || !blur || !composite) return;

    const createTexture = (minFilter: number) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    };
    const createTarget = (count: number): Target => ({
      textures: Array.from({ length: count }, () => createTexture(gl.LINEAR)),
      framebuffer: gl.createFramebuffer(),
      width: 1,
      height: 1
    });
    const sizeTarget = (target: Target, width: number, height: number) => {
      target.width = Math.max(1, Math.round(width));
      target.height = Math.max(1, Math.round(height));
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      target.textures.forEach((texture, i) => {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, target.width, target.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
      });
    };
    const fieldTarget = createTarget(2);
    const haloA = createTarget(1);
    const haloB = createTarget(1);

    // Atlas com os caracteres em uma linha; só o alfa importa.
    const sheet = document.createElement("canvas");
    sheet.width = ATLAS_CELL_W * CHARACTERS.length;
    sheet.height = ATLAS_CELL_H;
    const context = sheet.getContext("2d")!;
    context.font = `300 ${Math.round(ATLAS_CELL_H * 0.78)}px ${FONT}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#f2f2f7";
    [...CHARACTERS].forEach((char, i) => context.fillText(char, (i + 0.5) * ATLAS_CELL_W, ATLAS_CELL_H / 2 + 3));
    const atlas = createTexture(gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ramp = new Float32Array(COLORS.flatMap(toLab));
    const clickData = new Float32Array(MAX_CLICKS * 4);
    const trailData = new Float32Array(MAX_TRAIL * 4);
    const clicks: Point[] = [];
    const trail: Point[] = [];
    let ratio = 1;
    let time = 0;
    let glyphTime = 0;
    let intro = still ? 1 : 0;
    let frameSeed = 0;
    let grainClock = 0;
    let raf = 0;
    let last = 0;

    const bindTextures = (...textures: (WebGLTexture | null)[]) =>
      textures.forEach((texture, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      });

    const bindGlyphs = ({ u }: NonNullable<ReturnType<typeof link>>) => {
      const cellH = CELL_SIZE * ratio;
      const cellW = cellH * (ATLAS_CELL_W / ATLAS_CELL_H);
      bindTextures(fieldTarget.textures[0], fieldTarget.textures[1], atlas);
      gl.uniform1i(u("uField"), 0);
      gl.uniform1i(u("uAux"), 1);
      gl.uniform1i(u("uAtlas"), 2);
      gl.uniform2f(u("uResolution"), canvas.width, canvas.height);
      gl.uniform2f(u("uCell"), cellW, cellH);
      gl.uniform2f(u("uOffset"), (canvas.width - Math.ceil(canvas.width / cellW) * cellW) / 2, (canvas.height - Math.ceil(canvas.height / cellH) * cellH) / 2);
      gl.uniform1f(u("uCount"), CHARACTERS.length);
      gl.uniform1f(u("uFlicker"), still ? 0 : 0.2);
      gl.uniform1f(u("uGlyphTime"), glyphTime);
    };

    const pass = (target: Target | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
      gl.viewport(0, 0, target?.width ?? canvas.width, target?.height ?? canvas.height);
    };

    const draw = () => {
      pass(fieldTarget);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.useProgram(field.program);
      gl.uniform1f(field.u("uAspect"), canvas.width / canvas.height);
      gl.uniform1f(field.u("uTime"), time);
      gl.uniform3fv(field.u("uRamp"), ramp);
      gl.uniform4fv(field.u("uTrail"), trailData);
      gl.uniform1f(field.u("uRadius"), SCRAMBLE_RADIUS);
      gl.uniform4fv(field.u("uClicks"), clickData);
      gl.uniform1f(field.u("uIntro"), intro);
      gl.uniform1f(field.u("uFrame"), frameSeed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      pass(haloA);
      gl.useProgram(halo.program);
      bindGlyphs(halo);
      gl.uniform1f(halo.u("uDownscale"), canvas.width / haloA.width);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(blur.program);
      gl.uniform1i(blur.u("uSource"), 0);
      for (const [source, target, x, y] of [[haloA, haloB, 1 / haloA.width, 0], [haloB, haloA, 0, 1 / haloA.height]] as const) {
        pass(target);
        bindTextures(source.textures[0]);
        gl.uniform2f(blur.u("uStep"), x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      pass(null);
      gl.useProgram(composite.program);
      bindGlyphs(composite);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
      gl.uniform1i(composite.u("uHalo"), 3);
      gl.uniform1f(composite.u("uGlow"), GLOW);
      gl.uniform1f(composite.u("uFrame"), frameSeed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const updateInput = (dt: number) => {
      for (const point of [...trail, ...clicks]) point.age += dt;
      while (trail.length && trail[trail.length - 1].age > TRAIL_LIFE) trail.pop();
      while (clicks.length && clicks[clicks.length - 1].age > CLICK_LIFE) clicks.pop();
      trailData.fill(0);
      trail.forEach((point, i) => trailData.set([point.x, point.y, (1 - point.age / TRAIL_LIFE) ** 2, 0], i * 4));
      clickData.fill(0);
      clicks.forEach((click, i) => {
        const envelope = Math.min(1, click.age / 0.08) * (1 - click.age / CLICK_LIFE) ** 2;
        clickData.set([click.x, click.y, click.age, envelope], i * 4);
      });
    };

    // O requestAnimationFrame já pausa sozinho quando a aba está oculta.
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 1 / 60;
      last = now;
      time += dt * 0.5;
      glyphTime += dt;
      intro = Math.min(1, intro + dt / INTRO_SECONDS);
      grainClock += dt;
      if (grainClock > 1 / 24) {
        grainClock = 0;
        frameSeed = (frameSeed + 1) % 97;
      }
      updateInput(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      sizeTarget(fieldTarget, canvas.width / 2, canvas.height / 2);
      sizeTarget(haloA, canvas.width / 4, canvas.height / 4);
      sizeTarget(haloB, canvas.width / 4, canvas.height / 4);
      draw();
    };

    const locate = (event: PointerEvent): Point => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(1, rect.width);
      const y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
      return { x: (x - 0.5) * (rect.width / Math.max(1, rect.height)), y: y - 0.5, age: 0 };
    };

    const onPointerMove = (event: PointerEvent) => {
      const point = locate(event);
      const head = trail[0];
      const gap = head ? Math.hypot(point.x - head.x, point.y - head.y) : Infinity;
      if (gap < TRAIL_STEP) return;
      if (head && head.age < 0.1) {
        const steps = Math.min(6, Math.floor(gap / (TRAIL_STEP * 2)));
        for (let i = 1; i <= steps; i++) {
          const k = i / (steps + 1);
          trail.unshift({ x: head.x + (point.x - head.x) * k, y: head.y + (point.y - head.y) * k, age: 0 });
        }
      }
      trail.unshift(point);
      trail.length = Math.min(trail.length, MAX_TRAIL);
    };

    const onPointerDown = (event: PointerEvent) => {
      clicks.unshift(locate(event));
      if (clicks.length > MAX_CLICKS) clicks.pop();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    if (!still) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
      raf = requestAnimationFrame(frame);
    }

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      gl.getExtension("WEBGL_lose_context")?.loseContext(); // libera programas e texturas de uma vez
    });
  }
}
