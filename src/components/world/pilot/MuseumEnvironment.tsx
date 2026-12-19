import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

function createArchitecturalEnvScene() {
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color('#cfc7bc')

  const boxGeo = new THREE.BoxGeometry(1, 1, 1)

  // Exterior daylight zenith panel
  const skyPanel = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4e0').multiplyScalar(2.4) }),
  )
  skyPanel.position.set(0, 14, 0)
  skyPanel.scale.set(22, 0.4, 14)
  envScene.add(skyPanel)

  // Secondary warm skylight louver reflection strips
  for (let i = -3; i <= 3; i += 1) {
    const strip = new THREE.Mesh(
      boxGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#f7e6cb').multiplyScalar(1.6) }),
    )
    strip.position.set(i * 3.5, 11, 0)
    strip.scale.set(1.2, 0.3, 12)
    envScene.add(strip)
  }

  // Subtle violet dichroic clerestory reflection strip (Wina's signature)
  const violetStrip = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#8e64cf').multiplyScalar(1.15) }),
  )
  violetStrip.position.set(0, 8.5, -11)
  violetStrip.scale.set(18, 0.8, 0.4)
  envScene.add(violetStrip)

  // South daylight window bounce
  const southWindow = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#e8eef2').multiplyScalar(1.8) }),
  )
  southWindow.position.set(2, 6.5, 11.5)
  southWindow.scale.set(14, 4, 0.4)
  envScene.add(southWindow)

  // Limestone wall enclosure & warm stone floor bounce
  const wallMat = new THREE.MeshBasicMaterial({ color: '#aba091', side: THREE.BackSide })
  const roomShell = new THREE.Mesh(boxGeo, wallMat)
  roomShell.scale.set(30, 26, 28)
  envScene.add(roomShell)

  const floorBounce = new THREE.Mesh(
    boxGeo,
    new THREE.MeshBasicMaterial({ color: '#6b6258' }),
  )
  floorBounce.position.set(0, -12.5, 0)
  floorBounce.scale.set(28, 0.5, 26)
  envScene.add(floorBounce)

  return envScene
}

interface ZonePointSpec {
  pos: [number, number, number]
  color: string
  intensity: number
  distance: number
}

interface WingShadowPreset {
  pos: [number, number, number]
  target: [number, number, number]
  color: string
  intensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  points: [ZonePointSpec, ZonePointSpec, ZonePointSpec, ZonePointSpec]
}

