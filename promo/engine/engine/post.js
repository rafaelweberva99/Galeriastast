// Post-proceso: render -> bloom suave -> salida (tone mapping + sRGB) -> grade (saturación, calidez, contraste, viñeta, grano leve).
// Reescrito el 23-dic-2026 (el original no estaba en el respaldo).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSat: { value: 1 }, uWarm: { value: 0 }, uTeal: { value: 0 }, uCon: { value: 1 }, uVig: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uSat, uWarm, uTeal, uCon, uVig; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l), col, uSat);
      col += vec3(uWarm, uWarm * 0.35, -uWarm); col = mix(col, col * vec3(0.92, 1.02, 1.06), uTeal * (1.0 - l));
      col = (col - 0.5) * uCon + 0.5;
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y; float v = smoothstep(0.95, 0.25, length(q)); col *= mix(1.0, v, uVig * 0.35);
      col += (h(vUv * uRes + fract(uTime) * 91.7) - 0.5) * 0.012;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a); }`,
};

export function makePost({ renderer, scene, camera, W, H }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.4, 0.95); composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader); grade.uniforms.uRes.value.set(W, H); composer.addPass(grade);
  return { composer, bloomPass, grade, render: () => composer.render() };
}
