import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { PointLight, Texture } from 'three'
import { memories } from '../../data/content'
import { museumRooms, ROOM_FLOOR_Y, ROOM_LENGTH, type MuseumRoom } from '../../data/museum'
import { LetterExhibit } from './LetterExhibit'
import { createNarrativeTexture, ReliefText } from './MuseumTypography'
import {
  GalleryClerestoryWall,
  GalleryFurniture,
  GalleryPbrBox,
  type GalleryMaterials,
} from './PhotorealisticGallery'

const openingWidth = 3.8
const doorHeight = 3.15
const photoPaths = [
  '/media/photos/wina/wina-portrait-01.jpg',
  '/media/photos/wina/wina-portrait-03.jpg',
  '/media/photos/wina/wina-portrait-06.jpg',
  '/media/photos/together/together-moment-01.jpg',
  '/media/photos/memories/memory-group-01.jpg',
  '/media/photos/wina/wina-moment-03.jpg',
]

function RoomShell({
  room,
  index,
  routePosition,
  textures,
  galleryMaterials,
  galleryChair,
  selectedQuality,
  onQualitySelect,
  letterRevealed,
  onRevealLetter,
}: {
  room: MuseumRoom
  index: number
  routePosition: RefObject<number>
  textures: Texture[]
  galleryMaterials: GalleryMaterials
  galleryChair: THREE.Object3D
  selectedQuality: number | null
  onQualitySelect: (index: number) => void
  letterRevealed: boolean
  onRevealLetter: () => void
}) {
  const centerX = (index + 0.5) * ROOM_LENGTH
  const floorY = ROOM_FLOOR_Y
  const wallThickness = 0.32

  return (
    <group>
      {room.layout === 'photographs' ? (
        <GalleryPbrBox
          size={[ROOM_LENGTH, 0.26, room.width]}
          position={[centerX, floorY - 0.13, 0]}
          maps={galleryMaterials.floor}
          tint="#d7c8b3"
          castShadow={false}
        />
      ) : (
        <mesh position={[centerX, floorY - 0.13, 0]} receiveShadow>
          <boxGeometry args={[ROOM_LENGTH, 0.26, room.width]} />
          <meshStandardMaterial color={room.floor} roughness={0.82} metalness={0.06} />
        </mesh>
      )}
      <mesh position={[centerX, floorY + room.height + 0.14, 0]}>
        <boxGeometry args={[ROOM_LENGTH, 0.28, room.width]} />
        <meshStandardMaterial color={room.ceiling} roughness={0.78} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          {room.layout === 'photographs' && side > 0 ? (
            <GalleryClerestoryWall
              centerX={centerX}
              roomWidth={room.width}
              roomHeight={room.height}
              maps={galleryMaterials.wall}
            />
          ) : room.layout === 'photographs' ? (
            <GalleryPbrBox
              size={[ROOM_LENGTH, room.height, wallThickness]}
              position={[centerX, floorY + room.height / 2, side * (room.width / 2 - wallThickness / 2)]}
              maps={galleryMaterials.wall}
              tint="#e4d8c6"
            />
          ) : (
            <mesh position={[centerX, floorY + room.height / 2, side * (room.width / 2 - wallThickness / 2)]}>
              <boxGeometry args={[ROOM_LENGTH, room.height, wallThickness]} />
              <meshStandardMaterial color={room.wall} roughness={0.88} />
            </mesh>
          )}
          <mesh position={[centerX, floorY + 0.16, side * (room.width / 2 - wallThickness - 0.04)]}>
            <boxGeometry args={[ROOM_LENGTH, 0.28, 0.12]} />
            <meshStandardMaterial color={room.accent} metalness={0.28} roughness={0.46} />
          </mesh>
          <mesh position={[centerX, floorY + room.height - 0.18, side * (room.width / 2 - wallThickness - 0.04)]}>
            <boxGeometry args={[ROOM_LENGTH, 0.2, 0.12]} />
            <meshStandardMaterial color={room.accent} metalness={0.28} roughness={0.46} />
          </mesh>
        </group>
      ))}
      <mesh position={[centerX, floorY + 0.018, 0]}>
        <boxGeometry args={[ROOM_LENGTH - 0.6, 0.025, 0.055]} />
        <meshStandardMaterial color={room.accent} metalness={0.48} roughness={0.44} />
      </mesh>
      {[5.5, 16.5].map((offset) => (
        <mesh key={offset} position={[index * ROOM_LENGTH + offset, floorY + room.height - 0.28, 0]}>
          <boxGeometry args={[5.4, 0.1, 1.3]} />
          <meshStandardMaterial
            color={room.accent}
            emissive={room.light}
            emissiveIntensity={0.25}
            roughness={0.5}
          />
        </mesh>
      ))}
      <RoomLight room={room} index={index} offset={5.5} routePosition={routePosition} />
      <RoomLight room={room} index={index} offset={16.5} routePosition={routePosition} />
      <RoomInstallation
        room={room}
        index={index}
        textures={textures}
        selectedQuality={selectedQuality}
        onQualitySelect={onQualitySelect}
        routePosition={routePosition}
        letterRevealed={letterRevealed}
        onRevealLetter={onRevealLetter}
      />
      {room.layout === 'photographs' && (
        <GalleryFurniture
          chairScene={galleryChair}
          centerX={centerX}
          roomWidth={room.width}
        />
      )}
      <RoomInscription room={room} centerX={centerX} />
      <RoomNarrative room={room} centerX={centerX} />
      {room.layout === 'photographs' && <MemoryStoryPlaques room={room} centerX={centerX} />}
      {index === museumRooms.length - 1 && (
        <mesh position={[(index + 1) * ROOM_LENGTH, floorY + room.height / 2, 0]}>
          <boxGeometry args={[0.38, room.height, room.width]} />
          <meshStandardMaterial color={room.wall} roughness={0.8} />
        </mesh>
      )}
    </group>
  )
}

