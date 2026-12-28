import * as baileys from '@whiskeysockets/baileys';
import config from '../config.js';
import { channelInfo } from './messageConfig.js';
import BRAND from './core/.brandCore.js';

const baileysGetInteractiveResponse =
    typeof baileys.getInteractiveResponse === 'function'
        ? baileys.getInteractiveResponse
        : null;

const hasNativeInteractive = Boolean(baileysGetInteractiveResponse);

/**
 * Build a WhatsApp header object accepted by Baileys 7.3.1 interactive messages.
 */
function buildHeader({ title, subtitle, image, video, document, mimetype, fileName, jpegThumbnail } = {}) {
    const header = {};
    if (title) header.title = String(title);
    if (subtitle) header.subtitle = String(subtitle);
    if (image) header.image = image;
    else if (video) header.video = video;
    else if (document && mimetype) {
        header.document = document;
        header.mimetype = mimetype;
        if (fileName) header.fileName = fileName;
    } else if (jpegThumbnail) {
        header.jpegThumbnail = jpegThumbnail;
    }
    return Object.keys(header).length > 0 ? header : undefined;
}

/**
 * Build a clean cross-platform fallback text message if interactive payload is rejected.
 */
function buildFallbackContent({ header, body, footer, buttons = [], sections = [], image, video }) {
    const parts = [];
    if (header?.title) parts.push(`*${header.title}*`);
    if (header?.subtitle) parts.push(`_${header.subtitle}_`);
    if (body) parts.push(body);
    if (buttons.length > 0) {
        parts.push(
            buttons
                .map((b) => {
                    const label = b.text || b.displayText || b.id || 'Action';
                    if (b.type === 'cta_url' && b.url) return `• *${label}:* ${b.url}`;
                    if (b.type === 'cta_call' && b.phoneNumber) return `• *${label}:* ${b.phoneNumber}`;
                    if (b.type === 'cta_copy' && b.code) return `• *${label}:* \`${b.code}\``;
                    return `• *${label}* → \`${b.id || label}\``;
                })
                .join('\n')
        );
    }
    if (sections.length > 0) {
        for (const sec of sections) {
            if (sec.title) parts.push(`\n*${sec.title}*`);
            for (const row of sec.rows || []) {
                parts.push(`• *${row.title}*${row.description ? ` — ${row.description}` : ''} (\`${row.id || row.rowId}\`)`);
            }
        }
    }
    if (footer) parts.push(`\n_${footer}_`);
    const text = parts.join('\n\n').trim() || config.botName;
    const media = image || header?.image;
    const vid = video || header?.video;
    if (media) return { image: media, caption: text, ...channelInfo };
    if (vid) return { video: vid, caption: text, ...channelInfo };
    return { text, ...channelInfo };
}

/**
 * Send quick-reply buttons rendered natively on iPhone, Android, and WhatsApp Web.
 * Note: Never mixes quick_reply with CTA buttons so WhatsApp Web always displays them.
 */
export async function sendQuickReplyButtons(sock, chatId, opts = {}, quoted = null) {
    const {
        title,
        subtitle,
        body = '',
        footer = BRAND.FOOTER,
        image,
        video,
        buttons = []
    } = opts;

    const normalizedButtons = buttons
        .slice(0, 10)
        .filter((b) => b && (b.id || b.command))
        .map((b) => ({
            type: 'quick_reply',
            id: String(b.id || b.command),
            text: String(b.text || b.id || b.command).slice(0, 25)
        }));

    const header = buildHeader({ title, subtitle, image, video });
    const sendOptions = quoted ? { quoted } : undefined;

    if (normalizedButtons.length === 0 || !hasNativeInteractive) {
        return sock.sendMessage(
            chatId,
            buildFallbackContent({ header, body, footer, buttons: normalizedButtons, image, video }),
            sendOptions
        );
    }

    try {
        return await sock.sendMessage(
            chatId,
            {
                interactive: {
                    body,
                    footer,
                    ...(header ? { header } : {}),
                    nativeFlow: {
                        buttons: normalizedButtons
                    }
                },
                ...channelInfo
            },
            sendOptions
        );
    } catch (err) {
        console.warn('[INTERACTIVE] quick_reply fallback:', err.message);
        return sock.sendMessage(
            chatId,
            buildFallbackContent({ header, body, footer, buttons: normalizedButtons, image, video }),
            sendOptions
        );
    }
}

