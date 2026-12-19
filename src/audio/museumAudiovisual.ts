import { useEffect, useState } from 'react'
import * as THREE from 'three'
import {
  detectRoomInstallation,
  ROOM_INSTALLATIONS_BY_ID,
  type RoomInstallationConfig,
  type RoomInstallationId,
} from '../data/roomInstallations'

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'blocked' | 'error'

export interface AudiovisualSnapshot {
  activeRoomId: RoomInstallationId | null
  activeRoom: RoomInstallationConfig | null
  status: PlaybackStatus
  volume: number
  muted: boolean
  unlocked: boolean
  videoReady: boolean
  videoDimensions: { width: number; height: number } | null
}

/**
 * Singleton audiovisual manager that drives one shared HTMLVideoElement + VideoTexture
 * across the entire 3D museum. Using a single reused <video> element guarantees:
 *  - Zero overlapping audio tracks between rooms.
 *  - Minimal memory footprint (only the occupied room's MP4 is loaded at any time).
 *  - Mobile iOS/Android autoplay blessing preserved after the initial visitor gesture.
 */
class MuseumAudiovisualEngine {
  private video: HTMLVideoElement | null = null
  private videoTexture: THREE.VideoTexture | null = null
  private audioCtx: AudioContext | null = null

  private activeRoomId: RoomInstallationId | null = null
  private status: PlaybackStatus = 'idle'
  private volume = 0.75
  private muted = false
  private unlocked = false
  private videoReady = false
  private videoDimensions: { width: number; height: number } | null = null

  private savedPositions = new Map<RoomInstallationId, number>()
  private pendingRestoreTime: number | null = null
  private wasPlayingBeforeSuspend = false
  private activationSeq = 0
  private loadDebounceTimer = 0
  private fadeRaf = 0
  private currentGain = 0

  private listeners = new Set<() => void>()

  private ensureVideoElement(): HTMLVideoElement | null {
    if (typeof document === 'undefined') return null
    if (this.video) return this.video

    const el = document.createElement('video')
    el.playsInline = true
    el.setAttribute('playsinline', '')
    el.setAttribute('webkit-playsinline', '')
    el.preload = 'metadata'
    el.crossOrigin = 'anonymous'
    el.muted = false
    el.volume = 0

    el.addEventListener('loadedmetadata', () => {
      if (!this.activeRoomId) return
      this.videoDimensions =
        el.videoWidth > 0 && el.videoHeight > 0
          ? { width: el.videoWidth, height: el.videoHeight }
          : null
      if (this.pendingRestoreTime !== null && Number.isFinite(el.duration) && el.duration > 1) {
        el.currentTime = Math.min(this.pendingRestoreTime, el.duration - 0.35)
        this.pendingRestoreTime = null
      }
      this.emit()
    })

    el.addEventListener('canplay', () => {
      if (!this.activeRoomId) return
      this.videoReady = true
      this.emit()
    })

    el.addEventListener('playing', () => {
      if (!this.activeRoomId) return
      this.videoReady = true
      this.status = 'playing'
      this.rampVolumeToTarget()
      this.emit()
    })

    el.addEventListener('pause', () => {
      if (!this.activeRoomId) return
      if (this.status === 'playing' || this.status === 'loading') {
        this.status = 'paused'
        this.emit()
      }
    })

    el.addEventListener('error', () => {
      if (!this.activeRoomId) return
      this.videoReady = false
      this.status = 'error'
      this.emit()
    })

    this.video = el
    const tex = new THREE.VideoTexture(el)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    this.videoTexture = tex

    return el
  }

  private emit() {
    this.listeners.forEach((cb) => cb())
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): AudiovisualSnapshot {
    return {
      activeRoomId: this.activeRoomId,
      activeRoom: this.activeRoomId ? ROOM_INSTALLATIONS_BY_ID[this.activeRoomId] : null,
      status: this.status,
      volume: this.volume,
      muted: this.muted,
      unlocked: this.unlocked,
      videoReady: this.videoReady,
      videoDimensions: this.videoDimensions,
    }
  }

