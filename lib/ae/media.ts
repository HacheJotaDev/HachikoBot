// -------------------------------------------------------------
// HachikoBot — Media converters (stickers)
// Ported from Aethero Framework (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import ff from 'fluent-ffmpeg'
import webp from 'node-webpmux'
import fs from 'fs'
import path from 'path'
import { execSync, spawn } from 'child_process'
import { Canvas, loadImage } from '@napi-rs/canvas'

let cachedFFmpegPath: string | null = null

const KNOWN_PATHS = [
    '/usr/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/bin/ffmpeg',
    path.resolve('./storage/bin/ffmpeg'),
    path.resolve('./storage/temp/ffmpeg'),
]

export function getFFmpegPath(): string {
    if (cachedFFmpegPath) return cachedFFmpegPath
    for (const p of KNOWN_PATHS) {
        if (fs.existsSync(p)) {
            try {
                fs.accessSync(p, fs.constants.X_OK)
                cachedFFmpegPath = p
                return cachedFFmpegPath
            } catch {}
        }
    }
    try {
        const cmd = process.platform === 'win32' ? 'where ffmpeg' : 'which ffmpeg'
        const systemPath = execSync(cmd, { stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim().split('\n')[0]
        if (systemPath && fs.existsSync(systemPath)) {
            cachedFFmpegPath = systemPath
            return cachedFFmpegPath
        }
    } catch {}
    cachedFFmpegPath = 'ffmpeg'
    return cachedFFmpegPath
}

const ffmpegBinary = getFFmpegPath()
try {
    ff.setFfmpegPath(ffmpegBinary)
} catch {}

async function imageBufferToWebp(mediaBuffer: Buffer): Promise<Buffer> {
    const img = await loadImage(mediaBuffer)
    const canvas = new Canvas(512, 512)
    const ctx = canvas.getContext('2d')
    const scale = Math.min(512 / img.width, 512 / img.height)
    const w = img.width * scale
    const h = img.height * scale
    const x = (512 - w) / 2
    const y = (512 - h) / 2
    ctx.drawImage(img, x, y, w, h)
    return await canvas.toBuffer('image/webp')
}

async function videoBufferToWebp(mediaBuffer: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const tempDir = path.join(process.cwd(), 'tmp')
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true })
        const tempInputFile = path.join(tempDir, `temp_in_${Date.now()}.mp4`)
        const tempOutputFile = path.join(tempDir, `temp_out_${Date.now()}.webp`)

        fs.writeFileSync(tempInputFile, mediaBuffer)
        const videoFilter =
            'scale=512:512:force_original_aspect_ratio=decrease,fps=15,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000'

        ff(tempInputFile)
            .outputOptions([
                '-vcodec', 'libwebp',
                '-vf', videoFilter,
                '-loop', '0',
                '-ss', '00:00:00',
                '-t', '00:00:05',
                '-preset', 'default',
                '-an',
                '-vsync', '0',
            ])
            .toFormat('webp')
            .on('error', err => {
                try { fs.existsSync(tempInputFile) && fs.unlinkSync(tempInputFile) } catch {}
                try { fs.existsSync(tempOutputFile) && fs.unlinkSync(tempOutputFile) } catch {}
                reject(err)
            })
            .on('end', () => {
                try {
                    const outputBuffer = fs.readFileSync(tempOutputFile)
                    try { fs.existsSync(tempInputFile) && fs.unlinkSync(tempInputFile) } catch {}
                    try { fs.existsSync(tempOutputFile) && fs.unlinkSync(tempOutputFile) } catch {}
                    resolve(outputBuffer)
                } catch (e) {
                    reject(e as any)
                }
            })
            .save(tempOutputFile)
    })
}

function exifBuffer(packname: string, author: string, categories: string[]) {
    const json = {
        'sticker-pack-name': packname,
        'sticker-pack-publisher': author,
        emojis: categories,
    }
    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
        0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
    ])
    const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8')
    const exif = Buffer.concat([exifAttr, jsonBuff])
    exif.writeUIntLE(jsonBuff.length, 14, 4)
    return exif
}

async function writeExif(mediaBuffer: Buffer, metadata: any = {}, isVideo = false): Promise<Buffer> {
    const webpBuffer = isVideo ? await videoBufferToWebp(mediaBuffer) : await imageBufferToWebp(mediaBuffer)
    const packname = metadata.packname ?? 'HachikoBot'
    const author = metadata.author ?? 'HachikoBot'
    const categories = metadata.categories || ['🤖']

    const img = new webp.Image()
    await img.load(webpBuffer)
    img.exif = exifBuffer(packname, author, categories)
    return await img.save(null)
}

async function stickerWebp(stickerBuffer: Buffer, metadata: any = {}): Promise<Buffer> {
    const packname = metadata.packname ?? 'HachikoBot'
    const author = metadata.author ?? 'HachikoBot'
    const categories = metadata.categories || ['🤖']
    const img = new webp.Image()
    await img.load(stickerBuffer)
    img.exif = exifBuffer(packname, author, categories)
    return await img.save(null)
}

