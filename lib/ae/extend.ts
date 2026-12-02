// -------------------------------------------------------------
// HachikoBot — Socket Extensions
// Ported/adapted from Aethero Framework (Syllkom/Orwyth, MIT)
// Adds: getBuffer, resizePhoto, downloadMedia, fakeOrder,
//       fakeInvoice, mediaMenu (interactive), invoice, album
// -------------------------------------------------------------
import axios from 'axios'
import { Canvas, loadImage } from '@napi-rs/canvas'
import { generateWAMessageContent, proto } from '@whiskeysockets/baileys'
import config from '../../config.js'

const FALLBACK_THUMB = 'https://files.catbox.moe/obz4b4.jpg'

export async function getBuffer(url: any): Promise<Buffer> {
    if (Buffer.isBuffer(url)) return url
    const res = await axios.get(String(url), {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: { DNT: 1, 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36' },
    })
    return Buffer.from(res.data)
}

export async function resizePhoto(opts: {
    image: any
    scale?: number
    width?: number
    height?: number
    result?: 'buffer' | 'base64'
}): Promise<Buffer | string> {
    const imgBuffer = await getBuffer(opts.image)
    const img = await loadImage(imgBuffer)
    const target = opts.scale ? Math.max(1, Math.round((img.width * opts.scale) / 100)) : opts.width || img.width
    const aspect = opts.height && opts.width ? opts.height / opts.width : img.height / img.width
    const w = target
    const h = opts.height || Math.round(w * aspect)

    const canvas = new Canvas(w, h)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, w, h)
    const buf = await canvas.toBuffer('image/jpeg')
    return opts.result === 'base64' ? buf.toString('base64') : buf
}

const botJid = (sock: any) => {
    const rawId = sock?.user?.id || ''
    const num = rawId.split('@')[0].split(':')[0]
    return num ? `${num}@s.whatsapp.net` : '0@s.whatsapp.net'
}

export const buildFakeOrder = async (sock: any, jid: string, options: any = {}) => {
    let thumbBuffer = Buffer.alloc(0)
    if (options.image) {
        try {
            const imgBuffer = await getBuffer(options.image)
            thumbBuffer = (await resizePhoto({ image: imgBuffer, scale: 300 })) as Buffer
        } catch {}
    }
    return {
        key: {
            remoteJid: jid,
            fromMe: false,
            id: 'HK_QUOTE_' + Date.now().toString().slice(-8),
            participant: botJid(sock),
        },
        message: {
            orderMessage: {
                orderId: options.orderId || 'HK_V3',
                thumbnail: thumbBuffer,
                itemCount: options.itemCount || 374,
                status: 1,
                surface: 1,
                message: options.message || 'HachikoBot Engine',
                orderTitle: options.orderTitle || 'HachikoBot',
                sellerJid: botJid(sock),
                totalAmount1000: (options.price || 374) * 1000,
                totalCurrencyCode: options.currency || 'USD',
            },
        },
    }
}

export const buildFakeInvoice = async (sock: any, jid: string, data: any = {}, options: any = {}) => {
    let thumbBuffer = Buffer.alloc(0)
    if (data.image) {
        try {
            const imgBuffer = await getBuffer(data.image)
            thumbBuffer = (await resizePhoto({ image: imgBuffer, scale: 300 })) as Buffer
        } catch {}
    }
    const amount = Math.floor((data.price || 0) * 100)
    const buttonParams = {
        currency: data.currency || 'USD',
        total_amount: { value: amount, offset: 100 },
        reference_id: data.orderId || 'HK_' + Date.now(),
        type: data.type || 'physical-goods',
        order: {
            status: 'payment_requested',
            subtotal: { value: amount, offset: 100 },
            tax: { value: 0, offset: 100 },
            discount: { value: 0, offset: 100 },
            shipping: { value: 0, offset: 100 },
            order_type: 'ORDER',
            items: [
                {
                    retailer_id: 'HK_001',
                    product_id: 'PR_001',
                    name: data.itemName || 'Item',
                    amount: { value: amount, offset: 100 },
                    quantity: data.itemCount || 1,
                },
            ],
        },
        native_payment_methods: [],
        share_payment_status: false,
    }
    return {
        key: {
            remoteJid: jid,
            fromMe: false,
            id: 'HK_INV_' + Date.now().toString().slice(-8),
            participant: botJid(sock),
        },
        message: {
            interactiveMessage: {
                header: {
                    title: data.title || '',
                    subtitle: data.subtitle || '',
                    hasMediaAttachment: !!thumbBuffer.length,
                    ...(thumbBuffer.length ? { jpegThumbnail: thumbBuffer } : {}),
                },
                body: { text: data.body || '' },
                footer: { text: data.footer || '' },
                nativeFlowMessage: {
                    buttons: [{ name: 'review_and_pay', buttonParamsJson: JSON.stringify(buttonParams) }],
                    messageVersion: 1,
                },
            },
        },
    }
}

