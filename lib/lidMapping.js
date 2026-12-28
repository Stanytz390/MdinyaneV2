import fs from 'fs';
import path from 'path';
import * as baileys from '@whiskeysockets/baileys';
import { dataFile } from './paths.js';

const areJidsSameUser = baileys.areJidsSameUser || ((a, b) => a === b);
const isHostedLidUser = baileys.isHostedLidUser || ((jid) => typeof jid === 'string' && jid.endsWith('@hosted.lid'));
const isLidUser = baileys.isLidUser || ((jid) => typeof jid === 'string' && jid.endsWith('@lid'));
const isPnUser = baileys.isPnUser || ((jid) => typeof jid === 'string' && jid.endsWith('@s.whatsapp.net'));
const jidDecode = baileys.jidDecode || (() => null);
const jidNormalizedUser = baileys.jidNormalizedUser || ((jid) => (typeof jid === 'string' ? jid.replace(/:\d+@/, '@') : ''));

const LID_MAP_FILE = dataFile('lid_map.json');
const lidToPn = new Map();
const pnToLid = new Map();
let loaded = false;
let saveTimer = null;

function ensureLoaded() {
    if (loaded) return;
    loaded = true;
    try {
        if (fs.existsSync(LID_MAP_FILE)) {
            const raw = JSON.parse(fs.readFileSync(LID_MAP_FILE, 'utf8'));
            if (raw && typeof raw === 'object') {
                const entries = raw.lidToPn || raw;
                for (const [lid, pn] of Object.entries(entries)) {
                    if (typeof lid === 'string' && typeof pn === 'string' && lid && pn) {
                        const normLid = normalizeJid(lid);
                        const normPn = normalizeJid(pn);
                        if (isLid(normLid) && isPn(normPn)) {
                            lidToPn.set(normLid, normPn);
                            pnToLid.set(normPn, normLid);
                        }
                    }
                }
            }
        }
    } catch {
        // Ignore malformed cache file and start fresh
    }
}

function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
        saveTimer = null;
        try {
            const dir = path.dirname(LID_MAP_FILE);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            const payload = {
                updatedAt: new Date().toISOString(),
                total: lidToPn.size,
                lidToPn: Object.fromEntries(lidToPn.entries())
            };
            fs.writeFileSync(LID_MAP_FILE, JSON.stringify(payload, null, 2));
        } catch {
            // Non-fatal persistence failure
        }
    }, 500);
}

/**
 * Strip device suffix and domain, returning just the numeric/user part.
 */
export function cleanNumber(jid) {
    if (!jid || typeof jid !== 'string') return '';
    return jid.split(':')[0].split('@')[0];
}

/**
 * Safely normalize a WhatsApp JID using Baileys jidNormalizedUser.
 */
export function normalizeJid(jid) {
    if (!jid || typeof jid !== 'string') return '';
    try {
        return jidNormalizedUser(jid);
    } catch {
        const decoded = jidDecode(jid);
        if (decoded?.user && decoded?.server) {
            return `${decoded.user}@${decoded.server}`;
        }
        return jid.replace(/:\d+@/, '@');
    }
}

/**
 * True when the JID is a standard or hosted WhatsApp LID.
 */
export function isLid(jid) {
    if (!jid || typeof jid !== 'string') return false;
    try {
        return Boolean(isLidUser?.(jid) || isHostedLidUser?.(jid) || jid.endsWith('@lid'));
    } catch {
        return jid.endsWith('@lid');
    }
}

/**
 * True when the JID is a phone-number JID (@s.whatsapp.net).
 */
export function isPn(jid) {
    if (!jid || typeof jid !== 'string') return false;
    try {
        return Boolean(isPnUser?.(jid) || jid.endsWith('@s.whatsapp.net'));
    } catch {
        return jid.endsWith('@s.whatsapp.net');
    }
}

/**
 * Store a bidirectional LID <-> PN mapping in memory and disk cache.
 */
export function recordMapping(lid, pn) {
    ensureLoaded();
    if (!lid || !pn) return false;
    let normLid = normalizeJid(lid);
    let normPn = normalizeJid(pn);

    // Handle swapped argument order gracefully
    if (isPn(normLid) && isLid(normPn)) {
        [normLid, normPn] = [normPn, normLid];
    }

    if (!isLid(normLid) || !isPn(normPn)) return false;

    const changed = lidToPn.get(normLid) !== normPn || pnToLid.get(normPn) !== normLid;
    if (changed) {
        lidToPn.set(normLid, normPn);
        pnToLid.set(normPn, normLid);
        scheduleSave();
    }
    return changed;
}

