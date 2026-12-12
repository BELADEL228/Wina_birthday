import { useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

type CardTheme = 'ivory' | 'obsidian'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function loadSvgAsImage(svg: SVGSVGElement): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  return new Promise((resolve, reject) => {
    const serialized = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(url) })
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Impossible de rasteriser le QR code.'))
    }
    img.src = url
  })
}

export function SharePanel() {
  const [open, setOpen] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('qr'),
  )
  const [url, setUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://wina-beyond-words.app',
  )
  const [cardTheme, setCardTheme] = useState<CardTheme>('ivory')
  const [inviteMessage, setInviteMessage] = useState('Scanne ce code pour découvrir ce qui a été préparé pour toi.')
  const [copied, setCopied] = useState(false)
  const [statusNote, setStatusNote] = useState<string | null>(null)

  const qrRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const trimmedUrl = url.trim() || (typeof window !== 'undefined' ? window.location.origin : 'https://example.com')

  const isLocalHost = useMemo(
    () => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(trimmedUrl),
    [trimmedUrl],
  )

  const hasValidProtocol = useMemo(() => /^https?:\/\//i.test(trimmedUrl), [trimmedUrl])

  function flashStatus(message: string) {
    setStatusNote(message)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setStatusNote(null), 3200)
  }

  async function copyAddress() {
    try {
      await navigator.clipboard?.writeText(trimmedUrl)
      setCopied(true)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 2200)
    } catch {
      flashStatus('Copie manuelle requise sur ce navigateur.')
    }
  }

  function downloadSvg() {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: 'image/svg+xml;charset=utf-8',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'qr-wina-beyond-words.svg'
    link.click()
    URL.revokeObjectURL(link.href)
    flashStatus('QR vectoriel SVG téléchargé.')
  }

  async function downloadQrPng() {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    try {
      const { img, revoke } = await loadSvgAsImage(svg)
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 1200
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        revoke()
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      revoke()

      const pngUrl = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.href = pngUrl
      link.download = 'qr-wina-beyond-words-1200px.png'
      link.click()
      flashStatus('QR HD (1200×1200 px) téléchargé.')
    } catch {
      flashStatus('Impossible d’exporter le PNG.')
    }
  }

  async function downloadPrintableCardPng() {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    try {
      const { img, revoke } = await loadSvgAsImage(svg)
      const W = 1600
      const H = 2240
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        revoke()
        return
      }

      const isIvory = cardTheme === 'ivory'
      ctx.fillStyle = isIvory ? '#f4ede1' : '#171411'
      ctx.fillRect(0, 0, W, H)

      // Outer & inner fine museum gold frames
      ctx.strokeStyle = isIvory ? '#a98552' : '#c9a66f'
      ctx.lineWidth = 4
      ctx.strokeRect(72, 72, W - 144, H - 144)
      ctx.strokeStyle = isIvory ? 'rgba(169, 133, 82, 0.45)' : 'rgba(201, 166, 111, 0.4)'
      ctx.lineWidth = 2
      ctx.strokeRect(94, 94, W - 188, H - 188)

      // Corner monogram W
      ctx.textAlign = 'center'
      ctx.fillStyle = isIvory ? '#8e6c3d' : '#c9a66f'
      ctx.font = '400 72px Georgia, serif'
      ctx.fillText('W', W / 2, 235)

      ctx.strokeStyle = isIvory ? '#a98552' : '#c9a66f'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(W / 2 - 48, 260)
      ctx.lineTo(W / 2 + 48, 260)
      ctx.stroke()

      // Eyebrow & title
      ctx.fillStyle = isIvory ? '#7d6242' : '#c9a66f'
      ctx.font = '600 28px "Segoe UI", sans-serif'
      ctx.fillText('INVITATION PRIVÉE · POUR WINA', W / 2, 345)

      ctx.fillStyle = isIvory ? '#1e1915' : '#f4ede1'
      ctx.font = '400 78px Georgia, serif'
      ctx.fillText('WINA : BEYOND WORDS', W / 2, 445)

      // Pure white quiet-zone plaque behind QR for instant camera recognition on any paper
      const qrBoxSize = 860
      const qrBoxX = (W - qrBoxSize) / 2
      const qrBoxY = 560
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize)
      ctx.strokeStyle = isIvory ? 'rgba(169, 133, 82, 0.5)' : '#c9a66f'
      ctx.lineWidth = 3
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize)

      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, qrBoxX + 36, qrBoxY + 36, qrBoxSize - 72, qrBoxSize - 72)
      ctx.imageSmoothingEnabled = true
      revoke()

      // Wrapped invite caption below QR
      ctx.fillStyle = isIvory ? '#3a2f25' : '#eee5d6'
      ctx.font = 'italic 38px Georgia, serif'
      const words = inviteMessage.trim().split(/\s+/)
      const lines: string[] = []
      let currentLine = ''
      for (const word of words) {
        const test = currentLine ? `${currentLine} ${word}` : word
        if (ctx.measureText(test).width > W - 340 && currentLine) {
          lines.push(currentLine)
          currentLine = word
        } else {
          currentLine = test
        }
      }
      if (currentLine) lines.push(currentLine)

      let textY = 1560
      for (const line of lines.slice(0, 3)) {
        ctx.fillText(line, W / 2, textY)
        textY += 56
      }

      // Subtle instruction & URL footer
      ctx.fillStyle = isIvory ? '#7d6242' : '#c9a66f'
      ctx.font = '500 26px "Segoe UI", sans-serif'
      ctx.fillText('OUVRE L’APPAREIL PHOTO ET POINTE VERS CE CODE', W / 2, 1925)

      ctx.fillStyle = isIvory ? 'rgba(30, 25, 21, 0.55)' : 'rgba(244, 237, 225, 0.52)'
      ctx.font = '400 24px monospace'
      const displayUrl = trimmedUrl.length > 56 ? `${trimmedUrl.slice(0, 53)}...` : trimmedUrl
      ctx.fillText(displayUrl, W / 2, 2005)

      const pngUrl = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.href = pngUrl
      link.download = `carte-qr-wina-${cardTheme}.png`
      link.click()
      flashStatus('Carte d’invitation HD (1600×2240 px) prête à imprimer !')
    } catch {
      flashStatus('Impossible de générer la carte HD.')
    }
  }

  function printCard() {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return

    const printWin = window.open('', '_blank', 'width=840,height=1040')
    if (!printWin) {
      flashStatus('Popup bloquée par le navigateur : télécharge plutôt la Carte PNG HD.')
      return
    }

    const svgMarkup = new XMLSerializer().serializeToString(svg)
    const isIvory = cardTheme === 'ivory'
    const bg = isIvory ? '#f4ede1' : '#171411'
    const fg = isIvory ? '#1e1915' : '#f4ede1'
    const accent = isIvory ? '#9c7847' : '#c9a66f'

    printWin.document.write(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Carte QR · WINA: BEYOND WORDS</title>
  <style>
    @page { size: auto; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #ffffff;
      font-family: Georgia, serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .card {
      width: 138mm;
      padding: 14mm 12mm;
      background: ${bg};
      color: ${fg};
      border: 1.5pt solid ${accent};
      outline: 0.6pt solid ${accent};
      outline-offset: -4mm;
      text-align: center;
    }
    .mark {
      display: inline-block;
      font-size: 22pt;
      color: ${accent};
      border-bottom: 0.8pt solid ${accent};
      padding-bottom: 2mm;
      margin-bottom: 5mm;
    }
    .eyebrow {
      font-family: "Segoe UI", sans-serif;
      font-size: 8pt;
      letter-spacing: 0.24em;
      color: ${accent};
      margin: 0 0 3mm;
      text-transform: uppercase;
    }
    h1 {
      font-weight: 400;
      font-size: 21pt;
      letter-spacing: 0.08em;
      margin: 0 0 8mm;
    }
    .qr-box {
      display: inline-block;
      background: #ffffff;
      padding: 4mm;
      border: 0.8pt solid ${accent};
      line-height: 0;
    }
    .qr-box svg { width: 64mm; height: 64mm; display: block; }
    .msg {
      margin: 7mm auto 4mm;
      max-width: 96mm;
      font-style: italic;
      font-size: 11.5pt;
      line-height: 1.5;
    }
    .hint {
      font-family: "Segoe UI", sans-serif;
      font-size: 7.5pt;
      letter-spacing: 0.16em;
      color: ${accent};
      text-transform: uppercase;
      margin-top: 6mm;
    }
    .url {
      font-family: monospace;
      font-size: 7.5pt;
      opacity: 0.58;
      margin-top: 2.5mm;
      word-break: break-all;
    }
  </style>
</head>
<body>
  <article class="card">
    <div class="mark">W</div>
    <p class="eyebrow">Invitation privée · Pour Wina</p>
    <h1>WINA : BEYOND WORDS</h1>
    <div class="qr-box">${svgMarkup}</div>
    <p class="msg">${escapeHtml(inviteMessage)}</p>
    <p class="hint">Ouvre l’appareil photo et pointe vers ce code</p>
    <p class="url">${escapeHtml(trimmedUrl)}</p>
  </article>
  <script>
    window.addEventListener('load', () => {
      setTimeout(() => window.print(), 180);
    });
  </script>
</body>
</html>`)
    printWin.document.close()
  }

  return (
    <>
      <button type="button" className="share-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
        QR à imprimer
      </button>
      {open && (
        <div
          className="share-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          <section className="share-panel" role="dialog" aria-modal="true" aria-labelledby="share-title">
            <button type="button" className="share-close" onClick={() => setOpen(false)} aria-label="Fermer">
              ×
            </button>
            <p className="eyebrow">Studio d’impression · QR Privé</p>
            <h2 id="share-title">Carte QR pour Wina</h2>

            <div className="qr-studio-grid">
              <div className="qr-studio-controls">
                <label className="url-field">
                  <span>Adresse du site encodée dans le QR</span>
                  <input
                    type="url"
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="https://mon-site-pour-wina.vercel.app"
                  />
                </label>

                {isLocalHost && (
                  <p className="qr-warning" role="alert">
                    <strong>Attention avant d’imprimer :</strong> <code>localhost</code> ne s’ouvrira que sur cet
                    ordinateur. Remplace cette adresse par ton lien public (<code>https://...</code>) ou ton IP
                    locale avant d’imprimer !
                  </p>
                )}

                {!hasValidProtocol && (
                  <p className="qr-warning" role="alert">
                    Ajoute <code>https://</code> (ou <code>http://</code>) pour que l’appareil photo ouvre directement
                    le navigateur.
                  </p>
                )}

                <label className="url-field">
                  <span>Message imprimé sur le support</span>
                  <input
                    type="text"
                    maxLength={110}
                    value={inviteMessage}
                    onChange={(event) => setInviteMessage(event.target.value)}
                    placeholder="Scanne ce code..."
                  />
                </label>

                <div className="qr-theme-row" role="group" aria-label="Style de la carte imprimable">
                  <span>Style de carte</span>
                  <div>
                    <button
                      type="button"
                      className={cardTheme === 'ivory' ? 'active' : ''}
                      onClick={() => setCardTheme('ivory')}
                    >
                      Papier Crème &amp; Or
                    </button>
                    <button
                      type="button"
                      className={cardTheme === 'obsidian' ? 'active' : ''}
                      onClick={() => setCardTheme('obsidian')}
                    >
                      Noir Musée &amp; Or
                    </button>
                  </div>
                </div>

                <div className="share-actions">
                  <button type="button" className="primary" onClick={printCard}>
                    Imprimer la carte / PDF
                  </button>
                  <button type="button" className="primary" onClick={downloadPrintableCardPng}>
                    Télécharger Carte PNG HD
                  </button>
                  <button type="button" onClick={downloadSvg}>
                    QR seul (SVG)
                  </button>
                  <button type="button" onClick={downloadQrPng}>
                    QR seul (PNG)
                  </button>
                  <button type="button" onClick={copyAddress}>
                    {copied ? 'Adresse copiée ✓' : 'Copier l’adresse'}
                  </button>
                </div>

                {statusNote && (
                  <p className="qr-status-note" role="status">
                    {statusNote}
                  </p>
                )}
              </div>

              <div className={`qr-card-preview ${cardTheme}`}>
                <span className="qr-card-mark">W</span>
                <p className="qr-card-eyebrow">Invitation privée · Pour Wina</p>
                <h3>WINA : BEYOND WORDS</h3>
                <div className="qr-frame" ref={qrRef}>
                  <QRCodeSVG
                    value={trimmedUrl}
                    size={210}
                    level="H"
                    marginSize={4}
                    fgColor="#171411"
                    bgColor="#ffffff"
                  />
                </div>
                <p className="qr-card-caption">{inviteMessage}</p>
                <small>Correction d’erreur maximale (niveau H) · Scan mobile instantané</small>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