function RoomInscription({ room, centerX }: { room: MuseumRoom; centerX: number }) {
  const width = 6.6

  return (
    <group
      position={[
        centerX,
        ROOM_FLOOR_Y + room.height - 1.25,
        -room.width / 2 + 0.43,
      ]}
    >
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[width, 0.88, 0.12]} />
        <meshStandardMaterial color="#302a24" metalness={0.3} roughness={0.54} />
      </mesh>
      <ReliefText
        text={room.inscription}
        size={0.25}
        depth={0.025}
        color={room.accent}
        position={[0, 0, 0.03]}
      />
    </group>
  )
}

function NarrativePlaque({
  title,
  body,
  position,
  rotationY = 0,
  width,
  height,
  titleSize,
  accent,
}: {
  title: string
  body: string
  position: [number, number, number]
  rotationY?: number
  width: number
  height: number
  titleSize: number
  accent: string
}) {
  const texture = useMemo(() => createNarrativeTexture(body), [body])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.075]}>
        <boxGeometry args={[width + 0.18, height + 0.18, 0.16]} />
        <meshStandardMaterial color="#46392e" metalness={0.24} roughness={0.58} />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <ReliefText
        text={title}
        size={titleSize}
        depth={0.018}
        color={accent}
        position={[0, height / 2 - 0.2, 0.045]}
      />
    </group>
  )
}

function RoomNarrative({ room, centerX }: { room: MuseumRoom; centerX: number }) {
  if (!room.narrative) return null

  const side = room.layout === 'intimacy' ? 1 : -1
  const wallZ = side * (room.width / 2 - 0.52)
  const x = room.layout === 'night' ? centerX - 3.2 : centerX
  const y = ROOM_FLOOR_Y + room.height * 0.53

  return (
    <NarrativePlaque
      title={room.name}
      body={room.narrative}
      position={[x, y, wallZ]}
      rotationY={side > 0 ? Math.PI : 0}
      width={5.2}
      height={2.75}
      titleSize={0.17}
      accent={room.accent}
    />
  )
}

