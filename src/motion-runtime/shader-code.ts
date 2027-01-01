export const MOTION_SHADER_CODE = `
<script>
(function(){
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WGSL_CODE = \`
struct Uniforms {
  meta: vec4<f32>,   // x: time, y: width, z: height, w: intensity
  ctrl: vec4<f32>,   // x: mouseX, y: mouseY, z: effectId, w: isLight
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VSOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> VSOut {
  var p = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -3.0),
    vec2<f32>(3.0, 1.0),
    vec2<f32>(-1.0, 1.0)
  );
  var out: VSOut;
  let xy = p[idx];
  out.pos = vec4<f32>(xy, 0.0, 1.0);
  out.uv = vec2<f32>(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);
  return out;
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
  let t = u.meta.x;
  let res = max(u.meta.yz, vec2<f32>(1.0, 1.0));
  let intensity = u.meta.w;
  let mouse = u.ctrl.xy;
  let effect = u.ctrl.z;
  let isLight = u.ctrl.w;
  let uv = in.uv;
  let aspect = res.x / res.y;
  let p = vec2<f32>((uv.x - 0.5) * aspect, uv.y - 0.5);
  let m = vec2<f32>((mouse.x - 0.5) * aspect, mouse.y - 0.5);

  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (effect < 0.5) {
    // 0: Wave
    let w1 = sin(uv.x * 8.5 + t * 2.0) * 0.09 + cos(uv.x * 4.5 - t * 1.2) * 0.06;
    let w2 = sin(uv.x * 12.5 - t * 1.6 + 1.4) * 0.05;
    let b1 = exp(-abs(uv.y - (0.58 + w1)) * 8.0);
    let b2 = exp(-abs(uv.y - (0.40 + w2)) * 9.5);
    let band = clamp(b1 + b2 * 0.78, 0.0, 1.0);
    let darkCol = mix(vec3<f32>(0.42, 0.80, 0.99), vec3<f32>(0.90, 0.96, 0.42), uv.x);
    let lightCol = mix(vec3<f32>(0.08, 0.48, 0.78), vec3<f32>(0.46, 0.62, 0.08), uv.x);
    col = mix(darkCol, lightCol, isLight);
    alpha = band * mix(0.62, 0.36, isLight) * intensity;
  } else if (effect < 1.5) {
    // 1: Water caustics
    let q1 = sin(p.x * 11.0 + sin(p.y * 7.5 + t * 1.35) * 1.6 + t);
    let q2 = cos(p.y * 10.5 - cos(p.x * 8.5 - t * 1.15) * 1.5 + t * 0.9);
    let d = length(p - m);
    let mwave = sin(d * 26.0 - t * 5.0) * exp(-d * 3.4);
    let caust = pow(clamp((q1 * q2) * 0.5 + 0.5 + mwave * 0.35, 0.0, 1.0), 2.5);
    let darkCol = mix(vec3<f32>(0.18, 0.66, 0.96), vec3<f32>(0.85, 0.97, 1.0), caust);
    let lightCol = mix(vec3<f32>(0.04, 0.42, 0.68), vec3<f32>(0.22, 0.64, 0.82), caust);
    col = mix(darkCol, lightCol, isLight);
    alpha = caust * mix(0.68, 0.34, isLight) * intensity;
  } else if (effect < 2.5) {
    // 2: Ripple
    let d = length(p - m);
    let ring = sin(d * 30.0 - t * 5.6) * 0.5 + 0.5;
    let mask = exp(-d * 2.4) * smoothstep(0.0, 0.05, d);
    let r2 = pow(ring, 3.2) * mask;
    let darkCol = mix(vec3<f32>(0.82, 0.72, 1.0), vec3<f32>(0.48, 0.85, 1.0), ring);
    let lightCol = mix(vec3<f32>(0.44, 0.28, 0.78), vec3<f32>(0.08, 0.48, 0.76), ring);
    col = mix(darkCol, lightCol, isLight);
    alpha = r2 * mix(0.88, 0.52, isLight) * intensity;
  } else {
    // 3: Aurora
    let a1 = sin(uv.x * 5.0 + t * 0.85) * 0.14 + sin(uv.x * 9.0 - t * 1.4) * 0.06;
    let a2 = cos(uv.x * 4.0 - t * 0.65) * 0.16;
    let l1 = exp(-pow((uv.y - (0.38 + a1)) * 3.8, 2.0));
    let l2 = exp(-pow((uv.y - (0.62 + a2)) * 3.6, 2.0));
    let darkCol = vec3<f32>(0.82, 0.72, 1.0) * l1 + vec3<f32>(0.42, 0.82, 0.99) * l2 + vec3<f32>(0.90, 0.96, 0.42) * l1 * l2 * 0.75;
    let lightCol = vec3<f32>(0.48, 0.30, 0.82) * l1 + vec3<f32>(0.08, 0.52, 0.78) * l2 + vec3<f32>(0.48, 0.66, 0.10) * l1 * l2 * 0.7;
    col = mix(darkCol, lightCol, isLight);
    alpha = clamp(l1 + l2, 0.0, 1.0) * mix(0.50, 0.30, isLight) * intensity;
  }

  return vec4<f32>(col * alpha, alpha);
}
\`;

`
