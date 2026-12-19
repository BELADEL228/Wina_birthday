import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MuseumAudioControls } from './components/MuseumAudioControls'
import { museumAudiovisual } from './audio/museumAudiovisual'
import { RevealPortrait } from './components/RevealPortrait'
import { SharePanel } from './components/SharePanel'
import { MemoryGallery } from './components/MemoryGallery'
import { LetterReadingPanel } from './components/LetterReadingPanel'
import { LoadingTypewriterWrapper } from './components/LoadingTypewriterWrapper'
import { memories, qualities, type ChapterId } from './data/content'
import { galleryChairPath, galleryTexturePaths } from './components/world/museumAssets'
import { InspectedPhotoModal, SphereVideoPlayerModal } from './components/SphereMediaModals'
import type { MuseumMediaDescriptor } from './data/extendedMedia'
import { resolveMediaUrl } from './data/mediaUrls'
import { DOOR_GATES, type DoorKey, type MuseumZoneInfo } from './components/world/museumPath'
import type { GalleryInspectionItem } from './components/world/wings/GalleryWing'

gsap.registerPlugin(ScrollTrigger)

const World = lazy(async () => {
  const module = await import('./components/World')
  return { default: module.World }
})

const chapters: Array<{ id: ChapterId; number: string; title: string }> = [
  { id: 'six-years', number: 'I', title: 'Six Years, One Story' },
  { id: 'little-moments', number: 'II', title: 'The Little Moments' },
  { id: 'twenty-one', number: 'III', title: '21:00' },
  { id: 'qualities', number: 'IV', title: 'The Way I Love You' },
  { id: 'my-person', number: 'V', title: 'My Person' },
  { id: 'for-wina', number: 'VI', title: 'For You, Wina' },
]

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

class WorldErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.hasError ? null : this.props.children
  }
}

