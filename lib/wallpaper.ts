// The wallpaper behind the window at the top: the same picture as public/pics/wall-*.webp, drawn live.
// Every sheet is one step (turned 9.5 degrees, 14% smaller) inside the one before, so moving them all outward by whole steps ends on
// the same picture. When Octet changes an address, the paper unfolds from it.

const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }";
const FRAGMENT = `precision highp float;
uniform vec2 size; uniform float turn, wave; uniform vec3 c0, c1, c2; uniform vec4 shade;
void main() {
  float k = max(size.x / 1600., size.y / 1000.);                                  // like background-size: cover
  vec2 at = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - size * .5) / k + vec2(800., 500.);
  vec3 col = mix(c0, c1, .1);
  for (int i = 0; i < 16; i++) {                                                  // from the outermost sheet in
    float n = float(i) - turn, t = clamp(n / 14., 0., 1.), s = 2100. * pow(.86, n), a = radians(14. + n * 9.5), r = s * .27;
    float there = clamp(n + 1., 0., 1.) * clamp(15. - n, 0., 1.);                 // one leaves at the edge, one is born under the window
    vec2 d = at - vec2(1180. - n * 16., 250. + n * 20.), q = vec2(cos(a) * d.x + sin(a) * d.y, cos(a) * d.y - sin(a) * d.x);
    vec2 e = abs(q) - s * .5 + r, f = abs(q - vec2(-10., 18.)) - s * .5 + r;
    float edge = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r, dark = length(max(f, 0.)) + min(max(f.x, f.y), 0.) - r;
    col = mix(col, shade.rgb, shade.a * there / (1. + exp(clamp(1.7 * dark / 26., -20., 20.))));
    float g = clamp((q.x + q.y) / (2. * s) + .5, 0., 1.);
    vec3 hi = mix(c1, c2, pow(t, .8)), mid = mix(c0, c1, .35 + t * .6), lo = mix(c0, c1, t * .75);
    vec3 face = g < .28 ? mix(hi, mid, g / .28) : mix(mid, lo, (g - .28) / .72);
    face = mix(face, c2, .42 * exp(-(n - wave) * (n - wave) / 3.));                // the light that runs out with it
    col = mix(col, face, there * clamp(.5 - edge * k, 0., 1.));
  }
  gl_FragColor = vec4(col + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);   // no banding
}`;
// Three blues from dark to light, and the shadow with its strength.
const INK = {
  dark: [[10, 24, 58], [28, 78, 176], [120, 176, 255], [2, 8, 24, 0.55]],
  light: [[150, 186, 240], [196, 218, 250], [244, 249, 255], [60, 109, 184, 0.22]],
};
export type Theme = keyof typeof INK;

/** Puts the live wallpaper in a box. Null without WebGL: the box keeps its picture. */
export function wallpaper(box: HTMLElement, theme: () => Theme) {
  const c = document.createElement("canvas"), gl = c.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(["size", "turn", "wave", "c0", "c1", "c2", "shade"].map(n => [n, gl.getUniformLocation(program, n)]));

  let turn = 0, goal = 0, speed = 0, wave = -9, then = 0, moving = false;
  const draw = () => {
    const dpr = Math.min(devicePixelRatio, 2), w = Math.round(box.clientWidth * dpr), h = Math.round(box.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    const [c0, c1, c2, [r, g, b, a]] = INK[theme()];
    for (const [n, v] of Object.entries({ c0, c1, c2 })) gl.uniform3f(at[n], v[0] / 255, v[1] / 255, v[2] / 255);
    gl.uniform4f(at.shade, r / 255, g / 255, b / 255, a);
    gl.uniform2f(at.size, w, h);
    gl.uniform1f(at.turn, turn - Math.floor(turn));
    gl.uniform1f(at.wave, wave);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // A spring with no bounce: another change on the way just moves where it lands.
  const tick = (now: number) => {
    const dt = Math.min((now - then) / 1000, 0.032), w = 5.2;
    then = now;
    speed += (w * w * (goal - turn) - 2 * w * speed) * dt;
    turn += speed * dt;
    wave = Math.max(-9, wave - 19 * dt);
    if (Math.abs(goal - turn) < 0.002 && Math.abs(speed) < 0.01 && wave === -9) { turn = goal = speed = 0; moving = false; }
    draw();
    if (moving) requestAnimationFrame(tick);
  };

  c.setAttribute("aria-hidden", "true");
  c.addEventListener("webglcontextlost", () => { moving = false; c.remove(); });
  box.prepend(c);
  new ResizeObserver(draw).observe(box);
  draw();
  return {
    draw,
    unfold() {
      goal += 3;
      wave = 13;
      if (!moving) { moving = true; then = performance.now(); requestAnimationFrame(tick); }
    },
  };
}
