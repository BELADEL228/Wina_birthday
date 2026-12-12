import { useEffect, useRef, useState } from 'react'
import { mediaManifest } from '../data/media'

export function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.55)
  const audio = mediaManifest.find((item) => item.type === 'audio')

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  async function toggle() {
    const element = audioRef.current
    if (!element || !audio?.ready) return
    try {
      if (element.paused) {
        await element.play()
        setPlaying(true)
      } else {
        element.pause()
        setPlaying(false)
      }
    } catch {
      setPlaying(false)
    }
  }

  return (
    <aside className="audio-player" aria-label="Contrôle de la musique">
      {audio?.ready && (
        <audio ref={audioRef} src={audio.path} loop onEnded={() => setPlaying(false)} />
      )}
      <button
        type="button"
        className="audio-toggle"
        onClick={toggle}
        aria-pressed={playing}
        disabled={!audio?.ready}
        title={audio?.ready ? 'Lecture ou pause' : 'Aucune piste autorisée fournie'}
      >
        <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
        <span className="audio-label">{audio?.ready ? (playing ? 'Pause' : 'Musique') : 'Musique à fournir'}</span>
      </button>
      {audio?.ready && (
        <label className="volume-control">
          <span>Volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </label>
      )}
    </aside>
  )
}
