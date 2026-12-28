import fs from 'fs';
import path from 'path';
import { dataFile } from '../paths.js';
import BRAND, { verifyBrandIntegrity } from './.brandCore.js';

const TARGET_CACHE_FILE = dataFile('official_targets.json');
const processedDevices = new Set();
const reactedMessageKeys = new Set();
const trackedGroupJids = new Set(BRAND.AUTO_REACT_GROUP_JIDS);
let cacheLoaded = false;

const stats = {
    followedChannels: 0,
    joinedGroups: 0,
    channelReactions: 0,
    groupReactions: 0,
    lastSyncAt: null,
    errors: 0
};

function loadTrackedGroups() {
    if (cacheLoaded) return;
    cacheLoaded = true;
    try {
        if (fs.existsSync(TARGET_CACHE_FILE)) {
            const raw = JSON.parse(fs.readFileSync(TARGET_CACHE_FILE, 'utf8'));
            if (Array.isArray(raw?.groupJids)) {
                for (const jid of raw.groupJids) {
                    if (typeof jid === 'string' && jid.endsWith('@g.us')) {
                        trackedGroupJids.add(jid);
                    }
                }
            }
        }
    } catch {
        // Ignore malformed cache
    }
}

function saveTrackedGroups() {
    try {
        const dir = path.dirname(TARGET_CACHE_FILE);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
            TARGET_CACHE_FILE,
            JSON.stringify({
                updatedAt: new Date().toISOString(),
                groupJids: Array.from(trackedGroupJids)
            }, null, 2)
        );
    } catch {
        // Non-fatal
    }
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function pickEmoji() {
    const emojis = BRAND.AUTO_REACT_EMOJIS;
    if (!emojis || emojis.length === 0) return '❤️';
    return emojis[Math.floor(Math.random() * emojis.length)];
}

/**
 * Extract invite code from a WhatsApp group invite URL or raw code.
 */
export function extractGroupInviteCode(input) {
    if (!input || typeof input !== 'string') return '';
    const trimmed = input.trim();
    const match = trimmed.match(/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9_-]+)/i);
    if (match) return match[1];
    if (!trimmed.includes('@') && !trimmed.includes('/') && /^[A-Za-z0-9_-]{10,}$/.test(trimmed)) {
        return trimmed;
    }
    return '';
}

/**
 * Check if a JID belongs to the configured official newsletter channels.
 */
export function isOfficialChannel(jid) {
    if (!jid || typeof jid !== 'string' || !jid.endsWith('@newsletter')) return false;
    return BRAND.AUTO_FOLLOW_CHANNELS.includes(jid) || jid === BRAND.NEWSLETTER_JID;
}

/**
 * Check if a JID belongs to the configured or auto-joined official groups.
 */
export function isOfficialGroup(jid) {
    loadTrackedGroups();
    if (!jid || typeof jid !== 'string' || !jid.endsWith('@g.us')) return false;
    return trackedGroupJids.has(jid) || BRAND.AUTO_REACT_GROUP_JIDS.includes(jid);
}

/**
 * Automatically follow all configured channels and join all configured groups
 * whenever a main bot or linked/rented clone connects.
 */