// ── Button mapping for native flow (interactive) ─────────────────
export function mapButtons(buttons: any[] = [], inline = false) {
    return buttons.map(btn => {
        if (btn.type === 'url' || btn.url) {
            return {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.text || btn.title || 'Abrir',
                    url: btn.url,
                    merchant_url: btn.url,
                }),
            }
        }
        if (btn.type === 'copy' || btn.payload !== undefined) {
            return {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.text || 'Copiar',
                    copy_code: btn.payload || btn.copyCode || '',
                }),
            }
        }
        if (btn.type === 'list' || btn.sections) {
            return {
                name: 'single_select',
                buttonParamsJson: JSON.stringify({
                    title: btn.text || 'Ver opciones',
                    sections: (btn.sections || []).map((s: any) => ({
                        title: s.title || 'Opciones',
                        rows: (s.rows || []).map((r: any) => ({
                            header: r.header || r.title,
                            title: r.title,
                            description: r.description || '',
                            id: r.id,
                        })),
                    })),
                }),
            }
        }
        // reply / quick_reply
        return {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: btn.text || btn.title || 'Responder',
                id: btn.id || btn.text || 'reply',
            }),
        }
    })
}

export const buildMediaMenu = async (sock: any, jid: string, data: any, options: any = {}) => {
    const headerObj: any = {
        title: data.title || '',
        subtitle: data.subtitle || '',
        hasMediaAttachment: false,
    }

    if (data.image) {
        try {
            let imgBuffer = Buffer.isBuffer(data.image) ? data.image : await getBuffer(data.image)
            if (!imgBuffer?.length) imgBuffer = await getBuffer(FALLBACK_THUMB)
            const thumb = (await resizePhoto({ image: imgBuffer, scale: 300 })) as Buffer
            headerObj.hasMediaAttachment = true
            headerObj.jpegThumbnail = thumb
        } catch {}
    }

    const ctxInfo: any = { mentionedJid: options.mentions || [], remoteJid: jid }
    const q = options.quoted?.key ? options.quoted : options.quoted?.raw
    if (q?.key) {
        ctxInfo.stanzaId = q.key.id
        ctxInfo.participant = q.key.participant || q.key.remoteJid
        ctxInfo.quotedMessage = q.message
    }

    return {
        interactiveMessage: {
            header: headerObj,
            body: { text: data.body || '' },
            footer: { text: data.footer || '' },
            nativeFlowMessage: {
                buttons: mapButtons(data.buttons || [], Boolean(data.inline)),
                messageVersion: 1,
            },
            contextInfo: ctxInfo,
        },
    }
}