function MemoryStoryPlaques({ room, centerX }: { room: MuseumRoom; centerX: number }) {
  return (
    <>
      {memories.map((memory, index) => {
        const side = index < 2 ? -1 : 1
        const column = index % 2
        return (
          <NarrativePlaque
            key={memory.id}
            title={memory.title}
            body={memory.text}
            position={[
              centerX + (column === 0 ? -2.85 : 2.85),
              ROOM_FLOOR_Y + 4.1,
              side * (room.width / 2 - 0.52),
            ]}
            rotationY={side > 0 ? Math.PI : 0}
            width={2.45}
            height={2.3}
            titleSize={0.115}
            accent={room.accent}
          />
        )
      })}
    </>
  )
}

function RoomLight({
  room,
  index,
  offset,
  routePosition,
}: {
  room: MuseumRoom
  index: number
  offset: number
  routePosition: RefObject<number>
}) {
  const light = useRef<PointLight>(null)

  useFrame((_, delta) => {
    if (!light.current) return
    const activeIndex = Math.min(museumRooms.length - 1, Math.floor(routePosition.current))
    const activeIntensity = room.layout === 'photographs' ? 72 : 34
    const target = activeIndex === index ? activeIntensity : 4
    light.current.intensity = THREE.MathUtils.damp(light.current.intensity, target, 2.4, delta)
    light.current.distance = activeIndex === index
      ? room.layout === 'photographs' ? 40 : 30
      : 20
  })

  return (
    <pointLight
      ref={light}
      position={[index * ROOM_LENGTH + offset, ROOM_FLOOR_Y + room.height - 1.15, 0]}
      color={room.light}
      intensity={4}
      distance={20}
      decay={2}
    />
  )
}

function NightVault({
  centerX,
  room,
}: {
  centerX: number
  room: MuseumRoom
}) {
  const geometry = useMemo(() => {
    const halfWidth = room.width / 2 - 0.72
    const rise = room.height - 0.9
    const points = Array.from({ length: 33 }, (_, index) => {
      const angle = Math.PI * index / 32
      return new THREE.Vector3(0, rise * Math.sin(angle), halfWidth * Math.cos(angle))
    })

    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      64,
      0.065,
      8,
      false,
    )
  }, [room.height, room.width])

  return (
    <group>
      {[-7, 0, 7].map((offset) => (
        <mesh
          key={offset}
          geometry={geometry}
          position={[centerX + offset, ROOM_FLOOR_Y + 0.12, 0]}
        >
          <meshStandardMaterial
            color="#657485"
            emissive="#263442"
            emissiveIntensity={0.28}
            metalness={0.48}
            roughness={0.42}
          />
        </mesh>
      ))}
    </group>
  )
}