export default function App() {
  const [active, setActive] = useState<ChapterId>('six-years')
  const [webGL, setWebGL] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [qualityIndex, setQualityIndex] = useState<number | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [entering, setEntering] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [letterRevealed, setLetterRevealed] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const [coverSnapOnOpen, setCoverSnapOnOpen] = useState(true)
  const [doorOpenSignal, setDoorOpenSignal] = useState<{ key: DoorKey; seq: number } | null>(null)
  const [inVideoAnnex, setInVideoAnnex] = useState(false)
  const [inExtendedSphere, setInExtendedSphere] = useState(false)
  const [inspectedPhoto, setInspectedPhoto] = useState<GalleryInspectionItem | null>(null)
  const [inspectedSphereVideo, setInspectedSphereVideo] = useState<MuseumMediaDescriptor | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [wrapperDone, setWrapperDone] = useState(false)
  const [museumZone, setMuseumZone] = useState<MuseumZoneInfo>({
    code: 'ZONE 0 · PARVIS D’ENTRÉE',
    title: 'Seuil du Musée Privé',
    hint: 'Touchez la porte pivotante ou faites défiler',
    pendingDoor: 'entrance',
    doorLabel: 'Ouvrir la porte d’entrée',
  })
  const mainRef = useRef<HTMLElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const routePositionRef = useRef(0)
  const holdWalkDirRef = useRef<-1 | 0 | 1>(0)
  const holdStartRef = useRef(0)

  useEffect(() => {
    const hasWebGL = supportsWebGL()
    setWebGL(hasWebGL)
    // Warm up the 3D World bundle and the 8 architectural textures while visitor views welcome screen
    void import('./components/World')
    if (hasWebGL) {
      galleryTexturePaths.forEach((src) => {
        const img = new Image()
        img.decoding = 'async'
        img.src = src
      })
      void fetch(galleryChairPath).catch(() => {})
    }
  }, [])
  useEffect(() => {
    if (!loaded || sceneReady) return
    const fallback = window.setTimeout(() => setSceneReady(true), 8000)
    return () => window.clearTimeout(fallback)
  }, [loaded, sceneReady])
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(preference.matches)
    const updatePreference = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])
  useEffect(() => {
    if (!loaded || !mainRef.current) return

    const sections = Array.from(mainRef.current.querySelectorAll<HTMLElement>('.chapter'))
    let cachedStarts = sections.map((section) => section.getBoundingClientRect().top + window.scrollY)
    let cachedLastDist = Math.max(1, sections[sections.length - 1].scrollHeight - window.innerHeight)
    let lastWidth = window.innerWidth

    const measureSections = () => {
      cachedStarts = sections.map((section) => section.getBoundingClientRect().top + window.scrollY)
      cachedLastDist = Math.max(1, sections[sections.length - 1].scrollHeight - window.innerHeight)
    }

    const updateRoutePosition = () => {
      const scrollY = window.scrollY
      let index = 0
      for (let candidate = 1; candidate < cachedStarts.length; candidate += 1) {
        if (scrollY < cachedStarts[candidate]) break
        index = candidate
      }

      const distance =
        index < sections.length - 1
          ? Math.max(1, cachedStarts[index + 1] - cachedStarts[index])
          : cachedLastDist
      const progress = Math.max(0, Math.min(1, (scrollY - cachedStarts[index]) / distance))
      routePositionRef.current = index + progress
      const currentChapter = sections[index]?.dataset.chapter as ChapterId | undefined
      if (currentChapter) setActive(currentChapter)
    }

    const handleResize = () => {
      // Ignore height-only resizes caused by mobile browser URL bar collapsing while scrolling
      if (Math.abs(window.innerWidth - lastWidth) > 2) {
        lastWidth = window.innerWidth
        measureSections()
      }
      updateRoutePosition()
    }

    measureSections()
    window.addEventListener('scroll', updateRoutePosition, { passive: true })
    window.addEventListener('resize', handleResize)
    updateRoutePosition()

    return () => {
      window.removeEventListener('scroll', updateRoutePosition)
      window.removeEventListener('resize', handleResize)
    }
  }, [loaded])

  useEffect(() => {
    if (!loaded) return
    let raf = 0
    let lastTime = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      if (holdWalkDirRef.current !== 0 && now - holdStartRef.current > 160) {
        window.scrollBy({ top: holdWalkDirRef.current * 440 * dt, behavior: 'auto' })
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [loaded])

  useEffect(() => {
    if (!loaded || !mainRef.current || reducedMotion) return
    const context = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('.chapter')
      sections.forEach((section) => {
        const content = section.querySelector<HTMLElement>('.chapter-content')
        const revealables = section.querySelectorAll<HTMLElement>('.memory-card, .gallery-card, .quality')
        if (content) {
          gsap.fromTo(
            content,
            { y: 38, autoAlpha: 0.3 },
            {
              y: 0,
              autoAlpha: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top 88%',
                end: 'top 34%',
                scrub: 0.8,
              },
            },
          )
        }

        if (revealables.length > 0) {
          gsap.fromTo(
            revealables,
            { y: 28, autoAlpha: 0.35 },
            {
              y: 0,
              autoAlpha: 1,
              stagger: 0.04,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top 75%',
                end: 'top 25%',
                scrub: 0.6,
              },
            },
          )
        }

      })
    }, mainRef)
    return () => context.revert()
  }, [loaded, reducedMotion])

  useEffect(() => {
    document.documentElement.dataset.chapter = active
  }, [active])

  const chapterNumber = useMemo(
    () => chapters.findIndex((chapter) => chapter.id === active) + 1,
    [active],
  )

  function enter() {
    if (entering) return
    museumAudiovisual.unlockFromUserGesture()
    setEntering(true)
    const intro = introRef.current
    if (!intro || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLoaded(true)
      return
    }
    gsap.to(intro, {
      autoAlpha: 0,
      scale: 1.035,
      filter: 'blur(8px)',
      duration: 0.8,
      ease: 'power2.inOut',
      onComplete: () => {
        setLoaded(true)
        document.getElementById('six-years')?.scrollIntoView({ behavior: 'smooth' })
      },
    })
  }

  function navigate(id: ChapterId) {
    setMenuOpen(false)
    setInVideoAnnex(false)
    setInExtendedSphere(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  function openExtendedSphereFromMenu() {
    setMenuOpen(false)
    setInVideoAnnex(false)
    setInExtendedSphere(true)
    if (mainRef.current) {
      const sections = Array.from(mainRef.current.querySelectorAll<HTMLElement>('.chapter'))
      const starts = sections.map((s) => s.getBoundingClientRect().top + window.scrollY)
      if (starts.length > 2) {
        const y = starts[1] + (starts[2] - starts[1]) * 0.76
        window.scrollTo({ top: y, behavior: 'auto' })
      }
    }
  }

  function toggleQuality(index: number) {
    setQualityIndex((current) => current === index ? null : index)
  }

  function advanceDoor(chapterIndex: number) {
    const chapter = chapters[chapterIndex]
    if (chapter) navigate(chapter.id)
  }

  function revealLetter(withCoverSnap = true) {
    setLetterRevealed(true)
    setCoverSnapOnOpen(withCoverSnap)
    setLetterOpen(true)
  }

  function stepMuseumProgress(target: number) {
    if (!mainRef.current) return
    setInVideoAnnex(false)
    setInExtendedSphere(false)
    const sections = Array.from(mainRef.current.querySelectorAll<HTMLElement>('.chapter'))
    const clamped = Math.max(0, Math.min(6, target))
    const idx = Math.min(sections.length - 1, Math.floor(clamped))
    const frac = clamped - idx
    const starts = sections.map((s) => s.getBoundingClientRect().top + window.scrollY)
    const dist =
      idx < sections.length - 1
        ? starts[idx + 1] - starts[idx]
        : Math.max(1, sections[idx].scrollHeight - window.innerHeight)
    window.scrollTo({ top: starts[idx] + dist * frac, behavior: 'smooth' })
  }

  function openPendingDoor(key: DoorKey) {
    setDoorOpenSignal((prev) => ({ key, seq: (prev?.seq ?? 0) + 1 }))
    const gate = DOOR_GATES.find((g) => g.key === key)
    if (gate && routePositionRef.current < gate.holdT + 0.12) {
      stepMuseumProgress(gate.holdT + 0.14)
    }
  }

  return (
    <>
      {!loaded && (
        <div ref={introRef} className="loading-screen" role="dialog" aria-modal="true" aria-label="Introduction">
          <div className="intro-photo-wrap" aria-hidden="true">
            <img className="intro-photo" src={resolveMediaUrl('photos/wina/wina-portrait-02.jpg')} alt="" />
          </div>
          <div className="loading-mark" aria-hidden="true">W</div>
          <p className="intro-title">WINA: BEYOND WORDS</p>
          <button type="button" onClick={enter} disabled={entering}>
            {entering ? 'L’histoire s’éveille…' : 'Commencer la visite'}
          </button>
          <span className="loading-hint">Active l’expérience audiovisuelle de chaque salle</span>
        </div>
      )}

      {(entering || loaded) && webGL && !reducedMotion && (
        <div className="world-shell">
          <WorldErrorBoundary onError={() => setWebGL(false)}>
            <Suspense fallback={null}>
              <World
                routePosition={routePositionRef}
                letterRevealed={letterRevealed}
                onAdvance={advanceDoor}
                onRevealLetter={() => revealLetter(false)}
                selectedQuality={qualityIndex}
                onQualitySelect={toggleQuality}
                onStepProgress={stepMuseumProgress}
                onZoneChange={setMuseumZone}
                doorOpenSignal={doorOpenSignal}
                inVideoAnnex={inVideoAnnex}
                onToggleVideoAnnex={(open) => {
                  setInExtendedSphere(false)
                  setInVideoAnnex(open)
                }}
                inExtendedSphere={inExtendedSphere}
                onToggleExtendedSphere={(open) => {
                  setInVideoAnnex(false)
                  setInExtendedSphere(open)
                }}
                spherePaused={Boolean(inspectedPhoto || inspectedSphereVideo || archiveOpen)}
                onInspectPhoto={(item) => setInspectedPhoto(item)}
                onSelectSphereVideo={(item) => setInspectedSphereVideo(item)}
                onOpenArchiveModal={() => setArchiveOpen(true)}
                onSceneReady={() => setSceneReady(true)}
              />
            </Suspense>
          </WorldErrorBoundary>
        </div>
      )}
      {loaded && webGL && !reducedMotion && !wrapperDone && (
        <LoadingTypewriterWrapper
          sceneReady={sceneReady}
          onFinished={() => setWrapperDone(true)}
        />
      )}
      {(!webGL || reducedMotion) && <div className="world-fallback" aria-hidden="true" />}
      {loaded && webGL && !reducedMotion && (
        <div className="museum-wayfinding" aria-live="polite">
          <div className="wayfinding-copy">
            <span>{museumZone.code}</span>
            <strong>{museumZone.title}</strong>
            <small>{museumZone.hint}</small>
          </div>
          <div className="wayfinding-actions">
            <button
              type="button"
              className="wayfinding-btn"
              onPointerDown={() => {
                holdStartRef.current = performance.now()
                holdWalkDirRef.current = -1
              }}
              onPointerUp={() => {
                const wasTap = performance.now() - holdStartRef.current <= 160
                holdWalkDirRef.current = 0
                if (wasTap) stepMuseumProgress(Math.max(0, routePositionRef.current - 0.18))
              }}
              onPointerLeave={() => {
                holdWalkDirRef.current = 0
              }}
              onPointerCancel={() => {
                holdWalkDirRef.current = 0
              }}
              onClick={(e) => {
                if (e.detail === 0) stepMuseumProgress(Math.max(0, routePositionRef.current - 0.18))
              }}
              aria-label="Reculer dans le musée (maintenir ou toucher)"
            >
              ←
            </button>
            {museumZone.inExtendedSphere ? (
              <>
                <button
                  type="button"
                  className="wayfinding-btn primary"
                  onClick={() => {
                    setInExtendedSphere(false)
                    if (routePositionRef.current >= 1.65 && routePositionRef.current < 1.91) {
                      stepMuseumProgress(1.96)
                    }
                  }}
                >
                  Poursuivre →
                </button>
                <button
                  type="button"
                  className="wayfinding-btn"
                  onClick={() => {
                    setInExtendedSphere(false)
                    setInVideoAnnex(true)
                  }}
                >
                  Annexe
                </button>
              </>
            ) : museumZone.inVideoAnnex ? (
              <>
                <button
                  type="button"
                  className="wayfinding-btn primary"
                  onClick={() => {
                    setInVideoAnnex(false)
                    setInExtendedSphere(true)
                  }}
                >
                  Galerie Sphérique
                </button>
                <button
                  type="button"
                  className="wayfinding-btn"
                  onClick={() => setArchiveOpen(true)}
                >
                  Vidéos & Archive
                </button>
                <button
                  type="button"
                  className="wayfinding-btn"
                  onClick={() => setInVideoAnnex(false)}
                >
                  Galerie
                </button>
              </>
            ) : museumZone.pendingDoor ? (
              <button
                type="button"
                className="wayfinding-btn primary"
                onClick={() => openPendingDoor(museumZone.pendingDoor!)}
              >
                {museumZone.doorLabel ?? 'Ouvrir la porte'}
              </button>
            ) : museumZone.atFinale ? (
              <button
                type="button"
                className="wayfinding-btn primary"
                onClick={() => revealLetter(true)}
              >
                Lire la lettre
              </button>
            ) : (
              <>
                {museumZone.inGallery && (
                  <>
                    <button
                      type="button"
                      className="wayfinding-btn primary"
                      onClick={() => {
                        setInVideoAnnex(false)
                        setInExtendedSphere(true)
                      }}
                    >
                      Sphère 360°
                    </button>
                    <button
                      type="button"
                      className="wayfinding-btn"
                      onClick={() => setInVideoAnnex(true)}
                    >
                      Annexe
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="wayfinding-btn primary"
                  onPointerDown={() => {
                    holdStartRef.current = performance.now()
                    holdWalkDirRef.current = 1
                  }}
                  onPointerUp={() => {
                    const wasTap = performance.now() - holdStartRef.current <= 160
                    holdWalkDirRef.current = 0
                    if (wasTap) stepMuseumProgress(Math.min(6, routePositionRef.current + 0.18))
                  }}
                  onPointerLeave={() => {
                    holdWalkDirRef.current = 0
                  }}
                  onPointerCancel={() => {
                    holdWalkDirRef.current = 0
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) stepMuseumProgress(Math.min(6, routePositionRef.current + 0.18))
                  }}
                  title="Touchez pour avancer d’un pas ou maintenez pour marcher"
                >
                  Avancer →
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <header className="topbar">
        <button
          type="button"
          className="menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="chapter-menu"
        >
          <span className="menu-index">0{chapterNumber}</span>
          <span>Sommaire</span>
        </button>
        <nav id="chapter-menu" className={menuOpen ? 'chapter-menu open' : 'chapter-menu'} aria-label="Chapitres">
          {chapters.map((chapter) => (
            <button type="button" key={chapter.id} onClick={() => navigate(chapter.id)}>
              <span>{chapter.number}</span>
              {chapter.title}
            </button>
          ))}
          <button type="button" onClick={openExtendedSphereFromMenu}>
            <span>II+</span>
            Galerie Sphérique 360°
          </button>
        </nav>
      </header>

      <SharePanel />

      <main
        ref={mainRef}
        data-active-chapter={active}
        className={[
          loaded && webGL && !reducedMotion && 'museum-immersive',
          letterRevealed && 'letter-revealed',
        ].filter(Boolean).join(' ') || undefined}
      >
        <section id="six-years" data-chapter="six-years" className="chapter chapter-six-years">
          <div className="chapter-content chapter-one-content">
            <p className="eyebrow">Chapter I · Six ans</p>
            <h1>Six Years,<br /><em>One Story</em></h1>
            <p className="lead">
              Certaines personnes entrent dans nos vies sans qu’on sache encore quelle place elles finiront par y occuper.
              Six ans plus tard, je mesure la beauté du chemin parcouru.
            </p>
            <div className="signature">Some feelings deserve more than words.</div>
          </div>
        </section>

        <section id="little-moments" data-chapter="little-moments" className="chapter chapter-moments">
          <div className="chapter-content wide">
            <p className="eyebrow">Chapter II · Nos moments</p>
            <h2>The Little Moments</h2>
            <div className="memory-grid" aria-label="Moments importants">
              {memories.map((memory, index) => (
                <article className="memory-card" key={memory.id}>
                  <p className="memory-index">{String(index + 1).padStart(2, '0')} · SOUVENIR</p>
                  <h3>{memory.title}</h3>
                  <p>{memory.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="twenty-one" data-chapter="twenty-one" className="chapter chapter-night">
          <div className="chapter-content night-copy">
            <p className="eyebrow">Chapter III · 21:00</p>
            <h2>Le temps semblait<br /><em>avoir oublié d’avancer</em></h2>
            <p>
              Assis ensemble jusqu’à 21 heures, à parler de tout et de rien.
              Ce n’était peut-être rien d’extraordinaire pour quelqu’un d’autre.
              Pour moi, c’est devenu un souvenir précieux.
            </p>
          </div>
        </section>

        <section id="qualities" data-chapter="qualities" className="chapter chapter-qualities">
          <div className="chapter-content wide">
            <p className="eyebrow">Chapter IV · Ce que j’aime</p>
            <h2>The Way I Love You</h2>
            <p className="qualities-intro">Toutes ces petites attentions, ce mélange de sérieux et de rires d’enfant qui font que tu es toi.</p>
            <div className="qualities-list">
              {qualities.map(([id, label], index) => (
                <button
                  type="button"
                  className={qualityIndex === index ? 'quality active' : 'quality'}
                  key={id}
                  onClick={() => toggleQuality(index)}
                  aria-pressed={qualityIndex === index}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="my-person" data-chapter="my-person" className="chapter chapter-person">
          <div className="chapter-content person-copy">
            <p className="eyebrow">Chapter V · Qui tu es</p>
            <h2>My Person</h2>
            <p>
              Tu es celle qui réfléchit beaucoup, qui aime profondément sa famille et déteste décevoir — tout en gardant intacte cette petite fille spontanée qui aime rire et profiter des choses simples.
            </p>
            <blockquote>
              « Tu as aussi le droit de choisir pour toi, et de protéger tes propres rêves. »
            </blockquote>
          </div>
        </section>

        <section id="for-wina" data-chapter="for-wina" className="chapter chapter-finale">
          <div className="chapter-content letter">
            <p className="eyebrow">Chapter VI · Pour toi</p>
            <h2 className="final-name" aria-label="Wina">WINA</h2>
            <p className="birthday">Happy Birthday, my favorite person.</p>
            {webGL && !reducedMotion ? (
              <button className="letter-open-button" type="button" onClick={() => revealLetter(true)}>
                Lire la lettre complète
              </button>
            ) : (
              <RevealPortrait />
            )}
          </div>
        </section>
      </main>

      {active === 'little-moments' && (
        <details className="memory-archive museum-archive-control">
          <summary>Ouvrir l’archive complète des photos et vidéos</summary>
          <MemoryGallery />
        </details>
      )}
      {active === 'for-wina' && letterRevealed && !letterOpen && (
        <button
          className="letter-reopen-button"
          type="button"
          onClick={() => {
            setCoverSnapOnOpen(false)
            setLetterOpen(true)
          }}
        >
          Relire la lettre
        </button>
      )}
      {letterOpen && (
        <LetterReadingPanel
          playCoverSnap={coverSnapOnOpen}
          onClose={() => setLetterOpen(false)}
        />
      )}
      {inspectedPhoto && (
        <InspectedPhotoModal photo={inspectedPhoto} onClose={() => setInspectedPhoto(null)} />
      )}
      {inspectedSphereVideo && (
        <SphereVideoPlayerModal
          video={inspectedSphereVideo}
          onClose={() => setInspectedSphereVideo(null)}
        />
      )}
      {archiveOpen && (
        <div
          className="museum-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Archive photos et vidéos"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setArchiveOpen(false)
          }}
        >
          <div className="museum-archive-modal">
            <button
              type="button"
              className="museum-modal-close"
              onClick={() => setArchiveOpen(false)}
              aria-label="Fermer l’archive"
            >
              ×
            </button>
            <h3>Archive privée · Photos & Vidéos</h3>
            <MemoryGallery />
          </div>
        </div>
      )}
      {loaded && <MuseumAudioControls />}
      <div className="scroll-progress" aria-hidden="true">
        <span>{chapterNumber}</span>
        <i />
        <span>06</span>
      </div>
    </>
  )
}
