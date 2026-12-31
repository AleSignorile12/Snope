import * as THREE from 'three'

/** The light on the rider, shared by everything they wear. Set by the stage. */
export const riderUniforms = {
  uLight: { value: new THREE.Vector3() },
  uLightTint: { value: new THREE.Color() },
  uShadeTint: { value: new THREE.Color() },
  uGain: { value: 1 },
  /** How much light from lamps shows: little by day, all of it at night. */
  uDark: { value: 0.4 },
  /** What glass and metal mirror: the colour of the sky's light. */
  uGlint: { value: new THREE.Color('#fffcf5') },
  /** Direction and place of a plane that hides what is below it. All zero hides nothing. */
  uCut: { value: new THREE.Vector3() },
}

const VERT = /* glsl */ `
out vec3 vN;
out vec3 vView;
out vec2 vUv2;
out vec2 vAt;
void main() {
  vUv2 = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = cameraPosition - w.xyz;
  vAt = w.yz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

// Three flat tones per material, plus a thin lit edge. Alpha carries a part id for inner outlines.
const FRAG = /* glsl */ `
precision highp float;
in vec3 vN;
in vec3 vView;
in vec2 vUv2;
in vec2 vAt;
out vec4 outColor;
#ifdef USE_GRAPHIC
uniform sampler2D uGraphic;
#endif
uniform vec3 uLight, uLightTint, uShadeTint, uColor;
uniform float uGain, uId;
uniform vec3 uCut;
void main() {
  if (dot(vAt, uCut.xy) < uCut.z) discard;
  vec3 n = normalize(vN);
  float l = dot(n, uLight) * 0.6 + n.y * 0.25 + 0.38;
  float rim = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 2.5) * smoothstep(0.0, 0.5, dot(n, uLight));
  l += rim * 0.7;
  vec3 paint = uColor;
  #ifdef USE_GRAPHIC
    paint = texture(uGraphic, vUv2).rgb;
  #endif
  vec3 c = paint;
  if (l < 0.32) c = mix(paint * 0.62, uShadeTint, 0.32);
  else if (l > 0.9) c = mix(min(paint * 1.12, 1.0), uLightTint, 0.36);
  outColor = vec4(c * uGain, uId / 255.0);
}`

let nextId = 10
export const paint = (color: string, graphic?: THREE.Texture) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...riderUniforms, uColor: { value: new THREE.Color(color) }, uId: { value: (nextId += 10) }, uGraphic: { value: graphic ?? null } },
    defines: graphic ? { USE_GRAPHIC: 1 } : {},
    vertexShader: VERT,
    fragmentShader: FRAG,
    blending: THREE.NoBlending,
  })