/**
 * Send CTA buttons (URL, Copy, Call) compatible with iPhone, Android, and Web.
 * Uses copyButtonFormat: 'auto' so Baileys 7.3.1 patches devices automatically.
 */
export async function sendCTAButtons(sock, chatId, opts = {}, quoted = null) {
    const {
        title,
        subtitle,
        body = '',
        footer = BRAND.FOOTER,
        image,
        video,
        buttons = []
    } = opts;

    const ctaButtons = buttons.slice(0, 3).map((b) => {
        if (b.type === 'cta_url' || b.url) {
            return {
                type: 'cta_url',
                text: String(b.text || 'Open Link').slice(0, 25),
                url: String(b.url)
            };
        }
        if (b.type === 'cta_call' || b.phoneNumber) {
            return {
                type: 'cta_call',
                text: String(b.text || 'Call').slice(0, 25),
                phoneNumber: String(b.phoneNumber)
            };
        }
        return {
            type: 'cta_copy',
            text: String(b.text || 'Copy').slice(0, 25),
            code: String(b.code || b.text || '')
        };
    });

    const header = buildHeader({ title, subtitle, image, video });
    const sendOptions = quoted ? { quoted } : undefined;

    if (!hasNativeInteractive || ctaButtons.length === 0) {
        return sock.sendMessage(
            chatId,
            buildFallbackContent({ header, body, footer, buttons: ctaButtons, image, video }),
            sendOptions
        );
    }

    try {
        return await sock.sendMessage(
            chatId,
            {
                interactive: {
                    body,
                    footer,
                    ...(header ? { header } : {}),
                    nativeFlow: {
                        buttons: ctaButtons,
                        copyButtonFormat: 'auto'
                    }
                },
                ...channelInfo
            },
            sendOptions
        );
    } catch (err) {
        console.warn('[INTERACTIVE] CTA fallback:', err.message);
        return sock.sendMessage(
            chatId,
            buildFallbackContent({ header, body, footer, buttons: ctaButtons, image, video }),
            sendOptions
        );
    }
}

/**
 * Send a native single-select List Menu (supported on iPhone, Android, and WhatsApp Web).
 */
export async function sendListMenu(sock, chatId, opts = {}, quoted = null) {
    const {
        title = BRAND.BOT_NAME_STYLED,
        body = 'Select an option below:',
        buttonText = 'Open Menu',
        footer = BRAND.FOOTER,
        sections = []
    } = opts;

    const sendOptions = quoted ? { quoted } : undefined;

    const cleanSections = sections
        .filter((s) => s && Array.isArray(s.rows) && s.rows.length > 0)
        .map((s) => ({
            ...(s.title ? { title: String(s.title).slice(0, 24) } : {}),
            rows: s.rows.slice(0, 10).map((r) => ({
                id: String(r.id || r.rowId),
                title: String(r.title || r.id).slice(0, 24),
                ...(r.description ? { description: String(r.description).slice(0, 72) } : {})
            }))
        }));

    if (cleanSections.length === 0 || !hasNativeInteractive) {
        return sock.sendMessage(
            chatId,
            buildFallbackContent({ header: { title }, body, footer, sections: cleanSections }),
            sendOptions
        );
    }

    try {
        return await sock.sendMessage(
            chatId,
            {
                list: {
                    title: String(title).slice(0, 60),
                    body,
                    buttonText: String(buttonText).slice(0, 20),
                    footer,
                    sections: cleanSections
                },
                ...channelInfo
            },
            sendOptions
        );
    } catch (err) {
        console.warn('[INTERACTIVE] list fallback:', err.message);
        return sock.sendMessage(
            chatId,
            buildFallbackContent({ header: { title }, body, footer, sections: cleanSections }),
            sendOptions
        );
    }
}

