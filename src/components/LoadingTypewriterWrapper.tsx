import { useEffect, useState } from 'react'

const INTRO_LINES = [
  '« Certaines personnes entrent dans nos vies sans qu’on sache encore quelle place elles finiront par y occuper. »',
  'Six années d’histoire, mises en lumière dans un lieu pensé rien que pour toi, Wina.',
]

const STATUS_STEPS = [
  'Préparation des volumes et de la pierre…',
  'Mise en lumière des souvenirs…',
  'Ouverture des portes du musée…',
]

export function LoadingTypewriterWrapper({
  sceneReady,
  onFinished,
}: {
  sceneReady: boolean
  onFinished: () => void
}) {
  const fullText = `${INTRO_LINES[0]}\n\n${INTRO_LINES[1]}`
  const [charIndex, setCharIndex] = useState(0)
  const [minDelayDone, setMinDelayDone] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setMinDelayDone(true), 950)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (charIndex >= fullText.length) return
    const currentChar = fullText[charIndex]
    const delay =
      currentChar === '\n'
        ? 160
        : currentChar === '.' || currentChar === ',' || currentChar === '»'
          ? 48
          : 15
    const timer = window.setTimeout(() => {
      setCharIndex((c) => Math.min(fullText.length, c + 1))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [charIndex, fullText])

  useEffect(() => {
    if (!sceneReady || !minDelayDone || leaving) return
    setLeaving(true)
    const timer = window.setTimeout(onFinished, 450)
    return () => window.clearTimeout(timer)
  }, [leaving, minDelayDone, onFinished, sceneReady])

  const typed = fullText.slice(0, charIndex)
  const [line1 = '', line2 = ''] = typed.split('\n\n')
  const statusIndex = sceneReady ? 2 : charIndex > INTRO_LINES[0].length ? 1 : 0

  return (
    <div
      className={leaving ? 'museum-typewriter-wrapper leaving' : 'museum-typewriter-wrapper'}
      role="status"
      aria-live="polite"
    >
      <div className="typewriter-frame">
        <span className="typewriter-eyebrow">WINA : BEYOND WORDS · PROLOGUE</span>
        <p className="typewriter-quote">
          {line1}
          {charIndex <= INTRO_LINES[0].length && <span className="typewriter-cursor" aria-hidden="true" />}
        </p>
        {line2 && (
          <p className="typewriter-subline">
            {line2}
            {charIndex > INTRO_LINES[0].length && charIndex < fullText.length && (
              <span className="typewriter-cursor" aria-hidden="true" />
            )}
          </p>
        )}
        <div className="typewriter-footer">
          <div className="typewriter-bar">
            <span className={sceneReady ? 'ready' : undefined} />
          </div>
          <small>{STATUS_STEPS[statusIndex]}</small>
        </div>
      </div>
    </div>
  )
}