function NightClock({
  room,
  position,
}: {
  room: MuseumRoom
  position: [number, number, number]
}) {
  const clock = useThree((state) => state.clock)
  const pulseRing = useRef<THREE.Mesh>(null)
  const pulseMaterial = useRef<THREE.MeshBasicMaterial>(null)
  const pulseStartedAt = useRef<number | null>(null)

  useFrame(() => {
    if (!pulseRing.current || !pulseMaterial.current || pulseStartedAt.current === null) return

    const progress = (clock.getElapsedTime() - pulseStartedAt.current) / 1.15
    if (progress >= 1) {
      pulseStartedAt.current = null
      pulseMaterial.current.opacity = 0
      pulseRing.current.scale.setScalar(1)
      return
    }

    pulseRing.current.scale.setScalar(1 + progress * 2.2)
    pulseMaterial.current.opacity = (1 - progress) * 0.8
  })

  useEffect(() => () => {
    document.body.style.cursor = 'auto'
  }, [])

  function acknowledgeMoment(event: { stopPropagation: () => void }) {
    event.stopPropagation()
    pulseStartedAt.current = clock.getElapsedTime()
  }

  return (
    <group
      position={position}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={acknowledgeMoment}
      onPointerOver={(event) => {
        event.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <mesh position={[0, 0, 0.015]}>
        <circleGeometry args={[1.18, 64]} />
        <meshStandardMaterial color="#27313b" roughness={0.56} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <torusGeometry args={[1.23, 0.065, 12, 64]} />
        <meshStandardMaterial
          color={room.accent}
          emissive={room.accent}
          emissiveIntensity={0.13}
          metalness={0.68}
          roughness={0.28}
        />
      </mesh>
      {Array.from({ length: 12 }, (_, index) => {
        const angle = index * Math.PI / 6
        const major = index % 3 === 0
        return (
          <mesh
            key={index}
            position={[Math.sin(angle) * 0.93, Math.cos(angle) * 0.93, 0.085]}
            rotation={[0, 0, -angle]}
          >
            <boxGeometry args={[major ? 0.065 : 0.035, major ? 0.17 : 0.09, 0.035]} />
            <meshStandardMaterial color={room.accent} metalness={0.55} roughness={0.32} />
          </mesh>
        )
      })}
      <mesh position={[0, 0.39, 0.1]}>
        <boxGeometry args={[0.055, 0.76, 0.05]} />
        <meshStandardMaterial color="#e3d8c3" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[-0.3, 0, 0.11]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.065, 0.62, 0.05]} />
        <meshStandardMaterial color={room.accent} metalness={0.62} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0, 0.15]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshStandardMaterial color="#e8d5b3" metalness={0.72} roughness={0.22} />
      </mesh>
      <mesh ref={pulseRing} position={[0, 0, 0.18]}>
        <torusGeometry args={[1.27, 0.024, 8, 64]} />
        <meshBasicMaterial
          ref={pulseMaterial}
          color={room.accent}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        position={[0, 0, 0.21]}
        onClick={acknowledgeMoment}
        onPointerOver={(event) => {
          event.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <circleGeometry args={[1.3, 48]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function NightInstallation({ room, centerX }: { room: MuseumRoom; centerX: number }) {
  const floorY = ROOM_FLOOR_Y
  const clockPosition: [number, number, number] = [
    centerX + ROOM_LENGTH / 2 - 0.35,
    floorY + room.height - 2,
    0,
  ]

  return (
    <group>
      <NightVault centerX={centerX} room={room} />
      <group position={[centerX + 1.2, floorY, -1.1]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[3.5, 0.18, 0.68]} />
          <meshStandardMaterial color="#503f36" roughness={0.52} />
        </mesh>
        {[-1.42, 1.42].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]}>
            <boxGeometry args={[0.14, 0.74, 0.54]} />
            <meshStandardMaterial color="#41362f" roughness={0.55} />
          </mesh>
        ))}
        <mesh position={[0, 1.48, -0.24]}>
          <boxGeometry args={[3.5, 0.92, 0.14]} />
          <meshStandardMaterial color="#503f36" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[4.8, 0.12, 1.1]} />
          <meshStandardMaterial color="#282c32" roughness={0.68} />
        </mesh>
      </group>
      <NightClock room={room} position={clockPosition} />
      <spotLight
        position={[centerX + 1.2, floorY + room.height - 0.75, -1.1]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#e7c9a5"
        intensity={55}
        distance={15}
        angle={0.4}
        penumbra={0.86}
        decay={2}
      />
      <pointLight
        position={[centerX + 1.2, floorY + 2.8, -0.4]}
        color="#dfbd99"
        intensity={11}
        distance={8}
        decay={2}
      />
      <pointLight
        position={[clockPosition[0] - 1.2, clockPosition[1], clockPosition[2]]}
        color={room.light}
        intensity={13}
        distance={7}
        decay={2}
      />
    </group>
  )
}