const WING_PRESETS: WingShadowPreset[] = [
  // 0: Parvis & Vestibule
  {
    pos: [3.2, 16.5, 9.5],
    target: [7.5, 0.4, -0.8],
    color: '#fff2dc',
    intensity: 2.65,
    hemiSky: '#f4ede2',
    hemiGround: '#52493f',
    hemiIntensity: 0.62,
    points: [
      { pos: [7.2, 9.8, -1.2], color: '#fff4e2', intensity: 24, distance: 26 },
      { pos: [14.28, 2.55, -3.2], color: '#ffe6c2', intensity: 7, distance: 10 },
      { pos: [7.4, 6.0, -10.0], color: '#b48de8', intensity: 6, distance: 12 },
      { pos: [16.2, 6.65, -10.5], color: '#ffe6c2', intensity: 8, distance: 12 },
    ],
  },
  // 1: Couloir A, Grande Galerie, Annexe & Sphère 360°
  {
    pos: [34.5, 19.2, 5.2],
    target: [27.5, 4.8, 0.4],
    color: '#fff5e4',
    intensity: 2.55,
    hemiSky: '#f6efe4',
    hemiGround: '#5c5246',
    hemiIntensity: 0.66,
    points: [
      { pos: [23.2, 9.6, 0.8], color: '#fff0d8', intensity: 18, distance: 18 },
      { pos: [32.8, 9.6, 0.8], color: '#fff0d8', intensity: 18, distance: 18 },
      { pos: [42.0, 8.4, 1.1], color: '#ffe6c7', intensity: 13, distance: 14 },
      { pos: [42.0, 12.8, 26.5], color: '#ffefd6', intensity: 34, distance: 30 },
    ],
  },
  // 2: Descente & Jardin du Reposoir 21:00 (lush evening twilight)
  {
    pos: [14.0, 12.0, 17.5],
    target: [7.4, -3.5, 25.8],
    color: '#f0dfc8',
    intensity: 2.15,
    hemiSky: '#7d8cc2',
    hemiGround: '#595042',
    hemiIntensity: 0.72,
    points: [
      { pos: [27.0, 4.5, 29.0], color: '#c4a6ed', intensity: 9, distance: 15 },
      { pos: [10.3, -3.1, 23.7], color: '#ffe2b5', intensity: 12, distance: 13 },
      { pos: [5.45, -2.1, 27.05], color: '#ffe0ad', intensity: 16, distance: 16 },
      { pos: [-6.5, 8.8, 24.75], color: '#ffefd6', intensity: 18, distance: 24 },
    ],
  },
  // 3: Cloître des 10 Alcôves
  {
    pos: [-6.0, 17.5, 8.8],
    target: [-10.0, 4.8, 15.2],
    color: '#fff1da',
    intensity: 2.45,
    hemiSky: '#f3ece0',
    hemiGround: '#52493f',
    hemiIntensity: 0.62,
    points: [
      { pos: [-10.0, 9.1, 15.2], color: '#fff0db', intensity: 20, distance: 20 },
      { pos: [-10.0, 8.5, 19.2], color: '#ffe6c2', intensity: 8, distance: 14 },
      { pos: [-13.4, 9.2, 10.2], color: '#fff0db', intensity: 8, distance: 14 },
      { pos: [-6.5, 8.8, 24.75], color: '#ffefd6', intensity: 6, distance: 16 },
    ],
  },
  // 4: Passerelle Suspendue & Chambre d'Intimité
  {
    pos: [-11.5, 19.2, 5.5],
    target: [-15.0, 5.2, -2.5],
    color: '#f8e9d4',
    intensity: 2.35,
    hemiSky: '#efe6da',
    hemiGround: '#4a4038',
    hemiIntensity: 0.6,
    points: [
      { pos: [-15.2, 11.5, 4.0], color: '#f6e7d4', intensity: 22, distance: 26 },
      { pos: [-10.25, 7.2, 4.0], color: '#ffe6c2', intensity: 8, distance: 14 },
      { pos: [-16.2, 9.2, -6.8], color: '#ffead0', intensity: 16, distance: 16 },
      { pos: [-15.6, 7.8, -10.9], color: '#b48de8', intensity: 6, distance: 10 },
    ],
  },
  // 5: Rotonde Zénithale
  {
    pos: [-28.5, 22.5, -4.5],
    target: [-32.0, 5.4, -7.0],
    color: '#fff0d4',
    intensity: 2.7,
    hemiSky: '#f7efe3',
    hemiGround: '#584e44',
    hemiIntensity: 0.68,
    points: [
      { pos: [-31.5, 15.9, -7.0], color: '#ffefd6', intensity: 28, distance: 26 },
      { pos: [-30.1, 9.2, -7.0], color: '#fff1d8', intensity: 16, distance: 14 },
      { pos: [-31.6, 9.0, -5.25], color: '#ffe6b5', intensity: 14, distance: 11 },
      { pos: [-16.2, 9.2, -6.8], color: '#ffead0', intensity: 5, distance: 14 },
    ],
  },
]