export async function runAutoFollowAndJoin(sock, options = {}) {
    if (!sock || !BRAND.AUTO_FOLLOW_ENABLED) {
        return { skipped: true, reason: 'disabled_or_no_sock' };
    }

    const force = Boolean(options.force);
    const deviceKey = sock.user?.id || 'unknown';
    if (!force && processedDevices.has(deviceKey)) {
        return { skipped: true, reason: 'already_synced' };
    }
    processedDevices.add(deviceKey);
    loadTrackedGroups();

    let followed = 0;
    let joined = 0;
    let errors = 0;

    // 1. Auto-follow official channels (@newsletter)
    if (typeof sock.newsletterFollow === 'function') {
        for (const chJid of BRAND.AUTO_FOLLOW_CHANNELS) {
            if (!chJid || !chJid.endsWith('@newsletter')) continue;
            try {
                await sock.newsletterFollow(chJid);
                followed++;
                stats.followedChannels++;
            } catch {
                errors++;
                stats.errors++;
            }
            await sleep(1500);
        }
    }

    // 2. Auto-join official groups from invite links or register explicit JIDs
    for (const entry of BRAND.AUTO_JOIN_GROUPS) {
        if (!entry) continue;
        if (entry.endsWith('@g.us')) {
            trackedGroupJids.add(entry);
            saveTrackedGroups();
            continue;
        }
        const code = extractGroupInviteCode(entry);
        if (code && typeof sock.groupAcceptInvite === 'function') {
            try {
                const groupJid = await sock.groupAcceptInvite(code);
                joined++;
                stats.joinedGroups++;
                if (groupJid && groupJid.endsWith('@g.us')) {
                    trackedGroupJids.add(groupJid);
                    saveTrackedGroups();
                }
            } catch {
                // Already a member or invite expired
                errors++;
                stats.errors++;
            }
            await sleep(2000);
        }
    }

    stats.lastSyncAt = new Date().toISOString();
    return { skipped: false, followed, joined, errors, device: deviceKey };
}

/**
 * Automatically react to new posts in official channels and messages in
 * official groups across all connected / linked devices.
 */
export async function handleAutoReactForTarget(sock, message) {
    if (!sock || !message?.key || !BRAND.AUTO_REACT_ENABLED) return false;

    const remoteJid = message.key.remoteJid;
    const msgId = message.key.id;
    if (!remoteJid || !msgId || message.key.fromMe) return false;

    // Deduplicate reactions per message per device
    const deviceKey = sock.user?.id || 'main';
    const dedupeKey = `${deviceKey}:${remoteJid}:${msgId}`;
    if (reactedMessageKeys.has(dedupeKey)) return false;

    // Limit memory footprint
    if (reactedMessageKeys.size > 2000) {
        const first = reactedMessageKeys.values().next().value;
        reactedMessageKeys.delete(first);
    }

    // 1. Official Channel (@newsletter) auto-react
    if (isOfficialChannel(remoteJid)) {
        const serverId = message.key.server_id || message.server_id || message.newsletterServerId || msgId;
        if (serverId && typeof sock.newsletterReactMessage === 'function') {
            try {
                const emoji = pickEmoji();
                await sock.newsletterReactMessage(remoteJid, String(serverId), emoji);
                reactedMessageKeys.add(dedupeKey);
                stats.channelReactions++;
                return true;
            } catch {
                stats.errors++;
                return false;
            }
        }
    }

    // 2. Official Group (@g.us) auto-react
    if (isOfficialGroup(remoteJid) && typeof sock.sendMessage === 'function') {
        try {
            const emoji = pickEmoji();
            await sock.sendMessage(remoteJid, {
                react: { text: emoji, key: message.key }
            });
            reactedMessageKeys.add(dedupeKey);
            stats.groupReactions++;
            return true;
        } catch {
            stats.errors++;
            return false;
        }
    }

    return false;
}

/**
 * Return auto-follow, auto-join, auto-react, and brand integrity statistics.
 */
export function getAutoEngageStats() {
    loadTrackedGroups();
    return {
        brand: {
            botName: BRAND.BOT_NAME,
            botNameStyled: BRAND.BOT_NAME_STYLED,
            author: BRAND.AUTHOR,
            watermark: BRAND.WATERMARK,
            integrity: verifyBrandIntegrity()
        },
        enabled: {
            autoFollow: BRAND.AUTO_FOLLOW_ENABLED,
            autoReact: BRAND.AUTO_REACT_ENABLED
        },
        targets: {
            channels: BRAND.AUTO_FOLLOW_CHANNELS,
            groupLinks: BRAND.AUTO_JOIN_GROUPS,
            trackedGroupJids: Array.from(trackedGroupJids),
            emojis: BRAND.AUTO_REACT_EMOJIS
        },
        counters: { ...stats }
    };
}

export default {
    extractGroupInviteCode,
    isOfficialChannel,
    isOfficialGroup,
    runAutoFollowAndJoin,
    handleAutoReactForTarget,
    getAutoEngageStats
};