function QualityFin({
  room,
  label,
  height,
  position,
  selected,
  onSelect,
}: {
  room: MuseumRoom
  label: string
  height: number
  position: [number, number, number]
  selected: boolean
  onSelect: () => void
}) {
  const fin = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    if (!fin.current) return
    fin.current.scale.x = THREE.MathUtils.damp(fin.current.scale.x, selected ? 1.5 : 1, 5, delta)
  })

  return (
    <group
      position={position}
      onClick={(event) => {
        event.stopPropagation()
        onSelect()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <mesh ref={fin}>
        <boxGeometry args={[0.09, height, 0.16]} />
        <meshStandardMaterial
          color={selected ? '#e5c7a8' : room.accent}
          metalness={0.42}
          roughness={0.38}
          emissive={room.accent}
          emissiveIntensity={selected ? 0.72 : 0.11}
        />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <boxGeometry args={[0.018, height * 0.72, 0.025]} />
        <meshBasicMaterial
          color={room.light}
          transparent
          opacity={selected ? 0.9 : 0.12}
          toneMapped={false}
        />
      </mesh>
      <ReliefText
        text={label}
        size={0.075}
        depth={0.01}
        color={room.accent}
        position={[0, -height / 2 - 0.19, -0.12]}
        rotation={[0, Math.PI, 0]}
      />
      {selected && (
        <pointLight position={[0, height / 2, 0.45]} color={room.light} intensity={3} distance={3} />
      )}
    </group>
  )
}

function RoomInstallation({
  room,
  index,
  textures,
  selectedQuality,
  onQualitySelect,
  routePosition,
  letterRevealed,
  onRevealLetter,
}: {
  room: MuseumRoom
  index: number
  textures: Texture[]
  selectedQuality: number | null
  onQualitySelect: (index: number) => void
  routePosition: RefObject<number>
  letterRevealed: boolean
  onRevealLetter: () => void
}) {
  const centerX = (index + 0.5) * ROOM_LENGTH
  const floorY = ROOM_FLOOR_Y

  if (room.layout === 'threshold') {
    const finHeights = [1.35, 1.9, 2.35, 2.75, 2.2, 1.6]
    return (
      <group position={[centerX + 1.5, floorY + 0.12, -room.width * 0.25]}>
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[3.8, 0.2, 1.1]} />
          <meshStandardMaterial color="#29231e" roughness={0.48} />
        </mesh>
        {finHeights.map((height, fin) => (
          <mesh key={fin} position={[(fin - 2.5) * 0.48, height / 2 + 0.2, 0]}>
            <boxGeometry args={[0.075, height, 0.12]} />
            <meshStandardMaterial
              color={room.accent}
              metalness={0.62}
              roughness={0.3}
              emissive={room.accent}
              emissiveIntensity={0.08}
            />
          </mesh>
        ))}
      </group>
    )
  }

  if (room.layout === 'photographs') {
    const photoPositions = [
      { x: centerX - 5.7, side: -1, texture: textures[0] },
      { x: centerX, side: -1, texture: textures[1] },
      { x: centerX + 5.7, side: -1, texture: textures[2] },
      { x: centerX - 5.7, side: 1, texture: textures[3] },
      { x: centerX, side: 1, texture: textures[4] },
      { x: centerX + 5.7, side: 1, texture: textures[5] },
    ]
    return (
      <group>
        {photoPositions.map(({ x, side, texture }, photoIndex) => (
          <WallPhotograph
            key={photoIndex}
            texture={texture}
            frameAccent={room.accent}
            lightColor={room.light}
            caption={[
              'Un portrait de Wina',
              'Un portrait de Wina',
              'Un portrait de Wina',
              'Un souvenir à deux',
              'Un souvenir partagé',
              'Un moment de Wina',
            ][photoIndex]}
            position={[
              x,
              ROOM_FLOOR_Y + room.height * 0.56,
              side * (room.width / 2 - 0.4),
            ]}
            rotationY={side > 0 ? Math.PI : 0}
          />
        ))}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[centerX, floorY + 0.92, side * (room.width / 2 - 0.72)]}
            rotation={[0, side > 0 ? Math.PI : 0, 0]}
          >
            <boxGeometry args={[8.4, 0.09, 0.08]} />
            <meshStandardMaterial
              color={room.accent}
              emissive={room.light}
              emissiveIntensity={0.32}
              metalness={0.22}
            />
          </mesh>
        ))}
      </group>
    )
  }

  if (room.layout === 'night') {
    return <NightInstallation room={room} centerX={centerX} />
  }

  if (room.layout === 'qualities') {
    const labels = [
      'Gentillesse',
      'Sourire',
      'Humour',
      'Humeurs',
      'Tendresse',
      'Douceur',
      'Présence',
      'Parfum',
      'Maturité',
      'Histoires',
    ]
    return (
      <group>
        {Array.from({ length: 10 }, (_, fin) => {
          const height = 1.2 + ((fin * 7) % 5) * 0.38
          return (
            <QualityFin
              key={fin}
              room={room}
              label={labels[fin]}
              height={height}
              position={[
                centerX - 3.6 + fin * 0.8,
                floorY + 1.05 + height / 2,
                room.width / 2 - 0.55,
              ]}
              selected={selectedQuality === fin}
              onSelect={() => onQualitySelect(fin)}
            />
          )
        })}
        <mesh position={[centerX, floorY + 0.18, room.width / 2 - 0.75]}>
          <boxGeometry args={[8.6, 0.14, 0.7]} />
          <meshStandardMaterial color="#382d2a" roughness={0.7} />
        </mesh>
      </group>
    )
  }

  if (room.layout === 'intimacy') {
    const nicheZ = -room.width / 2 + 0.48
    return (
      <group position={[centerX + 0.5, floorY + 2.65, nicheZ]}>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[5.2, 4.8, 0.18]} />
          <meshStandardMaterial color="#31272a" roughness={0.92} />
        </mesh>
        {[-2.65, 2.65].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.18, 5.15, 0.34]} />
            <meshStandardMaterial color={room.accent} metalness={0.3} roughness={0.52} />
          </mesh>
        ))}
        {[2.48, -2.48].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[5.45, 0.18, 0.34]} />
            <meshStandardMaterial color={room.accent} metalness={0.3} roughness={0.52} />
          </mesh>
        ))}
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[3.8, 3.3, 0.05]} />
          <meshStandardMaterial
            color="#4b3b38"
            emissive={room.light}
            emissiveIntensity={0.08}
            roughness={0.82}
          />
        </mesh>
      </group>
    )
  }

  return (
    <LetterExhibit
      roomIndex={index}
      routePosition={routePosition}
      portraitTexture={textures[0]}
      letterRevealed={letterRevealed}
      onRevealLetter={onRevealLetter}
    />
  )
}

