import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Texture } from 'three'
import { ROOM_FLOOR_Y, ROOM_LENGTH } from '../../data/museum'
import { ReliefText, createMuseumLetterTexture } from './MuseumTypography'

interface LetterExhibitProps {
  roomIndex: number
  routePosition: RefObject<number>
  portraitTexture: Texture
  letterRevealed: boolean
  onRevealLetter: () => void
}

const photoVertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const photoFragmentShader = `
  uniform sampler2D uMap;
  uniform float uDissolve;
  uniform float uVisible;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec4 photo = texture2D(uMap, vUv);
    float noise = hash(floor(vUv * 54.0));
    float keep = 1.0 - smoothstep(noise - 0.035, noise + 0.035, uDissolve);
    float edge = 1.0 - smoothstep(0.0, 0.075, abs(noise - uDissolve));
    vec3 color = mix(photo.rgb, vec3(1.0, 0.74, 0.43), edge * 0.82);
    gl_FragColor = vec4(color, keep * uVisible);
  }
`

const particleVertexShader = `
  attribute float aDelay;
  attribute vec3 aDrift;
  uniform float uProgress;
  uniform float uTime;
  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    float local = clamp((uProgress - aDelay * 0.52) / 0.48, 0.0, 1.0);
    vec3 displaced = position + aDrift * local * 1.8;
    displaced.y += sin(uTime * 1.7 + aDelay * 22.0) * local * 0.12;
    vec4 viewPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_PointSize = clamp(34.0 / max(0.1, -viewPosition.z), 1.0, 9.0);
    gl_Position = projectionMatrix * viewPosition;
    vUv = uv;
    vOpacity = local * (1.0 - smoothstep(0.7, 1.0, local));
  }
`

const particleFragmentShader = `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    float radius = length(gl_PointCoord - vec2(0.5));
    float edge = 1.0 - smoothstep(0.3, 0.5, radius);
    vec4 color = texture2D(uMap, vUv);
    gl_FragColor = vec4(color.rgb, color.a * edge * vOpacity);
  }
`