const buildInvoiceMsg = async (sock: any, jid: string, data: any = {}, options: any = {}) => {
    let thumbBuffer = Buffer.alloc(0)
    if (data.image) {
        try {
            const imgBuffer = await getBuffer(data.image)
            thumbBuffer = (await resizePhoto({ image: imgBuffer, scale: 300 })) as Buffer
        } catch {}
    }
    const amount = Math.floor((data.price || 0) * 100)
    const buttonParams = {
        currency: data.currency || 'USD',
        total_amount: { value: amount, offset: 100 },
        reference_id: data.orderId || 'HK_' + Date.now(),
        type: data.type || 'physical-goods',
        order: {
            status: 'payment_requested',
            subtotal: { value: amount, offset: 100 },
            tax: { value: 0, offset: 100 },
            discount: { value: 0, offset: 100 },
            shipping: { value: 0, offset: 100 },
            order_type: 'ORDER',
            items: [
                {
                    retailer_id: 'HK_001',
                    product_id: 'PR_001',
                    name: data.itemName || 'Item',
                    amount: { value: amount, offset: 100 },
                    quantity: data.itemCount || 1,
                },
            ],
        },
        native_payment_methods: [],
        share_payment_status: false,
    }
    let ctxInfo: any = { mentionedJid: options.mentions || [], remoteJid: jid }
    const q = options.quoted?.key ? options.quoted : options.quoted?.raw
    if (q?.key) {
        ctxInfo.stanzaId = q.key.id
        ctxInfo.participant = q.key.participant || q.key.remoteJid
        ctxInfo.quotedMessage = q.message
    }
    return {
        message: {
            interactiveMessage: {
                header: {
                    title: data.title || '',
                    subtitle: data.subtitle || '',
                    hasMediaAttachment: !!thumbBuffer.length,
                    ...(thumbBuffer.length ? { jpegThumbnail: thumbBuffer } : {}),
                },
                body: { text: data.body || '' },
                footer: { text: data.footer || '' },
                nativeFlowMessage: {
                    buttons: [{ name: 'review_and_pay', buttonParamsJson: JSON.stringify(buttonParams) }],
                    messageVersion: 1,
                },
                contextInfo: ctxInfo,
            },
        },
        nodes: [
            {
                tag: 'biz',
                attrs: {},
                content: [
                    {
                        tag: 'interactive',
                        attrs: { type: 'native_flow', v: '1' },
                        content: [{ tag: 'native_flow', attrs: { name: 'order_details' } }],
                    },
                ],
            },
        ],
    }
}

export async function generateWMContent(sock: any, content: any) {
    return await generateWAMessageContent(content, { upload: sock.waUploadToServer })
}

export function setupExtensions(sock: any) {
    if (sock.__hachikoExtended) return sock
    sock.__hachikoExtended = true

    sock.getBuffer = (url: any) => getBuffer(url)
    sock.resizePhoto = (opts: any) => resizePhoto(opts)
    sock.generateWMContent = (content: any) => generateWMContent(sock, content)

    // Baileys exposes downloadMediaMessage via smsg; keep an alias
    if (!sock.downloadMedia) {
        sock.downloadMedia = async (message: any) => sock.downloadMediaMessage(message)
    }

    sock.fakeOrder = (jid: string, opts: any = {}) => buildFakeOrder(sock, jid, opts)
    sock.fakeInvoice = (jid: string, data: any = {}, opts: any = {}) => buildFakeInvoice(sock, jid, data, opts)

    const originalSendMessage = sock.sendMessage.bind(sock)

    sock.sendMessage = async (jid: string, content: any, options: any = {}) => {
        try {
            // normalize quoted (accept .raw like Aethero style)
            if (options.quoted) {
                if (options.quoted.raw) options.quoted = options.quoted.raw
                else if (!options.quoted.key) delete options.quoted
            }

            if (content?.invoice) {
                const { message, nodes } = await buildInvoiceMsg(sock, jid, content.invoice, options)
                return await sock.relayMessage(jid, message, {
                    messageId: options.messageId || undefined,
                    additionalNodes: nodes,
                })
            }

            if (content?.mediaMenu) {
                const message = await buildMediaMenu(sock, jid, content.mediaMenu, options)
                return await sock.relayMessage(jid, message, {
                    messageId: options.messageId || undefined,
                    additionalNodes: [
                        {
                            tag: 'biz',
                            attrs: {},
                            content: [
                                {
                                    tag: 'interactive',
                                    attrs: { type: 'native_flow', v: '1' },
                                    content: [
                                        { tag: 'native_flow', attrs: { name: 'native_flow_integration' } },
                                    ],
                                },
                            ],
                        },
                    ],
                })
            }

            if (content?.album && Array.isArray(content.album)) {
                // Simplified album: sequential media sends
                const items = content.album
                let last: any = null
                for (const item of items) {
                    last = await originalSendMessage(jid, item, {
                        ...options,
                        quoted: last?.key ? last : options.quoted,
                    })
                }
                return last
            }

            return await originalSendMessage(jid, content, options)
        } catch (e: any) {
            // graceful degradation: if a special content fails, try plain text with body
            if (content?.mediaMenu || content?.invoice) {
                try {
                    return await originalSendMessage(jid, { text: content.mediaMenu?.body || content.invoice?.body || '' }, options)
                } catch {}
            }
            throw e
        }
    }

    return sock
}