function WallPhotograph({
  texture,
  caption,
  frameAccent,
  lightColor,
  position,
  rotationY,
  size,
}: {
  texture: Texture
  caption: string
  frameAccent: string
  lightColor: string
  position: [number, number, number]
  rotationY: number
  size?: [number, number]
}) {
  const image = texture.image as HTMLImageElement | HTMLCanvasElement
  const imageWidth = image instanceof HTMLImageElement ? image.naturalWidth || image.width : image.width
  const imageHeight = image instanceof HTMLImageElement ? image.naturalHeight || image.height : image.height
  const aspect = imageWidth > 0 && imageHeight > 0 ? imageWidth / imageHeight : 0.75
  const maxWidth = size?.[0] ?? 2.45
  const maxHeight = size?.[1] ?? 3.25
  const width = Math.min(maxWidth, maxHeight * aspect)
  const height = width / aspect

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.09]}>
        <boxGeometry args={[width + 0.38, height + 0.48, 0.14]} />
        <meshStandardMaterial color="#51483e" metalness={0.48} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0, -0.005]}>
        <boxGeometry args={[width + 0.2, height + 0.28, 0.035]} />
        <meshStandardMaterial color={frameAccent} metalness={0.48} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[width + 0.14, height + 0.16]} />
        <meshBasicMaterial color="#171513" />
      </mesh>
      <mesh position={[0, 0, 0.018]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.036]}>
        <planeGeometry args={[width, height]} />
        <meshPhysicalMaterial
          color="#fffaf0"
          transparent
          opacity={0.11}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
          roughness={0.12}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, height / 2 + 0.14, 0.095]}>
        <boxGeometry args={[width * 0.68, 0.055, 0.16]} />
        <meshStandardMaterial color="#a68b60" metalness={0.72} roughness={0.28} />
      </mesh>
      <pointLight
        position={[0, height / 2 + 0.28, 0.26]}
        color={lightColor}
        intensity={1.5}
        distance={4.5}
        decay={2}
      />
      <mesh position={[0, -height / 2 - 0.24, 0.018]}>
        <boxGeometry args={[width + 0.22, 0.32, 0.08]} />
        <meshStandardMaterial color="#342d26" metalness={0.24} roughness={0.62} />
      </mesh>
      <ReliefText
        text={caption}
        size={0.12}
        depth={0.012}
        color="#dfc9a2"
        position={[0, -height / 2 - 0.24, 0.07]}
      />
    </group>
  )
}