function createParticleGeometry() {
  const geometry = new THREE.PlaneGeometry(3.4, 4.6, 48, 64)
  const count = geometry.attributes.position.count
  const delays = new Float32Array(count)
  const drift = new Float32Array(count * 3)

  for (let index = 0; index < count; index += 1) {
    const seed = index + 1
    const random = (offset: number) => {
      const value = Math.sin(seed * offset) * 43758.5453
      return value - Math.floor(value)
    }
    delays[index] = random(12.9898)
    drift[index * 3] = (random(78.233) - 0.5) * 2.2
    drift[index * 3 + 1] = 0.35 + random(39.425) * 1.8
    drift[index * 3 + 2] = 0.4 + random(17.157) * 1.4
  }

  geometry.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1))
  geometry.setAttribute('aDrift', new THREE.BufferAttribute(drift, 3))
  return geometry
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function LetterExhibit({
  roomIndex,
  routePosition,
  portraitTexture,
  letterRevealed,
  onRevealLetter,
}: LetterExhibitProps) {
  const approach = useRef(0)
  const dissolveRequested = useRef(false)
  const completionSent = useRef(false)
  const dissolveProgress = useRef(0)
  const envelopeLight = useRef<THREE.PointLight>(null)
  const envelopeBody = useRef<THREE.MeshStandardMaterial>(null)
  const envelopeFlap = useRef<THREE.Group>(null)
  const waxSeal = useRef<THREE.MeshStandardMaterial>(null)
  const letterMaterial = useRef<THREE.MeshBasicMaterial>(null)
  const portraitMaterial = useRef<THREE.MeshBasicMaterial>(null)
  const photoUniforms = useMemo(() => ({
    uMap: { value: portraitTexture },
    uDissolve: { value: 0 },
    uVisible: { value: 0 },
  }), [portraitTexture])
  const particleUniforms = useMemo(() => ({
    uMap: { value: portraitTexture },
    uProgress: { value: 0 },
    uTime: { value: 0 },
  }), [portraitTexture])
  const particleGeometry = useMemo(createParticleGeometry, [])
  const letterTexture = useMemo(createMuseumLetterTexture, [])
  const flapShape = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-0.77, 0)
    shape.lineTo(0.77, 0)
    shape.lineTo(0, -0.53)
    shape.closePath()
    return shape
  }, [])
  const wallX = (roomIndex + 1) * ROOM_LENGTH - 0.19
  const wallCenterY = ROOM_FLOOR_Y + 5.5
  const envelopeX = roomIndex * ROOM_LENGTH + 17.5
  const envelopeY = ROOM_FLOOR_Y + 2.05

  useEffect(() => () => {
    particleGeometry.dispose()
    letterTexture.dispose()
    document.body.style.cursor = 'auto'
  }, [letterTexture, particleGeometry])

  useFrame(({ clock }, delta) => {
    const reveal = Math.max(
      smoothstep(5.08, 5.88, routePosition.current),
      letterRevealed ? 1 : 0,
    )
    approach.current = reveal
    if (letterRevealed) dissolveRequested.current = true
    const dissolveTarget = dissolveRequested.current ? 1 : 0
    dissolveProgress.current = THREE.MathUtils.damp(
      dissolveProgress.current,
      dissolveTarget,
      dissolveRequested.current ? 2.2 : 0,
      delta,
    )
    photoUniforms.uVisible.value = reveal
    photoUniforms.uDissolve.value = dissolveProgress.current
    particleUniforms.uProgress.value = dissolveProgress.current
    particleUniforms.uTime.value = clock.getElapsedTime()
    if (portraitMaterial.current) {
      portraitMaterial.current.opacity = reveal * (1 - smoothstep(0.02, 0.48, dissolveProgress.current))
    }

    if (envelopeLight.current) {
      envelopeLight.current.intensity = 0.6 + reveal * 25
      envelopeLight.current.distance = 6 + reveal * 10
    }
    if (envelopeBody.current) envelopeBody.current.emissiveIntensity = 0.02 + reveal * 1.15
    if (envelopeFlap.current) {
      envelopeFlap.current.rotation.x = THREE.MathUtils.damp(
        envelopeFlap.current.rotation.x,
        -reveal * 0.92,
        2.2,
        delta,
      )
    }
    if (waxSeal.current) waxSeal.current.opacity = 1 - reveal
    if (letterMaterial.current) {
      letterMaterial.current.opacity = THREE.MathUtils.clamp((dissolveProgress.current - 0.12) / 0.62, 0, 1)
    }
    if (dissolveProgress.current > 0.98 && !completionSent.current) {
      completionSent.current = true
      onRevealLetter()
    }
  })

  function beginDissolve() {
    if (approach.current < 0.72 || completionSent.current) return
    dissolveRequested.current = true
  }

  return (
    <>
      <group position={[wallX, wallCenterY, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.035]}>
          <boxGeometry args={[12.5, 9.2, 0.18]} />
          <meshStandardMaterial color="#765f4a" metalness={0.28} roughness={0.54} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <planeGeometry args={[12.1, 8.86]} />
          <meshBasicMaterial
            ref={letterMaterial}
            map={letterTexture}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <ReliefText
          text="A TOI WINA"
          size={0.34}
          depth={0.035}
          color="#e7c98c"
          position={[0, 4.18, 0.13]}
        />
        <mesh position={[0, 0, 0.17]}>
          <planeGeometry args={[3.4, 4.6]} />
          <meshBasicMaterial
            ref={portraitMaterial}
            map={portraitTexture}
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh
          position={[0, 0, 0.18]}
          onClick={(event) => {
            event.stopPropagation()
            beginDissolve()
          }}
          onPointerOver={(event) => {
            event.stopPropagation()
            if (approach.current >= 0.72 && !completionSent.current) {
              document.body.style.cursor = 'pointer'
              beginDissolve()
            }
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto'
          }}
        >
          <planeGeometry args={[3.4, 4.6]} />
          <shaderMaterial
            uniforms={photoUniforms}
            vertexShader={photoVertexShader}
            fragmentShader={photoFragmentShader}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <points position={[0, 0, 0.185]} geometry={particleGeometry}>
          <shaderMaterial
            uniforms={particleUniforms}
            vertexShader={particleVertexShader}
            fragmentShader={particleFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>

      <group position={[envelopeX, envelopeY, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, -0.78, 0]}>
          <boxGeometry args={[1.65, 1.48, 1.18]} />
          <meshStandardMaterial color="#554b41" roughness={0.76} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <boxGeometry args={[1.78, 0.16, 1.3]} />
          <meshStandardMaterial color="#927b5e" metalness={0.32} roughness={0.42} />
        </mesh>
        <group position={[0, 0, 0.08]}>
          <mesh>
            <boxGeometry args={[1.55, 0.92, 0.12]} />
            <meshStandardMaterial
              ref={envelopeBody}
              color="#f0e3c9"
              emissive="#d4ae73"
              emissiveIntensity={0.02}
              roughness={0.68}
            />
          </mesh>
          <group ref={envelopeFlap} position={[0, 0.46, 0.07]}>
            <mesh position={[0, -0.26, 0]}>
              <shapeGeometry args={[flapShape]} />
              <meshStandardMaterial
                color="#c9ae87"
                emissive="#c9ae87"
                emissiveIntensity={0.06}
                roughness={0.56}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
          <mesh position={[0, -0.12, 0.16]}>
            <sphereGeometry args={[0.105, 18, 18]} />
            <meshStandardMaterial
              ref={waxSeal}
              color="#9b5b4b"
              emissive="#a94e37"
              emissiveIntensity={0.18}
              transparent
              opacity={1}
            />
          </mesh>
        </group>
        <pointLight
          ref={envelopeLight}
          position={[-0.22, 0.06, 0.5]}
          color="#ffd89a"
          intensity={0.6}
          distance={6}
          decay={2}
        />
      </group>
      <ReliefText
        text="POUR WINA"
        size={0.11}
        depth={0.014}
        color="#dfc49a"
        position={[envelopeX - 0.6, ROOM_FLOOR_Y + 0.68, 0.65]}
        rotation={[0, -Math.PI / 2, 0]}
      />
    </>
  )
}
