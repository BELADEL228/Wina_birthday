import { useEffect, useState } from 'react'
import { mediaManifest, photoCollections, type MediaItem, type PhotoCollection } from '../data/media'
import { winaUniverseReferences, type UniverseReference } from '../data/winaUniverse'

function UniverseCard({ item }: { item: UniverseReference }) {
  const [imgAvailable, setImgAvailable] = useState(true)

  return (
    <article className="universe-card">
      {imgAvailable ? (
        <div className="universe-media">
          <img
            src={item.imagePath}
            alt={item.title}
            loading="lazy"
            onError={() => setImgAvailable(false)}
          />
        </div>
      ) : (
        <div className="universe-media universe-monogram" aria-hidden="true">
          <span>{item.category}</span>
          <strong>{item.title}</strong>
        </div>
      )}
      <div className="universe-body">
        <span className="universe-cat">{item.category}</span>
        <h4>{item.title}</h4>
        <p className="universe-sub">{item.subtitle}</p>
        <p className="universe-note">{item.note}</p>
        <small className="universe-credit">
          {item.credit} · {item.license}
        </small>
      </div>
    </article>
  )
}

function MediaCard({ item, onOpen }: { item: MediaItem; onOpen: (item: MediaItem) => void }) {
  if (item.type === 'video') {
    return (
      <button className="gallery-card gallery-video" type="button" onClick={() => onOpen(item)}>
        {item.poster ? (
          <img src={item.poster} alt="" loading="lazy" />
        ) : (
          <div className="gallery-video-standby" aria-hidden="true">
            <span>Vidéo</span>
          </div>
        )}
        <span className="video-play" aria-hidden="true">▶</span>
        <span className="gallery-caption">{item.caption}</span>
      </button>
    )
  }

  return (
    <button className="gallery-card" type="button" onClick={() => onOpen(item)}>
      <img src={item.path} alt={item.caption ?? 'Photographie souvenir'} loading="lazy" />
      <span className="gallery-caption">{item.caption}</span>
    </button>
  )
}

export function MemoryGallery() {
  const [collection, setCollection] = useState<PhotoCollection | 'videos' | 'universe'>('friends')
  const [selected, setSelected] = useState<MediaItem | null>(null)
  const items = mediaManifest.filter(
    (item) =>
      item.ready &&
      (collection === 'videos'
        ? item.type === 'video'
        : collection !== 'universe' && item.collection === collection && item.type === 'photo'),
  )

  useEffect(() => {
    if (!selected) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selected])

  return (
    <>
      <div className="gallery-heading">
        <p className="eyebrow">Images & vidéos · Souvenirs vrais</p>
        <h3>Quelques instants<br /><em>à garder près de soi</em></h3>
        <p>Les images apparaissent ici telles qu’elles ont été fournies, sans associer arbitrairement une photo à un événement précis.</p>
      </div>
      <div className="gallery-tabs" role="tablist" aria-label="Collections de souvenirs">
        {photoCollections.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={collection === item.id}
            className={collection === item.id ? 'gallery-tab active' : 'gallery-tab'}
            key={item.id}
            onClick={() => setCollection(item.id)}
          >
            {item.title}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={collection === 'videos'}
          className={collection === 'videos' ? 'gallery-tab active' : 'gallery-tab'}
          onClick={() => setCollection('videos')}
        >
          Vidéos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={collection === 'universe'}
          className={collection === 'universe' ? 'gallery-tab active' : 'gallery-tab'}
          onClick={() => setCollection('universe')}
        >
          Ses Univers
        </button>
      </div>
      {collection === 'universe' ? (
        <div className="universe-grid" role="tabpanel">
          {winaUniverseReferences.map((item) => (
            <UniverseCard item={item} key={item.id} />
          ))}
        </div>
      ) : (
        <div className="gallery-grid" role="tabpanel">
          {items.map((item) => (
            <MediaCard item={item} onOpen={setSelected} key={item.id} />
          ))}
        </div>
      )}

      {selected && (
        <div className="media-viewer-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null)
        }}>
          <section className="media-viewer" role="dialog" aria-modal="true" aria-label={selected.caption ?? 'Souvenir'}>
            <button type="button" className="media-viewer-close" onClick={() => setSelected(null)} aria-label="Fermer">×</button>
            {selected.type === 'video' ? (
              <video src={selected.path} poster={selected.poster} controls autoPlay playsInline preload="none" aria-label={selected.caption} />
            ) : (
              <img src={selected.path} alt={selected.caption ?? 'Photographie souvenir'} />
            )}
            {selected.caption && <p>{selected.caption}</p>}
          </section>
        </div>
      )}
    </>
  )
}