/**
 * Bulk-extract LID <-> PN mappings from Baileys contacts arrays.
 */
export function extractMappingsFromContacts(contacts = []) {
    if (!Array.isArray(contacts)) return 0;
    let count = 0;
    for (const c of contacts) {
        if (!c || typeof c !== 'object') continue;
        const id = c.id || '';
        const lid = c.lid || (isLid(id) ? id : '');
        const pn = c.phoneNumber || c.jid || (isPn(id) ? id : '');
        if (lid && pn && recordMapping(lid, pn)) {
            count++;
        }
    }
    return count;
}

/**
 * Bulk-extract LID <-> PN mappings from group metadata participants.
 */
export function extractMappingsFromParticipants(participants = []) {
    if (!Array.isArray(participants)) return 0;
    let count = 0;
    for (const p of participants) {
        if (!p || typeof p !== 'object') continue;
        const lid = p.lid || (isLid(p.id) ? p.id : '');
        const pn = p.phoneNumber || (isPn(p.id) ? p.id : '');
        if (lid && pn && recordMapping(lid, pn)) {
            count++;
        }
    }
    return count;
}

/**
 * Extract LID <-> PN mappings from an incoming Baileys v7 message key.
 */
export function extractMappingsFromMessage(message) {
    if (!message?.key) return 0;
    let count = 0;
    const k = message.key;
    if (k.remoteJid && k.remoteJidAlt && recordMapping(k.remoteJid, k.remoteJidAlt)) {
        count++;
    }
    if (k.participant && k.participantAlt && recordMapping(k.participant, k.participantAlt)) {
        count++;
    }
    if (k.senderLid && k.senderPn && recordMapping(k.senderLid, k.senderPn)) {
        count++;
    }
    return count;
}

/**
 * Handle Baileys v7 `lid-mapping.update` event payloads.
 */
export function handleLidMappingUpdate(update) {
    if (!update) return 0;
    if (Array.isArray(update)) {
        let count = 0;
        for (const item of update) {
            if (item?.lid && item?.pn && recordMapping(item.lid, item.pn)) {
                count++;
            }
        }
        return count;
    }
    if (update.lid && update.pn) {
        return recordMapping(update.lid, update.pn) ? 1 : 0;
    }
    return 0;
}

/**
 * Resolve a @lid JID to a @s.whatsapp.net phone JID using cache,
 * Baileys signalRepository.lidMapping, contacts store, and group metadata.
 */
export async function resolveLidToPn(jid, sock = null, chatId = null) {
    ensureLoaded();
    if (!jid) return '';
    const norm = normalizeJid(jid);
    if (isPn(norm)) return norm;
    if (!isLid(norm)) return norm;

    // 1. Local cache
    const cached = lidToPn.get(norm);
    if (cached) return cached;

    // 2. Baileys 7 native LIDMappingStore
    if (sock?.signalRepository?.lidMapping?.getPNForLID) {
        try {
            const resolved = await sock.signalRepository.lidMapping.getPNForLID(norm);
            if (resolved && isPn(resolved)) {
                const normPn = normalizeJid(resolved);
                recordMapping(norm, normPn);
                return normPn;
            }
        } catch {
            // Fall through to contacts/group metadata
        }
    }

    // 3. Contacts store
    if (sock?.store?.contacts) {
        const lidUser = cleanNumber(norm);
        for (const [k, v] of Object.entries(sock.store.contacts)) {
            const cLid = v?.lid ? normalizeJid(v.lid) : '';
            if (cLid === norm || (cLid && cleanNumber(cLid) === lidUser)) {
                const candidate = v?.phoneNumber || k;
                if (isPn(candidate)) {
                    const normPn = normalizeJid(candidate);
                    recordMapping(norm, normPn);
                    return normPn;
                }
            }
        }
    }

    // 4. Group metadata participants
    if (sock?.groupMetadata && chatId && chatId.endsWith('@g.us')) {
        try {
            const metadata = await sock.groupMetadata(chatId);
            const participants = metadata?.participants || [];
            extractMappingsFromParticipants(participants);
            const found = lidToPn.get(norm);
            if (found) return found;
            const lidUser = cleanNumber(norm);
            const match = participants.find(p =>
                (p.lid && cleanNumber(p.lid) === lidUser) ||
                (p.id && cleanNumber(p.id) === lidUser)
            );
            if (match) {
                const candidate = match.phoneNumber || (isPn(match.id) ? match.id : '');
                if (candidate) {
                    const normPn = normalizeJid(candidate);
                    recordMapping(norm, normPn);
                    return normPn;
                }
            }
        } catch {
            // Ignore group metadata lookup failure
        }
    }

    return norm;
}