export const imageWebp = (media: Buffer, metadata: any = {}) => writeExif(media, metadata, false)
export const videoWebp = (media: Buffer, metadata: any = {}) => writeExif(media, metadata, true)
export { stickerWebp }

export function isWebP(buffer: Buffer) {
    return (
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
    )
}

export function isAnimatedWebP(buffer: Buffer) {
    if (!isWebP(buffer)) return false
    let offset = 12
    while (offset < buffer.length - 8) {
        const chunk = buffer.toString('ascii', offset, offset + 4)
        const size = buffer.readUInt32LE(offset + 4)
        if (chunk === 'VP8X' && buffer[offset + 8] & 0x02) return true
        if (chunk === 'ANIM' || chunk === 'ANMF') return true
        offset += 8 + size + (size % 2)
    }
    return false
}

/** Convert a webp sticker to an mp4 video buffer (port of tovid core) */
export async function webpToMp4(rawBuffer: Buffer): Promise<Buffer> {
    const tempDir = path.resolve('./tmp', `tovid_${Date.now()}_${Math.random().toString(36).slice(2)}`)
    await fs.promises.mkdir(tempDir, { recursive: true })
    const outputPath = path.join(tempDir, 'output.mp4')
    const ffmpegBin = getFFmpegPath()

    try {
        const img = new webp.Image()
        await img.load(rawBuffer)
        const width = (img as any).width || 512
        const height = (img as any).height || 512

        const hasAnim = (img as any).hasAnim && (img as any).frameCount > 1

        if (!hasAnim) {
            // Static sticker → 4s video on white background
            const staticPath = path.join(tempDir, 'static.png')
            const staticImg = await loadImage(rawBuffer)
            const canvas = new Canvas(width, height)
            const ctx = canvas.getContext('2d')
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, width, height)
            ctx.drawImage(staticImg, 0, 0, width, height)
            await fs.promises.writeFile(staticPath, await canvas.toBuffer('image/png'))
            await runFFmpeg(ffmpegBin, [
                '-y', '-loop', '1', '-i', staticPath, '-t', '4',
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-s', `${width}x${height}`,
                '-movflags', '+faststart', outputPath,
            ])
            const out = await fs.promises.readFile(outputPath)
            await fs.promises.rm(tempDir, { recursive: true, force: true })
            return out
        }

        // Animated: demux frames → png sequence → mp4
        const frames = await img.demux({ buffers: true })
        if (!Array.isArray(frames) || !frames.length) throw new Error('No se pudieron extraer los frames')

        let maxW = 0
        let maxH = 0
        const pngPaths: string[] = []
        for (let i = 0; i < frames.length; i++) {
            const image = await loadImage(frames[i])
            maxW = Math.max(maxW, image.width)
            maxH = Math.max(maxH, image.height)
            const p = path.join(tempDir, `frame_${String(i).padStart(5, '0')}.png`)
            await fs.promises.writeFile(p, frames[i])
            pngPaths.push(p)
        }
        maxW = maxW % 2 === 0 ? maxW : maxW + 1
        maxH = maxH % 2 === 0 ? maxH : maxH + 1

        await runFFmpeg(ffmpegBin, [
            '-y',
            '-framerate', '12',
            '-i', path.join(tempDir, 'frame_%05d.png'),
            '-vf', `scale=${maxW}:${maxH}:force_original_aspect_ratio=decrease,pad=${maxW}:${maxH}:(ow-iw)/2:(oh-ih)/2:color=white`,
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            outputPath,
        ])
        const out = await fs.promises.readFile(outputPath)
        await fs.promises.rm(tempDir, { recursive: true, force: true })
        return out
    } catch (e) {
        try { await fs.promises.rm(tempDir, { recursive: true, force: true }) } catch {}
        throw e
    }
}

export function runFFmpeg(ffmpegBin: string, args: string[]): Promise<boolean> {
    return new Promise((resolve, reject) => {
        const proc = spawn(ffmpegBin, args)
        let stderr = ''
        proc.stderr.on('data', chunk => (stderr += chunk.toString()))
        proc.on('close', code => (code === 0 ? resolve(true) : reject(new Error(`FFmpeg (${code}): ${stderr.slice(-250)}`))))
        proc.on('error', err => reject(err))
    })
}

/** Extract mp3 from a video/audio buffer */
export async function bufferToMp3(mediaBuffer: Buffer): Promise<Buffer> {
    const tempDir = path.join(process.cwd(), 'tmp')
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true })
    const inputPath = path.join(tempDir, `in_${Date.now()}`)
    const outputPath = path.join(tempDir, `out_${Date.now()}.mp3`)
    fs.writeFileSync(inputPath, mediaBuffer)
    try {
        await new Promise((resolve, reject) => {
            ff(inputPath)
                .noVideo()
                .audioCodec('libmp3lame')
                .audioBitrate(128)
                .save(outputPath)
                .on('end', resolve)
                .on('error', reject)
        })
        return fs.readFileSync(outputPath)
    } finally {
        try { fs.existsSync(inputPath) && fs.unlinkSync(inputPath) } catch {}
        try { fs.existsSync(outputPath) && fs.unlinkSync(outputPath) } catch {}
    }
}
