import { museumAudiovisual, useMuseumAudiovisual } from '../audio/museumAudiovisual'

export function MuseumAudioControls() {
  const av = useMuseumAudiovisual()
  const room = av.activeRoom

  const isPlaying = av.status === 'playing'
  const isBlocked = av.status === 'blocked'
  const hasActiveRoom = room !== null

  return (
    <aside className="audio-player" aria-label="Contrôle audiovisuel des salles">
      {isBlocked && (
        <button
          type="button"
          className="audio-unlock-pill"
          onClick={() => museumAudiovisual.unlockFromUserGesture()}
        >
          Activer le son de la salle
        </button>
      )}

      <div className="audio-pill-shell">
        <div className="audio-room-status">
          <span
            className={`audio-dot${isPlaying ? ' live' : ''}${isBlocked ? ' blocked' : ''}`}
            aria-hidden="true"
          />
          <span className="audio-status-text">
            {room
              ? `Salle ${room.roomNumber} · ${
                  isPlaying
                    ? 'En lecture'
                    : isBlocked
                      ? 'Son bloqué'
                      : av.status === 'loading'
                        ? 'Chargement…'
                        : av.status === 'error'
                          ? 'Indisponible'
                          : 'En pause'
                }`
              : 'Couloir · En attente d’une salle'}
          </span>
        </div>

        <button
          type="button"
          className="audio-icon-btn"
          disabled={!hasActiveRoom}
          onClick={() => void museumAudiovisual.togglePlayPause()}
          aria-pressed={isPlaying}
          title={isPlaying ? 'Mettre en pause l’installation' : 'Lire l’installation'}
          aria-label={isPlaying ? 'Pause' : 'Lecture'}
        >
          {isPlaying ? '⏸' : '▶'}
        </button>

        <button
          type="button"
          className="audio-icon-btn"
          disabled={!hasActiveRoom}
          onClick={() => void museumAudiovisual.restartActiveRoom()}
          title="Relancer la vidéo depuis le début"
          aria-label="Relancer la vidéo"
        >
          ↺
        </button>

        <button
          type="button"
          className="audio-icon-btn"
          onClick={() => museumAudiovisual.toggleMute()}
          aria-pressed={av.muted}
          title={av.muted ? 'Rétablir le son' : 'Couper le son'}
          aria-label={av.muted ? 'Rétablir le son' : 'Couper le son'}
        >
          {av.muted || av.volume === 0 ? '🔇' : '🔊'}
        </button>

        <label className="volume-control">
          <span className="sr-only">Volume global</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={av.muted ? 0 : av.volume}
            onChange={(event) => museumAudiovisual.setVolume(Number(event.target.value))}
            aria-label="Volume global"
          />
        </label>
      </div>
    </aside>
  )
}
