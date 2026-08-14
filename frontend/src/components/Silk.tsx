import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Color, type Mesh, type PlaneGeometry, type ShaderMaterial } from 'three';

type SilkProps = {
  speed?: number;
  scale?: number;
  color?: string;
  noiseIntensity?: number;
  rotation?: number;
  paused?: boolean;
};

type SilkPlaneProps = {
  uniforms: SilkUniforms;
  targetUniforms: SilkUniformTargets;
  paused: boolean;
};

type SilkUniforms = {
  uTime: { value: number };
  uColor: { value: Color };
  uSpeed: { value: number };
  uScale: { value: number };
  uRotation: { value: number };
  uNoiseIntensity: { value: number };
};

type SilkUniformTargets = {
  speed: { current: number };
  scale: { current: number };
  color: { current: Color };
  rotation: { current: number };
  noiseIntensity: { current: number };
};

const SILK_UNIFORM_SMOOTHING = 5;
const SILK_TIME_FACTOR = 0.45;

function hexToNormalizedRGB(hex: string): [number, number, number] {
  const safeHex = /^#?[0-9a-f]{6}$/i.test(hex) ? hex.replace('#', '') : 'CBCBC7';
  return [
    Number.parseInt(safeHex.slice(0, 2), 16) / 255,
    Number.parseInt(safeHex.slice(2, 4), 16) / 255,
    Number.parseInt(safeHex.slice(4, 6), 16) / 255,
  ];
}

const vertexShader = `
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vPosition = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const silkFragmentShader = `
varying vec2 vUv;
varying vec3 vPosition;

uniform float uTime;
uniform vec3  uColor;
uniform float uSpeed;
uniform float uScale;
uniform float uRotation;
uniform float uNoiseIntensity;

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2  r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2  rot = mat2(c, -s, s, c);
  return rot * uv;
}

void main() {
  float rnd        = noise(gl_FragCoord.xy);
  vec2  uv         = rotateUvs(vUv * uScale, uRotation);
  vec2  tex        = uv * uScale;
  float tOffset    = uSpeed * uTime;

  tex.y += 0.03 * sin(8.0 * tex.x - tOffset);

  float pattern = 0.6 +
                  0.4 * sin(5.0 * (tex.x + tex.y +
                                   cos(3.0 * tex.x + 5.0 * tex.y) +
                                   0.02 * tOffset) +
                           sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));

  vec4 col = vec4(uColor, 1.0) * vec4(pattern) - rnd / 15.0 * uNoiseIntensity;
  col.a = 1.0;
  gl_FragColor = col;
}
`;

const SilkPlane = forwardRef<Mesh<PlaneGeometry, ShaderMaterial>, SilkPlaneProps>(function SilkPlane(
  { uniforms, targetUniforms, paused },
  ref,
) {
  const { viewport } = useThree();

  useLayoutEffect(() => {
    if (!ref || typeof ref === 'function' || !ref.current) return;
    ref.current.scale.set(viewport.width, viewport.height, 1);
  }, [ref, viewport]);

  useFrame((_, delta) => {
    if (!ref || typeof ref === 'function' || !ref.current) return;
    const materialUniforms = ref.current.material.uniforms as SilkUniforms;
    const smoothing = 1 - Math.exp(-SILK_UNIFORM_SMOOTHING * delta);
    materialUniforms.uSpeed.value += (targetUniforms.speed.current - materialUniforms.uSpeed.value) * smoothing;
    materialUniforms.uScale.value += (targetUniforms.scale.current - materialUniforms.uScale.value) * smoothing;
    materialUniforms.uNoiseIntensity.value +=
      (targetUniforms.noiseIntensity.current - materialUniforms.uNoiseIntensity.value) * smoothing;
    materialUniforms.uRotation.value += (targetUniforms.rotation.current - materialUniforms.uRotation.value) * smoothing;
    materialUniforms.uColor.value.lerp(targetUniforms.color.current, smoothing);
    if (paused) return;
    materialUniforms.uTime.value += SILK_TIME_FACTOR * delta;
  });

  return (
    <mesh ref={ref}>
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={silkFragmentShader} />
    </mesh>
  );
});

SilkPlane.displayName = 'SilkPlane';

export default function Silk({
  speed = 1.5,
  scale = 1.2,
  color = '#C9C9C5',
  noiseIntensity = 0.3,
  rotation = 0.2,
  paused = false,
}: SilkProps) {
  const meshRef = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const [uniforms] = useState<SilkUniforms>(() => ({
    uSpeed: { value: speed },
    uScale: { value: scale },
    uNoiseIntensity: { value: noiseIntensity },
    uColor: { value: new Color(...hexToNormalizedRGB(color)) },
    uRotation: { value: rotation },
    uTime: { value: 0 },
  }));
  const targetSpeed = useRef(speed);
  const targetScale = useRef(scale);
  const targetColor = useRef(new Color(...hexToNormalizedRGB(color)));
  const targetNoiseIntensity = useRef(noiseIntensity);
  const targetRotation = useRef(rotation);
  const targetUniforms = useMemo<SilkUniformTargets>(
    () => ({
      speed: targetSpeed,
      scale: targetScale,
      color: targetColor,
      noiseIntensity: targetNoiseIntensity,
      rotation: targetRotation,
    }),
    [],
  );

  useEffect(() => {
    targetSpeed.current = speed;
    targetScale.current = scale;
    targetNoiseIntensity.current = noiseIntensity;
    targetRotation.current = rotation;
    targetColor.current = new Color(...hexToNormalizedRGB(color));
  }, [color, noiseIntensity, rotation, scale, speed]);

  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.5]}
      frameloop={paused ? 'demand' : 'always'}
      gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
    >
      <SilkPlane ref={meshRef} uniforms={uniforms} targetUniforms={targetUniforms} paused={paused} />
    </Canvas>
  );
}