  getVideoTexture(): THREE.VideoTexture | null {
    return this.videoTexture
  }

  /**
   * Called synchronously during an explicit user gesture (e.g., "Commencer la visite"
   * or clicking the discrete unlock button) to satisfy browser autoplay rules.
   */
  unlockFromUserGesture(): void {
    this.unlocked = true
    const video = this.ensureVideoElement()

    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtor) {
        if (!this.audioCtx) this.audioCtx = new AudioCtor()
        if (this.audioCtx.state === 'suspended') {
          void this.audioCtx.resume()
        }
      }
    } catch {
      // Non-fatal; primary media playback relies on the singleton HTMLVideoElement below.
    }

    if (video) {
      video.muted = this.muted
      if (this.activeRoomId) {
        void this.playActiveVideo(this.activationSeq)
      } else {
        // Bless this exact <video> element inside the click handler on iOS/Android
        try {
          const p = video.play()
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (!this.activeRoomId) video.pause()
            }).catch(() => {
              // Empty src on priming can reject; the gesture blessing still takes effect.
            })
          }
        } catch {
          // Ignore synchronous priming exception when src is not set yet.
        }
      }
    }
    this.emit()
  }

  /**
   * Called inside R3F useFrame on each frame using the real 3D camera world position.
   */
  updateCameraPosition(cameraPos: THREE.Vector3): void {
    const nextId = detectRoomInstallation(cameraPos, this.activeRoomId)
    if (nextId !== this.activeRoomId) {
      this.transitionToRoom(nextId)
    }
  }

  private transitionToRoom(nextRoomId: RoomInstallationId | null): void {
    const seq = ++this.activationSeq
    window.cancelAnimationFrame(this.fadeRaf)
    window.clearTimeout(this.loadDebounceTimer)

    const video = this.ensureVideoElement()
    const prevId = this.activeRoomId

    if (prevId && video) {
      const prevConfig = ROOM_INSTALLATIONS_BY_ID[prevId]
      if (prevConfig?.exitBehavior === 'pause' && video.currentTime > 0.25) {
        this.savedPositions.set(prevId, video.currentTime)
      } else if (prevConfig?.exitBehavior === 'stop') {
        this.savedPositions.delete(prevId)
      }
      video.pause()
      video.volume = 0
      this.currentGain = 0
    }

    this.activeRoomId = nextRoomId
    this.videoReady = false
    this.videoDimensions = null

    if (!nextRoomId || !video) {
      if (video && video.getAttribute('src')) {
        video.removeAttribute('src')
        video.load()
      }
      this.status = 'idle'
      this.emit()
      return
    }

    const room = ROOM_INSTALLATIONS_BY_ID[nextRoomId]
    this.pendingRestoreTime =
      room.exitBehavior === 'pause' ? (this.savedPositions.get(nextRoomId) ?? 0) : 0

    this.status = 'loading'
    this.emit()

    // Short 160ms settle debounce avoids starting & aborting large MP4 network requests while passing through corridors
    this.loadDebounceTimer = window.setTimeout(() => {
      if (seq !== this.activationSeq || !this.video) return
      this.video.loop = room.loop
      this.video.muted = this.muted
      this.video.volume = 0
      this.currentGain = 0
      this.video.src = room.videoPath
      this.video.load()
      void this.playActiveVideo(seq)
    }, 160)
  }

  private async playActiveVideo(seq: number): Promise<void> {
    const video = this.video
    if (!video || !this.activeRoomId) return

    try {
      await video.play()
      if (seq !== this.activationSeq) {
        video.pause()
        return
      }
      this.unlocked = true
      this.status = 'playing'
      this.rampVolumeToTarget()
      this.emit()
    } catch {
      if (seq !== this.activationSeq) return
      // Never pretend the installation is playing when the browser refuses unmuted autoplay.
      video.pause()
      this.status = 'blocked'
      this.emit()
    }
  }

  private getEffectiveTargetVolume(): number {
    if (this.muted || !this.activeRoomId) return 0
    const base = ROOM_INSTALLATIONS_BY_ID[this.activeRoomId]?.baseVolume ?? 0.75
    return THREE.MathUtils.clamp(this.volume * base, 0, 1)
  }

  private rampVolumeToTarget(): void {
    window.cancelAnimationFrame(this.fadeRaf)
    const video = this.video
    if (!video) return

    const step = () => {
      if (!this.video || !this.activeRoomId || this.status !== 'playing') return
      const target = this.getEffectiveTargetVolume()
      this.currentGain = THREE.MathUtils.lerp(this.currentGain, target, 0.14)
      if (Math.abs(this.currentGain - target) < 0.01) {
        this.currentGain = target
        this.video.volume = target
        return
      }
      this.video.volume = this.currentGain
      this.fadeRaf = window.requestAnimationFrame(step)
    }

    this.fadeRaf = window.requestAnimationFrame(step)
  }

  setVolume(nextVolume: number): void {
    this.volume = THREE.MathUtils.clamp(nextVolume, 0, 1)
    if (this.muted && this.volume > 0) this.muted = false
    if (this.video) {
      this.video.muted = this.muted
      this.currentGain = this.getEffectiveTargetVolume()
      this.video.volume = this.currentGain
    }
    this.emit()
  }

  toggleMute(): void {
    this.muted = !this.muted
    if (this.video) {
      this.video.muted = this.muted
      this.currentGain = this.getEffectiveTargetVolume()
      this.video.volume = this.currentGain
    }
    this.emit()
  }

  async togglePlayPause(): Promise<void> {
    const video = this.video
    if (!video || !this.activeRoomId) return
    this.unlocked = true

    if (video.paused || this.status === 'blocked') {
      video.muted = this.muted
      await this.playActiveVideo(this.activationSeq)
    } else {
      video.pause()
      this.status = 'paused'
      this.emit()
    }
  }

  async restartActiveRoom(): Promise<void> {
    const video = this.video
    if (!video || !this.activeRoomId) return
    this.unlocked = true
    this.savedPositions.set(this.activeRoomId, 0)
    video.currentTime = 0
    video.muted = this.muted
    await this.playActiveVideo(this.activationSeq)
  }

  suspendForExternalMedia(): void {
    const video = this.video
    if (!video || !this.activeRoomId) return
    this.wasPlayingBeforeSuspend = this.status === 'playing' && !video.paused
    if (this.wasPlayingBeforeSuspend) {
      video.pause()
      this.status = 'paused'
      this.emit()
    }
  }

  resumeAfterExternalMedia(): void {
    if (!this.wasPlayingBeforeSuspend) return
    this.wasPlayingBeforeSuspend = false
    if (this.video && this.activeRoomId && this.video.paused) {
      void this.playActiveVideo(this.activationSeq)
    }
  }

  stopAll(): void {
    ++this.activationSeq
    window.clearTimeout(this.loadDebounceTimer)
    window.cancelAnimationFrame(this.fadeRaf)
    if (this.video) {
      if (this.activeRoomId && this.video.currentTime > 0.25) {
        this.savedPositions.set(this.activeRoomId, this.video.currentTime)
      }
      this.video.pause()
      this.video.volume = 0
      this.video.removeAttribute('src')
      this.video.load()
    }
    this.currentGain = 0
    this.activeRoomId = null
    this.videoReady = false
    this.status = 'idle'
    this.emit()
  }
}

export const museumAudiovisual = new MuseumAudiovisualEngine()

export function useMuseumAudiovisual(): AudiovisualSnapshot {
  const [snapshot, setSnapshot] = useState<AudiovisualSnapshot>(() =>
    museumAudiovisual.getSnapshot(),
  )

  useEffect(() => {
    setSnapshot(museumAudiovisual.getSnapshot())
    return museumAudiovisual.subscribe(() => {
      setSnapshot(museumAudiovisual.getSnapshot())
    })
  }, [])

  return snapshot
}