function DoorLeaf({
  x,
  floorY,
  side,
  width,
  height,
  room,
  opened,
  onOpen,
}: {
  x: number
  floorY: number
  side: -1 | 1
  width: number
  height: number
  room: MuseumRoom
  opened: RefObject<boolean>
  onOpen: () => void
}) {
  const hinge = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (!hinge.current) return
    const target = opened.current ? -side * Math.PI * 0.48 : 0
    hinge.current.rotation.y = THREE.MathUtils.damp(hinge.current.rotation.y, target, 3.2, delta)
  })

  return (
    <group ref={hinge} position={[x, floorY, side * width]}>
      <mesh
        position={[0, height / 2, -side * width / 2]}
        onClick={(event) => {
          event.stopPropagation()
          onOpen()
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <boxGeometry args={[0.16, height, width]} />
        <meshStandardMaterial
          color={room.wall}
          roughness={0.58}
          metalness={0.12}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0.095, height / 2, -side * width / 2]}>
        <boxGeometry args={[0.035, height * 0.82, 0.07]} />
        <meshStandardMaterial color={room.accent} metalness={0.65} roughness={0.28} />
      </mesh>
      <mesh position={[0.105, height * 0.49, -side * width * 0.78]}>
        <sphereGeometry args={[0.065, 12, 12]} />
        <meshStandardMaterial color="#d6b77d" metalness={0.75} roughness={0.24} />
      </mesh>
    </group>
  )
}