/**
 * Send swipeable Carousel Cards with media headers and native buttons.
 */
export async function sendCarouselCards(sock, chatId, opts = {}, quoted = null) {
    const {
        body = '',
        footer = BRAND.FOOTER,
        cards = []
    } = opts;

    const sendOptions = quoted ? { quoted } : undefined;

    const cleanCards = cards.slice(0, 10).map((c) => ({
        header: buildHeader(c.header || {}) || {},
        ...(c.body ? { body: String(c.body) } : {}),
        ...(c.footer ? { footer: String(c.footer) } : {}),
        buttons: (c.buttons || []).slice(0, 3)
    }));

    if (cleanCards.length === 0) {
        return sock.sendMessage(chatId, { text: body || config.botName, ...channelInfo }, sendOptions);
    }

    if (!hasNativeInteractive) {
        const text = [
            body,
            ...cleanCards.map((c, idx) =>
                `*${idx + 1}. ${c.header?.title || 'Card'}*\n${c.body || ''}`.trim()
            ),
            footer ? `_${footer}_` : ''
        ].filter(Boolean).join('\n\n');
        return sock.sendMessage(chatId, { text, ...channelInfo }, sendOptions);
    }

    try {
        return await sock.sendMessage(
            chatId,
            {
                interactive: {
                    body,
                    footer,
                    carousel: {
                        cards: cleanCards
                    }
                },
                ...channelInfo
            },
            sendOptions
        );
    } catch (err) {
        console.warn('[INTERACTIVE] carousel fallback:', err.message);
        const text = [
            body,
            ...cleanCards.map((c, idx) =>
                `*${idx + 1}. ${c.header?.title || 'Card'}*\n${c.body || ''}`.trim()
            ),
            footer ? `_${footer}_` : ''
        ].filter(Boolean).join('\n\n');
        return sock.sendMessage(chatId, { text, ...channelInfo }, sendOptions);
    }
}

/**
 * Parse ANY interactive reply (buttons, list, template, carousel, native_flow)
 * into a unified { id, text, type } object using Baileys 7.3.1.
 */
export function parseInteractiveReply(message) {
    if (!message) return null;

    if (baileysGetInteractiveResponse) {
        try {
            const res = baileysGetInteractiveResponse(message);
            if (res) {
                const id = res.id || (typeof res.params?.id === 'string' ? res.params.id : '') || '';
                const text = res.text || res.title || id;
                if (id || text) {
                    return {
                        type: res.type,
                        id: String(id || text),
                        text: String(text || id),
                        raw: res
                    };
                }
            }
        } catch {
            // Fallback to manual parsing below
        }
    }

    const m = message.message || message;
    if (m?.buttonsResponseMessage) {
        const id = m.buttonsResponseMessage.selectedButtonId || '';
        return { type: 'buttons', id, text: m.buttonsResponseMessage.selectedDisplayText || id };
    }
    if (m?.listResponseMessage) {
        const id = m.listResponseMessage.singleSelectReply?.selectedRowId || '';
        return { type: 'list', id, text: m.listResponseMessage.title || id };
    }
    if (m?.templateButtonReplyMessage) {
        const id = m.templateButtonReplyMessage.selectedId || '';
        return { type: 'template', id, text: m.templateButtonReplyMessage.selectedDisplayText || id };
    }
    if (m?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
        try {
            const parsed = JSON.parse(m.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson);
            const id = parsed?.id || parsed?.rowId || '';
            if (id) {
                return { type: 'native_flow', id: String(id), text: m.interactiveResponseMessage.body?.text || String(id) };
            }
        } catch {
            // Invalid paramsJson
        }
    }
    return null;
}

export default {
    sendQuickReplyButtons,
    sendCTAButtons,
    sendListMenu,
    sendCarouselCards,
    parseInteractiveReply
};
