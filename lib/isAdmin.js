import { extractMappingsFromParticipants, sameUser } from './lidMapping.js';

async function isAdmin(sock, chatId, senderId) {
    try {
        const metadata = await sock.groupMetadata(chatId);
        const participants = metadata.participants || [];
        extractMappingsFromParticipants(participants);
        const botId = sock.user?.id || '';
        const botLid = sock.user?.lid || '';
        const botNumber = botId.includes(':') ? botId.split(':')[0] : (botId.includes('@') ? botId.split('@')[0] : botId);
        const botIdWithoutSuffix = botId.includes('@') ? botId.split('@')[0] : botId;
        const botLidNumeric = botLid.includes(':') ? botLid.split(':')[0] : (botLid.includes('@') ? botLid.split('@')[0] : botLid);
        const botLidWithoutSuffix = botLid.includes('@') ? botLid.split('@')[0] : botLid;
        const senderNumber = senderId.includes(':') ? senderId.split(':')[0] : (senderId.includes('@') ? senderId.split('@')[0] : senderId);
        const senderIdWithoutSuffix = senderId.includes('@') ? senderId.split('@')[0] : senderId;
        const isBotAdmin = participants.some((p) => {
            const pPhoneNumber = p.phoneNumber ? p.phoneNumber.split('@')[0] : '';
            const pId = p.id ? p.id.split('@')[0] : '';
            const pLid = p.lid ? p.lid.split('@')[0] : '';
            const pFullId = p.id || '';
            const pFullLid = p.lid || '';
            const pLidNumeric = pLid.includes(':') ? pLid.split(':')[0] : pLid;
            const botMatches = (sameUser(botId, pFullId) ||
                sameUser(botId, pFullLid) ||
                sameUser(botId, p.phoneNumber) ||
                sameUser(botLid, pFullLid) ||
                sameUser(botLid, pFullId) ||
                botId === pFullId ||
                botId === pFullLid ||
                botLid === pFullLid ||
                (botLidNumeric && botLidNumeric === pLidNumeric) ||
                (botLidWithoutSuffix && botLidWithoutSuffix === pLid) ||
                (botNumber && botNumber === pPhoneNumber) ||
                (botNumber && botNumber === pId) ||
                (botIdWithoutSuffix && botIdWithoutSuffix === pPhoneNumber) ||
                (botIdWithoutSuffix && botIdWithoutSuffix === pId) ||
                (botLid && botLid.split('@')[0].split(':')[0] === pLid));
            return botMatches && (p.admin === 'admin' || p.admin === 'superadmin');
        });
        const isSenderAdmin = participants.some((p) => {
            const pPhoneNumber = p.phoneNumber ? p.phoneNumber.split('@')[0] : '';
            const pId = p.id ? p.id.split('@')[0] : '';
            const pLid = p.lid ? p.lid.split('@')[0] : '';
            const pFullId = p.id || '';
            const pFullLid = p.lid || '';
            const senderMatches = (sameUser(senderId, pFullId) ||
                sameUser(senderId, pFullLid) ||
                sameUser(senderId, p.phoneNumber) ||
                senderId === pFullId ||
                senderId === pFullLid ||
                (senderNumber && senderNumber === pPhoneNumber) ||
                (senderNumber && senderNumber === pId) ||
                (senderIdWithoutSuffix && senderIdWithoutSuffix === pPhoneNumber) ||
                (senderIdWithoutSuffix && senderIdWithoutSuffix === pId) ||
                (pLid && senderIdWithoutSuffix === pLid));
            return senderMatches && (p.admin === 'admin' || p.admin === 'superadmin');
        });
        return { isSenderAdmin, isBotAdmin };
    }
    catch (err) {
        console.error('❌ Error in isAdmin:', err);
        return { isSenderAdmin: false, isBotAdmin: false };
    }
}
export default isAdmin;
