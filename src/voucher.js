import QRCode from 'qrcode'
import templateUrl from './assets/voucher-template.jpg'

// Positions on the 1024 x 512 voucher template.
const NUMBER_BOX = { x: 270, y: 283, w: 322, h: 42 }
const TYPE_BOXES = {
  bulk: { x: 99, y: 384 },
  single: { x: 272, y: 384 },
  couple: { x: 460, y: 384 },
}
// Centre of the "Scan voucher number" frame on the template.
const QR_FRAME = { cx: 763, cy: 262, box: 132, qr: 120 }
const INK = '#2e1065'

function loadTemplate() {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load voucher template'))
    img.src = templateUrl
  })
}

function drawTick(ctx, { x, y }) {
  ctx.save()
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x - 8, y + 1)
  ctx.lineTo(x - 2, y + 8)
  ctx.lineTo(x + 9, y - 8)
  ctx.stroke()
  ctx.restore()
}

/** Draw the voucher: session code as voucher number, session type ticked. */
export async function renderVoucherBlob(session) {
  const img = await loadTemplate()
  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth * scale
  canvas.height = img.naturalHeight * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight)

  const code = String(session.sessionCode || '').toUpperCase()
  ctx.fillStyle = INK
  ctx.textBaseline = 'middle'
  let size = 28
  ctx.font = `700 ${size}px "Courier New", ui-monospace, monospace`
  const maxWidth = NUMBER_BOX.w - 24
  while (size > 12 && ctx.measureText(code).width > maxWidth) {
    size -= 1
    ctx.font = `700 ${size}px "Courier New", ui-monospace, monospace`
  }
  ctx.fillText(code, NUMBER_BOX.x + 12, NUMBER_BOX.y + NUMBER_BOX.h / 2 + 1)

  if (code) {
    const qr = document.createElement('canvas')
    await QRCode.toCanvas(qr, String(session.sessionCode), {
      width: QR_FRAME.qr * scale,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: INK, light: '#ffffff' },
    })
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(
      QR_FRAME.cx - QR_FRAME.box / 2,
      QR_FRAME.cy - QR_FRAME.box / 2,
      QR_FRAME.box,
      QR_FRAME.box,
    )
    ctx.drawImage(
      qr,
      QR_FRAME.cx - QR_FRAME.qr / 2,
      QR_FRAME.cy - QR_FRAME.qr / 2,
      QR_FRAME.qr,
      QR_FRAME.qr,
    )
  }

  const type = String(session.sessionType || '').trim().toLowerCase()
  if (TYPE_BOXES[type]) drawTick(ctx, TYPE_BOXES[type])

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create voucher image'))),
      'image/png',
    )
  })
}

export async function downloadVoucher(session) {
  const blob = await renderVoucherBlob(session)
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = `zura-spa-voucher-${session.sessionCode || 'session'}.png`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