export function MuseumEnvironment({
  activeChapter = 0,
  isMobile = false,
}: {
  activeChapter?: number
  isMobile?: boolean
}) {
  const { gl, scene } = useThree()
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const poolRefs = [
    useRef<THREE.PointLight>(null),
    useRef<THREE.PointLight>(null),
    useRef<THREE.PointLight>(null),
    useRef<THREE.PointLight>(null),
  ]
  const desiredPos = useMemo(() => new THREE.Vector3(3.2, 16.5, 9.5), [])
  const desiredTarget = useMemo(() => new THREE.Vector3(7.5, 0.4, -0.8), [])
  const desiredColor = useMemo(() => new THREE.Color('#fff2dc'), [])
  const desiredHemiSky = useMemo(() => new THREE.Color('#f4ede2'), [])
  const desiredHemiGround = useMemo(() => new THREE.Color('#52493f'), [])
  const tempPtPos = useMemo(() => new THREE.Vector3(), [])
  const tempPtCol = useMemo(() => new THREE.Color(), [])

  const envMap = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const envScene = createArchitecturalEnvScene()
    const rt = pmrem.fromScene(envScene, 0.045)
    envScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
    pmrem.dispose()
    return rt
  }, [gl])

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 1.04
    gl.shadowMap.enabled = true
    gl.shadowMap.type = THREE.PCFSoftShadowMap

    const prevEnv = scene.environment
    scene.environment = envMap.texture
    scene.environmentIntensity = 0.78

    return () => {
      scene.environment = prevEnv
      envMap.dispose()
    }
  }, [envMap, gl, scene])

  const sunTarget = useMemo(() => {
    const target = new THREE.Object3D()
    target.position.set(7.5, 0.4, -0.8)
    return target
  }, [])

  const parvisTarget = useMemo(() => {
    const target = new THREE.Object3D()
    target.position.set(-2.5, 0.5, 0)
    return target
  }, [])

  useFrame((_, delta) => {
    const preset = WING_PRESETS[Math.max(0, Math.min(WING_PRESETS.length - 1, activeChapter))]
    desiredPos.set(...preset.pos)
    desiredTarget.set(...preset.target)
    desiredColor.set(preset.color)
    desiredHemiSky.set(preset.hemiSky)
    desiredHemiGround.set(preset.hemiGround)

    const lerpFactor = 1 - Math.exp(-3.5 * delta)
    if (sunLightRef.current) {
      sunLightRef.current.position.lerp(desiredPos, lerpFactor)
      sunLightRef.current.color.lerp(desiredColor, lerpFactor)
      sunLightRef.current.intensity = THREE.MathUtils.damp(
        sunLightRef.current.intensity,
        preset.intensity,
        3.5,
        delta,
      )
    }
    sunTarget.position.lerp(desiredTarget, lerpFactor)
    sunTarget.updateMatrixWorld()

    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerp(desiredHemiSky, lerpFactor)
      hemiLightRef.current.groundColor.lerp(desiredHemiGround, lerpFactor)
      hemiLightRef.current.intensity = THREE.MathUtils.damp(
        hemiLightRef.current.intensity,
        preset.hemiIntensity,
        3.5,
        delta,
      )
    }

    // Update fixed 4-pointLight pool smoothly without ever altering WebGL light count
    const lightStep = 1 - Math.exp(-5.0 * delta)
    for (let i = 0; i < 4; i += 1) {
      const light = poolRefs[i].current
      const spec = preset.points[i]
      if (!light || !spec) continue
      tempPtPos.set(...spec.pos)
      tempPtCol.set(spec.color)
      light.position.lerp(tempPtPos, lightStep)
      light.color.lerp(tempPtCol, lightStep)
      light.intensity = THREE.MathUtils.damp(light.intensity, spec.intensity, 4.5, delta)
      light.distance = THREE.MathUtils.damp(light.distance, spec.distance, 4.5, delta)
    }
  })

  return (
    <>
      <primitive object={sunTarget} />
      <primitive object={parvisTarget} />

      {/* Natural sky / limestone bounce fill */}
      <hemisphereLight ref={hemiLightRef} args={['#f4ede2', '#52493f', 0.62]} />

      {/* Primary zone-tracking architectural sun pouring through skylights & clerestories */}
      <directionalLight
        ref={sunLightRef}
        target={sunTarget}
        position={[3.2, 16.5, 9.5]}
        color="#fff2dc"
        intensity={2.65}
        castShadow
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-camera-near={1}
        shadow-camera-far={44}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.00025}
        shadow-normalBias={0.028}
      />

      {/* Exterior parvis fill daylight (no second shadow pass to keep GPU compile & FPS fast) */}
      <directionalLight
        target={parvisTarget}
        position={[-9.5, 11.5, 6.5]}
        color="#ffefd4"
        intensity={1.5}
      />

      {/* Fixed 4-pointLight architectural pool (constant NUM_POINT_LIGHTS -> zero shader recompiles!) */}
      <pointLight ref={poolRefs[0]} position={[7.2, 9.8, -1.2]} color="#fff4e2" intensity={24} distance={26} decay={2} />
      <pointLight ref={poolRefs[1]} position={[14.28, 2.55, -3.2]} color="#ffe6c2" intensity={7} distance={10} decay={2} />
      <pointLight ref={poolRefs[2]} position={[7.4, 6.0, -10.0]} color="#b48de8" intensity={6} distance={12} decay={2} />
      <pointLight ref={poolRefs[3]} position={[16.2, 6.65, -10.5]} color="#ffe6c2" intensity={8} distance={12} decay={2} />
    </>
  )
}
