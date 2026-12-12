import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Object3D, Texture } from 'three'
import { ROOM_FLOOR_Y, ROOM_LENGTH } from '../../data/museum'

import { galleryChairPath, galleryTexturePaths } from './museumAssets'

export { galleryChairPath, galleryTexturePaths }

export interface GallerySurfaceMaps {
  color: Texture
  normal: Texture
  roughness: Texture
  ao: Texture
}

export interface GalleryMaterials {
  wall: GallerySurfaceMaps
  floor: GallerySurfaceMaps
}

function configureSurfaceMaps(
  textures: Texture[],
  offset: number,
  repeat: [number, number],
): GallerySurfaceMaps {
  const maps = textures.slice(offset, offset + 4)
  if (maps.length !== 4) {
    throw new Error('Les cartes PBR de la galerie sont incomplètes.')
  }

  maps.forEach((texture, index) => {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(...repeat)
    texture.anisotropy = 4
    texture.colorSpace = index === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
    texture.needsUpdate = true
  })

  return {
    color: maps[0],
    normal: maps[1],
    roughness: maps[2],
    ao: maps[3],
  }
}

export function prepareGalleryMaterials(textures: Texture[]): GalleryMaterials {
  if (textures.length !== 8) {
    throw new Error(`8 cartes PBR sont requises pour la galerie; ${textures.length} reçues.`)
  }

  return {
    wall: configureSurfaceMaps(textures, 0, [7, 3]),
    floor: configureSurfaceMaps(textures, 4, [12, 8]),
  }
}

export function GalleryPbrBox({
  size,
  position,
  maps,
  tint = '#ffffff',
  castShadow = true,
}: {
  size: [number, number, number]
  position: [number, number, number]
  maps: GallerySurfaceMaps
  tint?: string
  castShadow?: boolean
}) {
  const geometry = useMemo(() => {
    const box = new THREE.BoxGeometry(...size)
    box.setAttribute('uv2', box.attributes.uv)
    return box
  }, [size[0], size[1], size[2]])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh
      geometry={geometry}
      position={position}
      castShadow={castShadow}
      receiveShadow
    >
      <meshStandardMaterial
        map={maps.color}
        normalMap={maps.normal}
        roughnessMap={maps.roughness}
        aoMap={maps.ao}
        aoMapIntensity={0.45}
        color={tint}
        metalness={0}
        roughness={0.88}
      />
    </mesh>
  )
}

function createWindowViewTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Impossible de composer la vue de la fenêtre.')

  const sky = context.createLinearGradient(0, 0, 0, canvas.height)
  sky.addColorStop(0, '#9bb8c7')
  sky.addColorStop(0.58, '#d7d9d2')
  sky.addColorStop(1, '#e5cdb0')
  context.fillStyle = sky
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.fillStyle = 'rgba(86, 108, 108, 0.2)'
  context.fillRect(0, 170, canvas.width, 86)
  context.fillStyle = 'rgba(75, 91, 87, 0.23)'
  const skyline = [36, 58, 44, 75, 50, 64, 39, 82, 48, 60, 42, 71, 52, 65, 38, 74]
  skyline.forEach((height, index) => {
    const width = 32 + (index % 3) * 8
    const x = index * 70
    context.fillRect(x, 184 - height, width, height + 72)
  })
  context.fillStyle = 'rgba(229, 220, 202, 0.3)'
  context.fillRect(0, 224, canvas.width, 32)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function GalleryWindow({
  centerX,
  roomWidth,
  roomHeight,
}: {
  centerX: number
  roomWidth: number
  roomHeight: number
}) {
  const width = 9.6
  const height = 1.35
  const wallThickness = 0.32
  const centerY = ROOM_FLOOR_Y + roomHeight * 0.84
  const wallZ = roomWidth / 2 - wallThickness / 2
  const skyTexture = useMemo(createWindowViewTexture, [])

  useEffect(() => () => skyTexture.dispose(), [skyTexture])

  return (
    <group
      position={[centerX, centerY, wallZ]}
      rotation={[0, Math.PI, 0]}
    >
      <mesh position={[0, 0, -0.22]}>
        <planeGeometry args={[width - 0.1, height - 0.08]} />
        <meshBasicMaterial map={skyTexture} toneMapped={false} />
      </mesh>
      {Array.from({ length: 4 }, (_, pane) => (
        <mesh
          key={`glass-${pane}`}
          position={[(pane - 1.5) * (width / 4), 0, 0.035]}
        >
          <planeGeometry args={[width / 4 - 0.08, height - 0.12]} />
          <meshPhysicalMaterial
            color="#dce8e7"
            transmission={0.72}
            thickness={0.08}
            ior={1.46}
            roughness={0.12}
            metalness={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      <mesh position={[0, height / 2, 0.09]}>
        <boxGeometry args={[width + 0.18, 0.16, 0.2]} />
        <meshStandardMaterial color="#51483e" metalness={0.56} roughness={0.36} />
      </mesh>
      <mesh position={[0, -height / 2, 0.13]}>
        <boxGeometry args={[width + 0.36, 0.22, 0.38]} />
        <meshStandardMaterial color="#b4a184" metalness={0.22} roughness={0.52} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`jamb-${side}`} position={[side * (width / 2), 0, 0.09]}>
          <boxGeometry args={[0.16, height, 0.2]} />
          <meshStandardMaterial color="#51483e" metalness={0.56} roughness={0.36} />
        </mesh>
      ))}
      {[-1, 0, 1].map((mullion) => (
        <mesh key={`mullion-${mullion}`} position={[mullion * (width / 4), 0, 0.08]}>
          <boxGeometry args={[0.065, height - 0.08, 0.16]} />
          <meshStandardMaterial color="#8f7756" metalness={0.68} roughness={0.28} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[width - 0.08, 0.055, 0.16]} />
        <meshStandardMaterial color="#8f7756" metalness={0.68} roughness={0.28} />
      </mesh>
      <pointLight
        position={[0, -0.1, -0.8]}
        color="#d9e8ef"
        intensity={7}
        distance={15}
        decay={2}
      />
    </group>
  )
}

export function GalleryClerestoryWall({
  centerX,
  roomWidth,
  roomHeight,
  maps,
}: {
  centerX: number
  roomWidth: number
  roomHeight: number
  maps: GallerySurfaceMaps
}) {
  const wallThickness = 0.32
  const windowWidth = 9.6
  const windowHeight = 1.35
  const windowCenterY = ROOM_FLOOR_Y + roomHeight * 0.84
  const windowBottom = windowCenterY - windowHeight / 2
  const windowTop = windowCenterY + windowHeight / 2
  const wallTop = ROOM_FLOOR_Y + roomHeight
  const wallZ = roomWidth / 2 - wallThickness / 2
  const sideWidth = (ROOM_LENGTH - windowWidth) / 2
  const daylightTarget = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    daylightTarget.position.set(centerX, ROOM_FLOOR_Y + 1.2, 0)
    daylightTarget.updateMatrixWorld()
  }, [centerX, daylightTarget])

  return (
    <group>
      <primitive object={daylightTarget} />
      <hemisphereLight args={['#fff0d6', '#493e34', 0.6]} />
      <GalleryPbrBox
        size={[sideWidth, roomHeight, wallThickness]}
        position={[centerX - (windowWidth + sideWidth) / 2, ROOM_FLOOR_Y + roomHeight / 2, wallZ]}
        maps={maps}
        tint="#e4d8c6"
      />
      <GalleryPbrBox
        size={[sideWidth, roomHeight, wallThickness]}
        position={[centerX + (windowWidth + sideWidth) / 2, ROOM_FLOOR_Y + roomHeight / 2, wallZ]}
        maps={maps}
        tint="#e4d8c6"
      />
      <GalleryPbrBox
        size={[windowWidth, windowBottom - ROOM_FLOOR_Y, wallThickness]}
        position={[centerX, (ROOM_FLOOR_Y + windowBottom) / 2, wallZ]}
        maps={maps}
        tint="#e4d8c6"
      />
      <GalleryPbrBox
        size={[windowWidth, wallTop - windowTop, wallThickness]}
        position={[centerX, (wallTop + windowTop) / 2, wallZ]}
        maps={maps}
        tint="#e4d8c6"
      />
      <GalleryWindow
        centerX={centerX}
        roomWidth={roomWidth}
        roomHeight={roomHeight}
      />
      <directionalLight
        target={daylightTarget}
        position={[centerX - 2, windowCenterY + 2.8, roomWidth / 2 + 5]}
        color="#fff0d6"
        intensity={1.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.1}
        shadow-camera-far={24}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.00012}
        shadow-normalBias={0.035}
      />
    </group>
  )
}

export function GalleryFurniture({
  chairScene,
  centerX,
  roomWidth,
}: {
  chairScene: Object3D
  centerX: number
  roomWidth: number
}) {
  const chair = useMemo(() => chairScene.clone(true), [chairScene])
  const bounds = useMemo(() => new THREE.Box3().setFromObject(chair), [chair])
  const size = useMemo(() => bounds.getSize(new THREE.Vector3()), [bounds])
  const boundsCenter = useMemo(() => bounds.getCenter(new THREE.Vector3()), [bounds])
  const scale = 1.08 / size.y
  const chairX = centerX + 7.1
  const chairZ = roomWidth / 2 - 1.55

  useEffect(() => {
    chair.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
  }, [chair])

  return (
    <group>
      <mesh position={[chairX - 1.05, ROOM_FLOOR_Y + 0.4, chairZ - 0.2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.44, 0.08, 40]} />
        <meshStandardMaterial color="#917b5c" metalness={0.36} roughness={0.42} />
      </mesh>
      <mesh position={[chairX - 1.05, ROOM_FLOOR_Y + 0.2, chairZ - 0.2]}>
        <cylinderGeometry args={[0.065, 0.09, 0.36, 24]} />
        <meshStandardMaterial color="#665542" metalness={0.48} roughness={0.38} />
      </mesh>
      <mesh position={[chairX - 1.05, ROOM_FLOOR_Y + 0.035, chairZ - 0.2]}>
        <cylinderGeometry args={[0.26, 0.31, 0.07, 32]} />
        <meshStandardMaterial color="#665542" metalness={0.48} roughness={0.38} />
      </mesh>
      <group position={[chairX, ROOM_FLOOR_Y, chairZ]} rotation={[0, Math.PI, 0]}>
        <primitive
          object={chair}
          scale={scale}
          position={[
            -boundsCenter.x * scale,
            -bounds.min.y * scale,
            -boundsCenter.z * scale,
          ]}
        />
      </group>
    </group>
  )
}
