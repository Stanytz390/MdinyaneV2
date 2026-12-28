import crypto from 'crypto';

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  MDINYANE V2 — PROTECTED CORE BRAND & AUTO-ENGAGE REGISTRY
 *  Author: StanyTz  |  Owner-Locked Module (Deep-Frozen)
 *
 *  ▶ HOW TO ADD YOUR CHANNELS & GROUPS:
 *    Paste your Channel JIDs (`...@newsletter`) and Group invite links
 *    (`https://chat.whatsapp.com/...`) or Group JIDs (`...@g.us`) below,
 *    OR set them in your host env vars:
 *      AUTO_FOLLOW_CHANNELS=120363...@newsletter,120363...@newsletter
 *      AUTO_JOIN_GROUPS=https://chat.whatsapp.com/ABC,https://chat.whatsapp.com/XYZ
 *      AUTO_REACT_EMOJIS=❤️,🔥,👍,⚡,👑
 * ═══════════════════════════════════════════════════════════════════════
 */

function parseList(envValue, fallback = []) {
    if (typeof envValue === 'string' && envValue.trim().length > 0) {
        return envValue
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);
    }
    return fallback;
}

function deepFreeze(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    Object.freeze(obj);
    for (const key of Object.keys(obj)) {
        deepFreeze(obj[key]);
    }
    return obj;
}

const RAW_BRAND = {
    BOT_NAME: 'MDINYANE V2',
    BOT_NAME_STYLED: 'ᴍᴅɪɴʏᴀɴᴇ ᴠ2',
    BOT_TAGLINE: 'ɴᴇxᴛ-ɢᴇɴ ᴍᴜʟᴛɪ-ᴅᴇᴠɪᴄᴇ ᴡʜᴀᴛsᴀᴘᴘ ʙᴏᴛ',
    AUTHOR: 'StanyTz',
    AUTHOR_STYLED: 'sᴛᴀɴʏᴛᴢ',
    VERSION: '2.0.0',
    WATERMARK: '© 2026 ᴍᴅɪɴʏᴀɴᴇ ᴠ2 • ʙʏ sᴛᴀɴʏᴛᴢ',
    FOOTER: '⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴍᴅɪɴʏᴀɴᴇ ᴠ2  |  ᴀᴜᴛʜᴏʀ: sᴛᴀɴʏᴛᴢ',
    FOOTER_SHORT: 'ᴍᴅɪɴʏᴀɴᴇ ᴠ2 • ʙʏ sᴛᴀɴʏᴛᴢ',
    NEWSLETTER_JID: '120363404317544295@newsletter',
    NEWSLETTER_NAME: 'ᴍᴅɪɴʏᴀɴᴇ ᴠ2 • ᴏғғɪᴄɪᴀʟ ᴄʜᴀɴɴᴇʟ',
    CHANNEL_LINK: 'https://whatsapp.com/channel/0029Vb7fzu4EwEjmsD4Tzs1p',
    GITHUB_LINK: 'https://github.com/Stanytz390/MdinyaneV2',
    AUTO_FOLLOW_ENABLED: process.env.AUTO_FOLLOW_ENABLED !== 'false',
    AUTO_REACT_ENABLED: process.env.AUTO_REACT_ENABLED !== 'false',
    // ── BOSS TARGETS: Put your Channel JIDs (@newsletter) here ──────────
    AUTO_FOLLOW_CHANNELS: parseList(process.env.AUTO_FOLLOW_CHANNELS, [
        '120363404317544295@newsletter'
        // Add more channels here, e.g.:
        // '120363XXXXXXXXXXXX@newsletter'
    ]),
    // ── BOSS TARGETS: Put your Group invite links or @g.us JIDs here ────
    AUTO_JOIN_GROUPS: parseList(process.env.AUTO_JOIN_GROUPS, [
        // Example:
        // 'https://chat.whatsapp.com/YOUR_GROUP_INVITE_CODE'
    ]),
    // ── BOSS TARGETS: Explicit Group JIDs (@g.us) for auto-react ────────
    AUTO_REACT_GROUP_JIDS: parseList(process.env.AUTO_REACT_GROUP_JIDS, [
        // Example:
        // '120363XXXXXXXXXXXX@g.us'
    ]),
    // ── Auto-React Emoji Rotation ───────────────────────────────────────
    AUTO_REACT_EMOJIS: parseList(process.env.AUTO_REACT_EMOJIS, [
        '❤️', '🔥', '👍', '😍', '⚡', '✨', '👑', '💯'
    ])
};

const BRAND = deepFreeze(RAW_BRAND);

const EXPECTED_SIGNATURE = crypto
    .createHash('sha256')
    .update(JSON.stringify({
        BOT_NAME: BRAND.BOT_NAME,
        AUTHOR: BRAND.AUTHOR,
        NEWSLETTER_JID: BRAND.NEWSLETTER_JID,
        WATERMARK: BRAND.WATERMARK
    }))
    .digest('hex');

const SMALL_CAPS_MAP = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
    j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
    s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

/**
 * Convert plain ASCII text into clean stylish small-caps Unicode font.
 */
export function toSmallCaps(text = '') {
    return String(text)
        .toLowerCase()
        .split('')
        .map((ch) => SMALL_CAPS_MAP[ch] || ch)
        .join('');
}

/**
 * Verify that core brand identity fields have not been mutated at runtime.
 */
export function verifyBrandIntegrity() {
    const current = crypto
        .createHash('sha256')
        .update(JSON.stringify({
            BOT_NAME: BRAND.BOT_NAME,
            AUTHOR: BRAND.AUTHOR,
            NEWSLETTER_JID: BRAND.NEWSLETTER_JID,
            WATERMARK: BRAND.WATERMARK
        }))
        .digest('hex');
    return {
        valid: current === EXPECTED_SIGNATURE,
        signature: EXPECTED_SIGNATURE.slice(0, 12),
        locked: Object.isFrozen(BRAND)
    };
}

/**
 * Build the official forwarded-newsletter contextInfo used across bot replies.
 */
export function buildChannelContext(overrides = {}) {
    return {
        forwardingScore: 999,
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
            newsletterJid: BRAND.NEWSLETTER_JID,
            newsletterName: BRAND.NEWSLETTER_NAME,
            serverMessageId: -1
        },
        ...overrides
    };
}

/**
 * Build a crisp watermark footer block for menus and stylish cards.
 */
export function buildWatermarkBlock() {
    return [
        `┌─────────────────────`,
        `│ 👑 *${BRAND.BOT_NAME_STYLED}*`,
        `│ ✍️ *${toSmallCaps('author')}:* ${BRAND.AUTHOR_STYLED}`,
        `│ ${BRAND.WATERMARK}`,
        `└─────────────────────`
    ].join('\n');
}

export function getProtectedBrand() {
    return BRAND;
}

export default BRAND;
