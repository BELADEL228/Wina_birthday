import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  createFlowerClusterTexture,
  createFoliageClusterTexture,
  createGrassTuftTexture,
  type PbrTextureSet,
} from '../pilot/materials'

function createTaperedBranchGeometry(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegments = 12,
  radialSegments = 8,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points)
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false)
  const pos = geo.attributes.position
  const v = new THREE.Vector3()
  const c = new THREE.Vector3()

  for (let i = 0; i < pos.count; i += 1) {
    const ringIdx = Math.floor(i / (radialSegments + 1))
    const t = Math.min(1, ringIdx / tubularSegments)
    const radius = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85))
    curve.getPointAt(t, c)
    v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(radius).add(c)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

function seededRand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/**
 * Multi-branching realistic museum courtyard tree with furrowed bark PBR
 * and instanced alpha-cutout botanical leaf sprays.
 */
export function RealisticGardenTree({
  position,
  barkPbr,
  activeInZone,
}: {
  position: [number, number, number]
  barkPbr: PbrTextureSet
  activeInZone: boolean
}) {
  const leafMeshRef = useRef<THREE.InstancedMesh>(null)
  const canopyGroupRef = useRef<THREE.Group>(null)
  const leafTex = useMemo(createFoliageClusterTexture, [])

  useEffect(() => () => leafTex.dispose(), [leafTex])

  const { branchGeometries, leafAnchors } = useMemo(() => {
    const rand = seededRand(2100)
    const geos: THREE.BufferGeometry[] = []
    const anchors: THREE.Vector3[] = []

    // Main sculpted trunk (height ~4.1 m before crown split)
    geos.push(
      createTaperedBranchGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.1, 1.2, -0.06),
          new THREE.Vector3(-0.08, 2.5, 0.12),
          new THREE.Vector3(-0.18, 3.85, 0.16),
        ],
        0.34,
        0.16,
        14,
        10,
      ),
    )

    // Root flares anchoring naturally into soil
    for (let r = 0; r < 4; r += 1) {
      const a = (r / 4) * Math.PI * 2 + 0.35
      geos.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(Math.cos(a) * 0.12, 0.45, Math.sin(a) * 0.12),
            new THREE.Vector3(Math.cos(a) * 0.38, 0.08, Math.sin(a) * 0.38),
            new THREE.Vector3(Math.cos(a) * 0.62, -0.04, Math.sin(a) * 0.62),
          ],
          0.14,
          0.04,
          6,
          6,
        ),
      )
    }

    // 6 Primary structural boughs reaching out over the terrace & bench
    const boughSpecs = [
      { dir: [-1.8, 2.2, 1.5], r0: 0.13, r1: 0.045 }, // arching toward bench
      { dir: [-2.2, 2.6, -0.8], r0: 0.12, r1: 0.04 },
      { dir: [1.6, 2.5, 1.2], r0: 0.12, r1: 0.04 },
      { dir: [1.8, 2.3, -1.4], r0: 0.11, r1: 0.038 },
      { dir: [-0.4, 3.2, -1.6], r0: 0.11, r1: 0.038 },
      { dir: [0.3, 3.3, 1.7], r0: 0.11, r1: 0.038 },
    ]

    for (const b of boughSpecs) {
      const start = new THREE.Vector3(-0.15, 3.35 + (rand() - 0.5) * 0.5, 0.1)
      const mid = new THREE.Vector3(
        start.x + b.dir[0] * 0.52 + (rand() - 0.5) * 0.3,
        start.y + b.dir[1] * 0.58,
        start.z + b.dir[2] * 0.52 + (rand() - 0.5) * 0.3,
      )
      const tip = new THREE.Vector3(
        start.x + b.dir[0],
        start.y + b.dir[1],
        start.z + b.dir[2],
      )
      geos.push(createTaperedBranchGeometry([start, mid, tip], b.r0, b.r1, 10, 7))
      anchors.push(tip.clone())

      // 3 Secondary branches per primary bough
      for (let s = 0; s < 3; s += 1) {
        const branchStart = s === 0 ? mid.clone() : tip.clone().lerp(mid, 0.35)
        const sTip = new THREE.Vector3(
          branchStart.x + (rand() - 0.5) * 1.9 + b.dir[0] * 0.3,
          branchStart.y + 0.55 + rand() * 1.15,
          branchStart.z + (rand() - 0.5) * 1.9 + b.dir[2] * 0.3,
        )
        const sMid = branchStart.clone().lerp(sTip, 0.5).add(new THREE.Vector3(0, 0.25, 0))
        geos.push(createTaperedBranchGeometry([branchStart, sMid, sTip], 0.055, 0.016, 7, 5))
        anchors.push(sTip.clone(), sMid.clone())
      }
    }

    return { branchGeometries: geos, leafAnchors: anchors }
  }, [])

  useEffect(() => {
    return () => {
      branchGeometries.forEach((g) => g.dispose())
    }
  }, [branchGeometries])

  // Crossed-card geometry for rich volumetric foliage spray per instance
  const leafCardGeo = useMemo(() => {
    const p1 = new THREE.PlaneGeometry(1.15, 1.15)
    const p2 = new THREE.PlaneGeometry(1.15, 1.15)
    p2.rotateY(Math.PI / 2.2)
    const p3 = new THREE.PlaneGeometry(1.05, 1.05)
    p3.rotateX(Math.PI / 2.6)

    const merged = new THREE.BufferGeometry()
    const geos = [p1, p2, p3]
    const totalVerts = geos.reduce((acc, g) => acc + g.attributes.position.count, 0)
    const posArr = new Float32Array(totalVerts * 3)
    const normArr = new Float32Array(totalVerts * 3)
    const uvArr = new Float32Array(totalVerts * 2)
    const idxArr: number[] = []

    let vOffset = 0
    for (const g of geos) {
      const p = g.attributes.position
      const n = g.attributes.normal
      const u = g.attributes.uv
      posArr.set(p.array as Float32Array, vOffset * 3)
      normArr.set(n.array as Float32Array, vOffset * 3)
      uvArr.set(u.array as Float32Array, vOffset * 2)
      const idx = g.index!
      for (let i = 0; i < idx.count; i += 1) {
        idxArr.push(idx.getX(i) + vOffset)
      }
      vOffset += p.count
      g.dispose()
    }
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3))
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2))
    merged.setIndex(idxArr)
    return merged
  }, [])

  useEffect(() => () => leafCardGeo.dispose(), [leafCardGeo])

  const leafCount = 192

  useEffect(() => {
    const mesh = leafMeshRef.current
    if (!mesh) return
    const rand = seededRand(8801)
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()

    for (let i = 0; i < leafCount; i += 1) {
      const anchor = leafAnchors[i % leafAnchors.length]
      dummy.position.set(
        anchor.x + (rand() - 0.5) * 1.45,
        anchor.y + (rand() - 0.35) * 0.95,
        anchor.z + (rand() - 0.5) * 1.45,
      )
      dummy.rotation.set(
        (rand() - 0.5) * 0.65,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.65,
      )
      const s = 0.78 + rand() * 0.56
      dummy.scale.set(s, s, s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)

      // Subtle botanical variation from deep olive to sunlit green
      color.setHSL(0.26 + (rand() - 0.5) * 0.04, 0.34 + rand() * 0.14, 0.42 + rand() * 0.18)
      mesh.setColorAt(i, color)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [leafAnchors])

  useFrame((state) => {
    if (!canopyGroupRef.current || !activeInZone) return
    const t = state.clock.elapsedTime
    canopyGroupRef.current.rotation.z = Math.sin(t * 0.7) * 0.008
    canopyGroupRef.current.rotation.x = Math.cos(t * 0.55) * 0.006
  })

  return (
    <group position={position}>
      {/* Trunk & branching wood structure */}
      {branchGeometries.map((geo, idx) => (
        <mesh key={idx} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            map={barkPbr.map}
            normalMap={barkPbr.normalMap}
            roughnessMap={barkPbr.roughnessMap}
            roughness={0.88}
            color="#7a6858"
          />
        </mesh>
      ))}

      {/* Instanced volumetric foliage crown */}
      <group ref={canopyGroupRef}>
        <instancedMesh
          ref={leafMeshRef}
          args={[leafCardGeo, undefined, leafCount]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={leafTex}
            alphaTest={0.38}
            side={THREE.DoubleSide}
            roughness={0.68}
            metalness={0.02}
          />
        </instancedMesh>
      </group>

      {/* Warm botanical uplight hidden inside planter illuminating underside of branches & leaves */}
      <pointLight
        position={[-0.3, 0.6, 0.3]}
        color="#ffe2b5"
        intensity={activeInZone ? 9.5 : 1.5}
        distance={11}
        decay={2}
      />
    </group>
  )
}

export interface BedRect {
  xMin: number
  xMax: number
  zMin: number
  zMax: number
  y: number
}

/**
 * Instanced flowering shrubs, ivory/violet blossoms, and ornamental grasses
 * populating the courtyard stone garden beds.
 */
export function InstancedGardenPlantings({ beds }: { beds: BedRect[] }) {
  const grassRef = useRef<THREE.InstancedMesh>(null)
  const flowerRef = useRef<THREE.InstancedMesh>(null)

  const grassTex = useMemo(createGrassTuftTexture, [])
  const flowerTex = useMemo(createFlowerClusterTexture, [])

  useEffect(() => {
    return () => {
      grassTex.dispose()
      flowerTex.dispose()
    }
  }, [flowerTex, grassTex])

  // Crossed billboard geometry for grass & flowers (pivot at y = 0 base!)
  const tuftGeo = useMemo(() => {
    const p1 = new THREE.PlaneGeometry(0.75, 0.72)
    p1.translate(0, 0.36, 0)
    const p2 = new THREE.PlaneGeometry(0.75, 0.72)
    p2.translate(0, 0.36, 0)
    p2.rotateY(Math.PI / 2)

    const merged = new THREE.BufferGeometry()
    const pos = new Float32Array(8 * 3)
    const norm = new Float32Array(8 * 3)
    const uv = new Float32Array(8 * 2)
    pos.set(p1.attributes.position.array as Float32Array, 0)
    pos.set(p2.attributes.position.array as Float32Array, 12)
    norm.set(p1.attributes.normal.array as Float32Array, 0)
    norm.set(p2.attributes.normal.array as Float32Array, 12)
    uv.set(p1.attributes.uv.array as Float32Array, 0)
    uv.set(p2.attributes.uv.array as Float32Array, 8)
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3))
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    merged.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7])
    p1.dispose()
    p2.dispose()
    return merged
  }, [])

  useEffect(() => () => tuftGeo.dispose(), [tuftGeo])

  const grassCount = 150
  const flowerCount = 120

  useEffect(() => {
    const gMesh = grassRef.current
    const fMesh = flowerRef.current
    if (!gMesh || !fMesh || beds.length === 0) return

    const rand = seededRand(7177)
    const dummy = new THREE.Object3D()
    const tint = new THREE.Color()

    const populate = (mesh: THREE.InstancedMesh, count: number, scaleMin: number, scaleMax: number) => {
      for (let i = 0; i < count; i += 1) {
        const bed = beds[i % beds.length]
        const x = THREE.MathUtils.lerp(bed.xMin + 0.25, bed.xMax - 0.25, rand())
        const z = THREE.MathUtils.lerp(bed.zMin + 0.25, bed.zMax - 0.25, rand())
        dummy.position.set(x, bed.y, z)
        dummy.rotation.set(
          (rand() - 0.5) * 0.14,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.14,
        )
        const s = THREE.MathUtils.lerp(scaleMin, scaleMax, rand())
        dummy.scale.set(s, s * (0.85 + rand() * 0.35), s)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        tint.setHSL(0.24 + (rand() - 0.5) * 0.05, 0.15 + rand() * 0.15, 0.85 + rand() * 0.15)
        mesh.setColorAt(i, tint)
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    populate(gMesh, grassCount, 0.85, 1.35)
    populate(fMesh, flowerCount, 0.72, 1.15)
  }, [beds])

  return (
    <group>
      <instancedMesh ref={grassRef} args={[tuftGeo, undefined, grassCount]} receiveShadow>
        <meshStandardMaterial
          map={grassTex}
          alphaTest={0.36}
          side={THREE.DoubleSide}
          roughness={0.72}
        />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[tuftGeo, undefined, flowerCount]} castShadow receiveShadow>
        <meshStandardMaterial
          map={flowerTex}
          alphaTest={0.38}
          side={THREE.DoubleSide}
          roughness={0.65}
        />
      </instancedMesh>
    </group>
  )
}
