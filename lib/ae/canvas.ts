// -------------------------------------------------------------
// HachikoBot — Tarjetas Canvas
// Ported from Aethero Framework (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { Canvas, Path2D, GlobalFonts } from '@napi-rs/canvas'
import fs from 'fs'
import path from 'path'
import { getBuffer } from './extend.js'

let fontsLoaded = false
async function loadFonts() {
    if (fontsLoaded) return true
    const tempDir = path.join(process.cwd(), 'tmp')
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true })
    const fonts = [
        { name: 'RalewayExtraBold', url: 'https://tinyurl.com/Raleway-ExtraBold', file: 'Raleway-ExtraBold.ttf' },
    ]
    try {
        for (const f of fonts) {
            const fPath = path.join(tempDir, f.file)
            if (!fs.existsSync(fPath)) {
                const fontData = await getBuffer(f.url)
                fs.writeFileSync(fPath, fontData)
            }
            GlobalFonts.registerFromPath(fPath, f.name)
        }
        fontsLoaded = true
    } catch (e) {
        console.error('[canvas] Font error:', (e as any)?.message)
    }
    return fontsLoaded
}

/** Tarjeta de latencia con monitor de pulso (diseño Aethero) */
export async function renderPingCard(latencyMs: number): Promise<Buffer> {
    const ms = Math.max(0, Math.min(9999, latencyMs))
    const statusColor = ms < 200 ? '#10b981' : ms < 500 ? '#f59e0b' : '#ef4444'

    await loadFonts()
    const fBold = fontsLoaded ? 'RalewayExtraBold, sans-serif' : 'sans-serif'

    const W = 850, H = 340
    const canvas = new Canvas(W, H)
    const ctx = canvas.getContext('2d')

    ctx.clearRect(0, 0, W, H)

    const cardX = 25, cardY = 25, cardW = 800, cardH = 290, cardR = 45
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(cardX, cardY, cardW, cardH, cardR)
    else ctx.rect(cardX, cardY, cardW, cardH)
    ctx.fillStyle = '#0f1013'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#1b1d24'
    ctx.stroke()

    const cx = 230, cy = 170, R = 85
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.lineWidth = 10
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)'
    ctx.stroke()

    const startAngle = Math.PI * 0.75
    const maxSweep = Math.PI * 1.5
    const barFill = Math.min(Math.max(1 - ms / 800, 0.15), 1)
    const sweepAngle = maxSweep * barFill
    const endAngle = startAngle + sweepAngle

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, startAngle, endAngle)
    ctx.lineWidth = 10
    ctx.lineCap = 'round'
    ctx.strokeStyle = statusColor
    ctx.shadowColor = statusColor
    ctx.shadowBlur = 18
    ctx.stroke()
    ctx.restore()

    const dotX = cx + R * Math.cos(endAngle)
    const dotY = cy + R * Math.sin(endAngle)
    ctx.save()
    ctx.beginPath()
    ctx.arc(dotX, dotY, 7, 0, Math.PI * 2)
    ctx.fillStyle = statusColor
    ctx.shadowColor = statusColor
    ctx.shadowBlur = 15
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cx - 45, cy)
    ctx.lineTo(cx - 24, cy)
    ctx.lineTo(cx - 16, cy + 12)
    ctx.lineTo(cx - 6, cy - 30)
    ctx.lineTo(cx + 6, cy + 25)
    ctx.lineTo(cx + 16, cy - 10)
    ctx.lineTo(cx + 24, cy)
    ctx.lineTo(cx + 45, cy)
    ctx.strokeStyle = statusColor
    ctx.lineWidth = 4.5
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.shadowColor = statusColor
    ctx.shadowBlur = 12
    ctx.stroke()
    ctx.restore()

    ctx.beginPath()
    ctx.moveTo(415, 75)
    ctx.lineTo(415, 265)
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.stroke()

    const textX = 475
    const numY = 205
    const latency = String(ms)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold 125px ${fBold}`
    ctx.fillText(latency, textX, numY)

    const numWidth = ctx.measureText(latency).width
    ctx.save()
    ctx.font = `bold 45px ${fBold}`
    ctx.fillStyle = statusColor
    ctx.shadowColor = statusColor
    ctx.shadowBlur = 10
    ctx.fillText('ms', textX + numWidth + 14, numY - 20)
    ctx.restore()

    ctx.font = `600 24px ${fBold}`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)'
    ctx.fillText('LATENCIA', textX, numY + 50)

    return await canvas.toBuffer('image/jpeg')
}

// ── Logos dibujados (Bing, NPM, Shazam) ─────────────────────────
let cachedBingLogo: Buffer | null = null
export async function getBingLogoBuffer(): Promise<Buffer> {
    if (cachedBingLogo) return cachedBingLogo
    const canvas = new Canvas(512, 512)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 512, 512)

    const P1 = new Path2D('M342.444 322.924c-18.874 2.193-33.268 17.521-34.606 36.851-.577 8.329-.396 8.894 18.483 57.475 42.952 110.53 53.358 137.132 55.108 140.876 4.24 9.067 10.202 17.597 17.651 25.253 5.716 5.875 9.486 9.034 15.862 13.293 11.206 7.484 16.767 9.553 60.372 22.464 42.476 12.577 65.682 20.936 85.679 30.861 25.906 12.858 43.981 27.484 55.414 44.838 8.203 12.452 15.468 34.781 18.629 57.258 1.236 8.786 1.244 28.208.015 36.151-2.667 17.239-7.994 31.685-16.143 43.774-4.334 6.429-2.826 5.353 3.475-2.482 17.832-22.171 35.997-60.064 45.266-94.426 11.217-41.587 12.743-86.244 4.391-128.511-16.265-82.309-68.226-153.342-141.408-193.31-4.598-2.512-22.112-11.692-45.856-24.037a4043.836 4043.836 0 01-10.918-5.7 3538.72 3538.72 0 00-10.918-5.7c-3.603-1.873-13.975-7.277-23.049-12.008l-22.563-11.765a15928.295 15928.295 0 01-22.079-11.527c-23.528-12.317-33.487-17.296-36.326-18.16-2.978-.906-10.543-2.069-12.441-1.913-.4.033-2.217.233-4.038.445z')
    const P2 = new Path2D('M393.737 735.544c-1.304.772-3.134 1.89-4.068 2.483-.935.594-3.009 1.883-4.61 2.866a22001.025 22001.025 0 00-34.938 21.529 7534.492 7534.492 0 00-21.35 13.22c-4.004 2.484-8.262 5.102-9.463 5.818-1.201.716-6.332 3.876-11.403 7.022a7015.049 7015.049 0 01-19.652 12.132c-5.738 3.526-16.001 9.857-22.806 14.068a7967.29 7967.29 0 01-19.895 12.268c-4.137 2.536-7.958 4.986-8.492 5.444-.793.68-37.585 23.471-56.046 34.718-14.021 8.541-30.241 14.254-46.845 16.498-7.73 1.044-22.358 1.048-30.066.006-20.9-2.822-40.155-10.617-56.645-22.929-6.469-4.83-18.646-16.998-23.302-23.284-10.97-14.811-18.068-30.698-21.743-48.674-.846-4.137-1.646-7.63-1.778-7.764-.343-.347.277 5.902 1.397 14.072 1.164 8.497 3.644 20.787 6.316 31.298C29.023 907.68 87.856 973.842 167.5 1005.32c22.934 9.06 46.077 14.77 71.258 17.57 9.462 1.06 36.245 1.48 46.12.73 45.287-3.43 84.719-16.76 125.171-42.325 3.603-2.277 10.372-6.545 15.042-9.486 4.671-2.94 10.566-6.678 13.102-8.305 2.535-1.628 5.592-3.551 6.793-4.273a241.596 241.596 0 005.338-3.355c1.735-1.122 9.159-5.818 16.498-10.435l29.348-18.537 10.077-6.365.363-.229 1.11-.701.528-.334 7.419-4.686 25.64-16.195c32.67-20.529 42.412-27.736 57.59-42.604 6.328-6.197 15.868-16.777 16.342-18.12.096-.273 1.792-2.889 3.768-5.813 8.032-11.885 13.388-26.444 16.044-43.613 1.229-7.943 1.221-27.365-.015-36.151-2.389-16.987-7.817-36.255-13.669-48.524-9.597-20.118-30.041-38.398-59.41-53.12-8.109-4.065-16.483-7.785-17.418-7.736-.443.023-27.773 16.728-60.733 37.124-32.96 20.396-61.566 38.099-63.567 39.341a761.04 761.04 0 01-7.643 4.668l-18.859 11.698z')
    const P3 = new Path2D('M.141 637.697l.141 142.055 1.839 8.249c5.75 25.791 15.71 44.386 33.027 61.657 8.145 8.124 14.374 13.022 23.2 18.245 18.678 11.053 38.78 16.506 60.798 16.496 23.061-.012 43.01-5.764 63.567-18.329 3.469-2.12 17.062-10.489 30.206-18.598l23.898-14.743V495.643l-.007-154.186c-.005-98.368-.185-156.787-.496-161.37-1.96-28.801-14.005-55.278-34.259-75.305-6.216-6.146-11.527-10.251-27.349-21.14a76496.27 76496.27 0 01-32.026-22.056l-35.665-24.577C97.14 30.206 83.056 20.5 75.717 15.44 60.427 4.896 59.23 4.162 54.609 2.508 48.597.36 42.226-.43 36.169.224 18.517 2.13 4.386 14.876.712 32.204.14 34.9.034 70.78.027 265.516L.02 495.643H0l.141 142.054z')

    const targetH = 390
    const scale = targetH / 1024
    const targetW = 678 * scale
    const offX = (512 - targetW) / 2
    const offY = (512 - targetH) / 2

    ctx.save()
    ctx.translate(offX, offY)
    ctx.scale(scale, scale)

    const g1 = ctx.createLinearGradient(300, 300, 600, 700)
    g1.addColorStop(0, '#00CACC')
    g1.addColorStop(1, '#048FCE')
    ctx.fillStyle = g1
    ctx.fill(P1, 'evenodd')

    const g2 = ctx.createLinearGradient(200, 700, 500, 1000)
    g2.addColorStop(0, '#00BBEC')
    g2.addColorStop(1, '#2756A9')
    ctx.fillStyle = g2
    ctx.fill(P2)

    const g3 = ctx.createLinearGradient(0, 0, 0, 884)
    g3.addColorStop(0, '#00BBEC')
    g3.addColorStop(1, '#2756A9')
    ctx.fillStyle = g3
    ctx.fill(P3)
    ctx.restore()

    cachedBingLogo = await canvas.toBuffer('image/jpeg')
    return cachedBingLogo
}

let cachedNpmLogo: Buffer | null = null
export async function getNpmLogoBuffer(): Promise<Buffer> {
    if (cachedNpmLogo) return cachedNpmLogo
    const canvas = new Canvas(512, 512)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#c12127'
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#ffffff'
    const npmPath = new Path2D('M102.874 102.874h306.25v306.25h-61.25v-245h-91.875v245H102.874v-306.25z')
    ctx.fill(npmPath)
    cachedNpmLogo = await canvas.toBuffer('image/jpeg')
    return cachedNpmLogo
}

let cachedShazamLogo: Buffer | null = null
export async function getShazamLogoBuffer(): Promise<Buffer> {
    if (cachedShazamLogo) return cachedShazamLogo
    const canvas = new Canvas(512, 512)
    const ctx = canvas.getContext('2d')

    const bgGrad = ctx.createLinearGradient(0, 0, 0, 512)
    bgGrad.addColorStop(0, '#00aaff')
    bgGrad.addColorStop(1, '#2255ff')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, 512, 512)

    const shazamPath = new Path2D('M386.486 352.218c-23.724 26.168-66.25 66.875-68.056 68.625a28.821 28.821 0 01-19.93 7.993c-7.645 0-15.22-3-20.895-8.93-11.037-11.563-10.612-29.832.913-40.876.419-.419 42.831-41.012 65.156-65.68 10.556-11.657 15.869-26.62 14.925-42.063-1-16.363-8.887-31.719-22.237-43.238-17.52-15.15-52.125-18.518-73.769.907-12.887 11.543-28.506 28.543-28.65 28.712-10.837 11.744-29.087 12.506-40.837 1.725-11.732-10.8-12.532-29.1-1.719-40.856.719-.788 17.656-19.219 32.65-32.65 41.106-36.894 108.437-37.625 150.1-1.606 25.224 21.793 40.174 51.468 42.137 83.506 1.9 31.112-8.706 61.112-29.788 84.43zm-174.674 2.062c-26.75 0-53.456-8.85-73.956-26.58-25.219-21.788-40.169-51.438-42.144-83.5-1.869-31.1 8.694-61.094 29.819-84.4 23.7-26.194 66.231-66.907 68.018-68.632 11.532-11.043 29.8-10.6 40.838.932 11.019 11.55 10.625 29.843-.913 40.875-.43.418-42.818 41-65.156 65.65-10.55 11.7-15.875 26.63-14.93 42.056 1.005 16.38 8.893 31.737 22.224 43.268 17.544 15.188 52.144 18.5 73.787-.887 12.882-11.575 28.513-28.563 28.669-28.731 10.794-11.763 29.087-12.52 40.812-1.7 11.744 10.787 12.525 29.1 1.725 40.856-.718.743-17.675 19.168-32.65 32.618-20.874 18.75-48.524 28.175-76.143 28.175z')
    ctx.fillStyle = '#ffffff'
    ctx.fill(shazamPath)

    cachedShazamLogo = await canvas.toBuffer('image/jpeg')
    return cachedShazamLogo
}

/** Tarjeta de menú principal (diseño oscuro morado HachikoBot) */
export async function renderMenuCard(title: string, subtitle: string): Promise<Buffer> {
    await loadFonts()
    const fBold = fontsLoaded ? 'RalewayExtraBold, sans-serif' : 'sans-serif'
    const W = 900, H = 320
    const canvas = new Canvas(W, H)
    const ctx = canvas.getContext('2d')

    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#1e1b4b')
    bg.addColorStop(0.55, '#2e1065')
    bg.addColorStop(1, '#0f1013')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // glow
    ctx.save()
    ctx.beginPath()
    ctx.arc(150, 160, 78, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(139, 92, 246, 0.25)'
    ctx.shadowColor = '#8b5cf6'
    ctx.shadowBlur = 60
    ctx.fill()
    ctx.restore()

    ctx.beginPath()
    ctx.arc(150, 160, 62, 0, Math.PI * 2)
    ctx.fillStyle = '#7C3AED'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold 64px ${fBold}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('H', 150, 158)

    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold 58px ${fBold}`
    ctx.fillText(title, 268, 152)
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.font = `500 26px ${fBold}`
    ctx.fillText(subtitle, 270, 200)

    ctx.beginPath()
    ctx.moveTo(270, 230)
    ctx.lineTo(840, 230)
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.font = `500 20px ${fBold}`
    ctx.fillText('Usa .menu <categoria> para ver los comandos', 270, 268)

    return await canvas.toBuffer('image/jpeg')
}
