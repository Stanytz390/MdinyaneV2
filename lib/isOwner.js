import config from '../config.js';
import { isSudo } from './index.js';
import { cleanNumber, isLid, resolveLidToPn, recordMapping } from './lidMapping.js';
function cleanJid(jid) {
    return cleanNumber(jid);
}
/**
 * Check if user is owner or sudo
 */
async function isOwnerOrSudo(senderId, sock = null, chatId = null) {
    const ownerNumberClean = cleanJid(config.ownerNumber);
    const senderIdClean = cleanJid(senderId);
    if (senderIdClean === ownerNumberClean) {
        return true;
    }
    const isSudoUser = await isSudo(senderId);
    if (isSudoUser) {
        return true;
    }
    if (isLid(senderId)) {
        try {
            const resolvedPn = await resolveLidToPn(senderId, sock, chatId);
            if (resolvedPn && resolvedPn !== senderId) {
                if (cleanJid(resolvedPn) === ownerNumberClean || await isSudo(resolvedPn)) {
                    return true;
                }
            }
        }
        catch {
        }
    }
    if (sock && chatId && chatId.endsWith('@g.us') && senderId?.includes('@lid')) {
        try {
            const metadata = await sock.groupMetadata(chatId);
            const participants = metadata.participants || [];
            const participant = participants.find((p) => p.lid === senderId || p.id === senderId);
            if (participant) {
                const realId = participant.phoneNumber || participant.id;
                if (participant.lid && realId) {
                    recordMapping(participant.lid, realId);
                }
                const pRealIdClean = cleanJid(realId);
                if (pRealIdClean === ownerNumberClean || await isSudo(realId)) {
                    return true;
                }
            }
        }
        catch {
        }
    }
    return false;
}
/**
 * Check if user is ONLY owner
 */
function isOwnerOnly(senderId) {
    const ownerNumberClean = cleanJid(config.ownerNumber);
    const senderIdClean = cleanJid(senderId);
    return senderIdClean === ownerNumberClean;
}
/**
 * Helper for commands to show clean names/numbers
 * Usage: getCleanName(jid, sock)
 */
async function getCleanName(jid, sock) {
    if (!jid)
        return 'Unknown';
    const cleanNumber = cleanJid(jid);
    try {
        if (sock) {
            const contact = await sock.onWhatsApp(jid);
            if (contact && contact[0] && contact[0].exists) {
                return cleanNumber;
            }
        }
    }
    catch (e) { }
    return cleanNumber;
}
export default isOwnerOrSudo;
export { isOwnerOnly };
export { cleanJid };
export { getCleanName };