function Doorway({
  index,
  routePosition,
  onAdvance,
}: {
  index: number
  routePosition: RefObject<number>
  onAdvance: (chapterIndex: number) => void
}) {
  const timer = useRef<number | null>(null)
  const clicked = useRef(false)
  const opened = useRef(false)
  const nextIndex = index + 1
  const previousRoom = museumRooms[Math.max(index, 0)]
  const nextRoom = museumRooms[Math.min(nextIndex, museumRooms.length - 1)]
  const wallWidth = Math.min(previousRoom.width, nextRoom.width)
  const wallHeight = Math.min(previousRoom.height, nextRoom.height)
  const floorY = ROOM_FLOOR_Y
  const x = (index + 1) * ROOM_LENGTH
  const isEntrance = index < 0
  const passageWidth = isEntrance ? 6.2 : openingWidth
  const passageHeight = isEntrance ? 4.8 : doorHeight
  const sideWidth = (wallWidth - passageWidth) / 2
  const wallMaterial = <meshStandardMaterial color={previousRoom.wall} roughness={0.84} />
  useFrame(() => {
    opened.current = index < 0 || clicked.current || routePosition.current >= index + 0.76
  })

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    document.body.style.cursor = 'auto'
  }, [])

  function openDoor() {
    if (clicked.current || timer.current !== null) return
    clicked.current = true
    timer.current = window.setTimeout(() => {
      onAdvance(nextIndex)
      timer.current = null
    }, 560)
  }

  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[x, floorY + wallHeight / 2, side * (passageWidth / 2 + sideWidth / 2)]}>
          <boxGeometry args={[0.34, wallHeight, sideWidth]} />
          {wallMaterial}
        </mesh>
      ))}
      <mesh position={[x, floorY + passageHeight + (wallHeight - passageHeight) / 2, 0]}>
        <boxGeometry args={[0.34, wallHeight - passageHeight, passageWidth]} />
        {wallMaterial}
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`jamb-${side}`} position={[x, floorY + passageHeight / 2, side * (passageWidth / 2 + 0.12)]}>
          <boxGeometry args={[0.48, passageHeight + 0.18, 0.24]} />
          <meshStandardMaterial color={nextRoom.accent} metalness={0.3} roughness={0.46} />
        </mesh>
      ))}
      <mesh position={[x, floorY + passageHeight + 0.16, 0]}>
        <boxGeometry args={[0.5, 0.32, passageWidth + 0.46]} />
        <meshStandardMaterial
          color={nextRoom.accent}
          emissive={nextRoom.light}
          emissiveIntensity={0.19}
          metalness={0.22}
          roughness={0.5}
        />
      </mesh>
      {([-1, 1] as const).map((side) => (
        <DoorLeaf
          key={side}
          x={x}
          floorY={floorY}
          side={side}
          width={passageWidth / 2}
          height={passageHeight}
          room={nextRoom}
          opened={opened}
          onOpen={openDoor}
        />
      ))}
      <mesh position={[x, floorY + 0.035, 0]}>
        <boxGeometry args={[0.72, 0.07, passageWidth + 0.3]} />
        <meshStandardMaterial color={nextRoom.accent} metalness={0.42} roughness={0.34} />
      </mesh>
      {index >= 0 && (
        <>
          {[-1, 1].map((offset) => (
            <group key={offset} position={[x + offset * 2.15, 0, 0]}>
              {[-1, 1].map((side) => (
                <mesh
                  key={side}
                  position={[0, floorY + passageHeight / 2, side * (passageWidth / 2 + 0.12)]}
                >
                  <boxGeometry args={[0.12, passageHeight, 0.12]} />
                  <meshStandardMaterial color={nextRoom.accent} metalness={0.28} roughness={0.48} />
                </mesh>
              ))}
              <mesh position={[0, floorY + passageHeight + 0.06, 0]}>
                <boxGeometry args={[0.12, 0.12, passageWidth + 0.36]} />
                <meshStandardMaterial color={nextRoom.accent} metalness={0.28} roughness={0.48} />
              </mesh>
            </group>
          ))}
          <ReliefText
            text={nextRoom.inscription}
            size={0.13}
            depth={0.015}
            color={nextRoom.accent}
            position={[x - 0.2, floorY + passageHeight + 0.16, 0]}
            rotation={[0, -Math.PI / 2, 0]}
          />
        </>
      )}
    </group>
  )
}

export function MuseumArchitecture({
  routePosition,
  textures,
  galleryMaterials,
  galleryChair,
  onAdvance,
  letterRevealed,
  onRevealLetter,
  selectedQuality,
  onQualitySelect,
}: {
  routePosition: RefObject<number>
  textures: Texture[]
  galleryMaterials: GalleryMaterials
  galleryChair: THREE.Object3D
  onAdvance: (chapterIndex: number) => void
  letterRevealed: boolean
  onRevealLetter: () => void
  selectedQuality: number | null
  onQualitySelect: (index: number) => void
}) {
  return (
    <group>
      {museumRooms.map((room, index) => (
        <RoomShell
          key={room.chapter}
          room={room}
          index={index}
          routePosition={routePosition}
          textures={textures}
          galleryMaterials={galleryMaterials}
          galleryChair={galleryChair}
          onRevealLetter={onRevealLetter}
          letterRevealed={letterRevealed}
          selectedQuality={selectedQuality}
          onQualitySelect={onQualitySelect}
        />
      ))}
      {Array.from({ length: museumRooms.length }, (_, doorIndex) => (
        <Doorway
          key={doorIndex}
          index={doorIndex - 1}
          routePosition={routePosition}
          onAdvance={onAdvance}
        />
      ))}
    </group>
  )
}

export { photoPaths }