/**
 * Reverse-resolve a @s.whatsapp.net phone JID to a @lid JID.
 */
export async function resolvePnToLid(jid, sock = null, chatId = null) {
    ensureLoaded();
    if (!jid) return '';
    const norm = normalizeJid(jid);
    if (isLid(norm)) return norm;

    // Normalize bare phone number to PN JID
    const pnJid = isPn(norm) ? norm : `${cleanNumber(norm)}@s.whatsapp.net`;

    // 1. Local cache
    const cached = pnToLid.get(pnJid);
    if (cached) return cached;

    // 2. Baileys 7 native LIDMappingStore
    if (sock?.signalRepository?.lidMapping?.getLIDForPN) {
        try {
            const resolved = await sock.signalRepository.lidMapping.getLIDForPN(pnJid);
            if (resolved && isLid(resolved)) {
                const normLid = normalizeJid(resolved);
                recordMapping(normLid, pnJid);
                return normLid;
            }
        } catch {
            // Fall through
        }
    }

    // 3. Contacts store
    if (sock?.store?.contacts) {
        const contact = sock.store.contacts[pnJid];
        if (contact?.lid && isLid(contact.lid)) {
            const normLid = normalizeJid(contact.lid);
            recordMapping(normLid, pnJid);
            return normLid;
        }
    }

    // 4. Group metadata participants
    if (sock?.groupMetadata && chatId && chatId.endsWith('@g.us')) {
        try {
            const metadata = await sock.groupMetadata(chatId);
            extractMappingsFromParticipants(metadata?.participants || []);
            return pnToLid.get(pnJid) || '';
        } catch {
            // Ignore
        }
    }

    return '';
}

/**
 * Check whether two JIDs belong to the same WhatsApp user,
 * accounting for device suffixes and cached LID <-> PN mappings.
 */
export function sameUser(jidA, jidB) {
    ensureLoaded();
    if (!jidA || !jidB) return false;
    const normA = normalizeJid(jidA);
    const normB = normalizeJid(jidB);
    if (!normA || !normB) return false;
    if (normA === normB) return true;
    try {
        if (areJidsSameUser(normA, normB)) return true;
    } catch {
        // Fallback to string comparison
    }
    if (cleanNumber(normA) && cleanNumber(normA) === cleanNumber(normB) &&
        ((isLid(normA) && isLid(normB)) || (isPn(normA) && isPn(normB)))) {
        return true;
    }
    // Cross-check LID <-> PN mapping cache
    if (lidToPn.get(normA) === normB || lidToPn.get(normB) === normA) return true;
    if (pnToLid.get(normA) === normB || pnToLid.get(normB) === normA) return true;
    return false;
}

/**
 * Sync all participants of a group into the persistent LID mapping cache.
 */
export async function syncGroupMappings(sock, chatId) {
    if (!sock?.groupMetadata || !chatId?.endsWith('@g.us')) {
        return { synced: 0, totalParticipants: 0 };
    }
    const metadata = await sock.groupMetadata(chatId);
    const participants = metadata?.participants || [];
    const synced = extractMappingsFromParticipants(participants);
    return {
        synced,
        totalParticipants: participants.length,
        subject: metadata?.subject || chatId
    };
}

/**
 * Return cache statistics for status & diagnostic commands.
 */
export function getMappingStats() {
    ensureLoaded();
    return {
        totalMappings: lidToPn.size,
        cacheFile: LID_MAP_FILE,
        sample: Array.from(lidToPn.entries()).slice(0, 5).map(([lid, pn]) => ({ lid, pn }))
    };
}

export default {
    cleanNumber,
    normalizeJid,
    isLid,
    isPn,
    recordMapping,
    extractMappingsFromContacts,
    extractMappingsFromParticipants,
    extractMappingsFromMessage,
    handleLidMappingUpdate,
    resolveLidToPn,
    resolvePnToLid,
    sameUser,
    syncGroupMappings,
    getMappingStats
};
