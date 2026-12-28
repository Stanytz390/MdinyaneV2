import {
    cleanNumber,
    getMappingStats,
    isLid,
    normalizeJid,
    resolveLidToPn,
    resolvePnToLid,
    syncGroupMappings
} from '../lib/lidMapping.js';
import { sendCTAButtons, sendQuickReplyButtons } from '../lib/interactive.js';

export default {
    command: 'lidmap',
    aliases: ['lid', 'resolveid', 'pn2lid', 'lid2pn', 'myid'],
    category: 'tools',
    description: 'Resolve WhatsApp LID <-> Phone JID mappings and inspect LID cache',
    usage: '.lidmap [stats | sync | <number/@lid/@mention>]',
    async handler(sock, message, args, context) {
        const { chatId, isGroup, config } = context;
        const prefix = config?.prefixes?.[0] || '.';
        const sub = args[0]?.toLowerCase();

        try {
            // Subcommand: cache statistics
            if (sub === 'stats') {
                const stats = getMappingStats();
                let body = `╭━━『 *🔗 LID MAPPING STATS* 』━⬣\n`;
                body += `┃ 📦 *Total Cached:* ${stats.totalMappings}\n`;
                if (stats.sample.length > 0) {
                    body += `┣━━━━━━━━━━━━━━⬣\n`;
                    stats.sample.forEach((s, i) => {
                        body += `┃ ${i + 1}. \`${cleanNumber(s.lid)}\` ⇄ \`${cleanNumber(s.pn)}\`\n`;
                    });
                } else {
                    body += `┃ _No mappings cached yet._\n`;
                    body += `┃ _Run ${prefix}lidmap sync in a group!_\n`;
                }
                body += `╰━━━━━━━━━━━━━━⬣`;

                return await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: 'LID Mapping Cache',
                        body,
                        footer: config.botName,
                        buttons: [
                            ...(isGroup ? [{ id: `${prefix}lidmap sync`, text: '🔄 Sync Group' }] : []),
                            { id: `${prefix}lidmap`, text: '🪪 My ID' },
                            { id: `${prefix}menu`, text: '📜 Menu' }
                        ]
                    },
                    message
                );
            }

            // Subcommand: sync all participants of current group into cache
            if (sub === 'sync') {
                if (!isGroup) {
                    return await sock.sendMessage(
                        chatId,
                        { text: 'ℹ️ *Use* `.lidmap sync` *inside a WhatsApp group.*' },
                        { quoted: message }
                    );
                }
                const res = await syncGroupMappings(sock, chatId);
                const stats = getMappingStats();
                const body =
                    `╭━━『 *✅ GROUP LID SYNC* 』━⬣\n` +
                    `┃ 👥 *Group:* ${res.subject || chatId}\n` +
                    `┃ 👤 *Participants:* ${res.totalParticipants}\n` +
                    `┃ 🆕 *New Mappings:* ${res.synced}\n` +
                    `┃ 📦 *Total Cached:* ${stats.totalMappings}\n` +
                    `╰━━━━━━━━━━━━━━⬣`;
                return await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: 'LID Sync Complete',
                        body,
                        footer: config.botName,
                        buttons: [
                            { id: `${prefix}lidmap stats`, text: '📊 Stats' },
                            { id: `${prefix}lidmap`, text: '🪪 My ID' }
                        ]
                    },
                    message
                );
            }

            // Determine target JID (quoted, mentioned, arg, or sender)
            const ctxInfo = message.message?.extendedTextMessage?.contextInfo;
            let target =
                ctxInfo?.participant ||
                ctxInfo?.mentionedJid?.[0] ||
                (args[0] ? args[0].replace(/[^\d@.a-z_-]/gi, '') : '') ||
                message.key.participant ||
                message.key.remoteJid;

            if (target && !target.includes('@')) {
                target = `${cleanNumber(target)}@s.whatsapp.net`;
            }

            const normTarget = normalizeJid(target);
            const targetIsLid = isLid(normTarget);
            const resolvedPn = targetIsLid
                ? await resolveLidToPn(normTarget, sock, chatId)
                : normTarget;
            const resolvedLid = targetIsLid
                ? normTarget
                : await resolvePnToLid(normTarget, sock, chatId);

            const displayPn = resolvedPn && !isLid(resolvedPn) ? resolvedPn : 'Not resolved yet';
            const displayLid = resolvedLid || 'Not resolved yet';

            const body =
                `╭━━『 *🪪 WHATSAPP ID / LID MAP* 』━⬣\n` +
                `┃ 📥 *Input:* \`${normTarget}\`\n` +
                `┃ 🏷️ *Type:* ${targetIsLid ? 'LID (Privacy ID)' : 'PN (Phone JID)'}\n` +
                `┃ 📱 *Phone JID:* \`${displayPn}\`\n` +
                `┃ 🔐 *LID JID:* \`${displayLid}\`\n` +
                `┃ 💬 *Chat JID:* \`${chatId}\`\n` +
                `╰━━━━━━━━━━━━━━⬣`;

            await sendCTAButtons(
                sock,
                chatId,
                {
                    title: 'LID / JID Resolver',
                    body,
                    footer: `${config.botName} • Copy IDs with one tap`,
                    buttons: [
                        { type: 'cta_copy', text: 'Copy Phone JID', code: displayPn },
                        { type: 'cta_copy', text: 'Copy LID JID', code: displayLid },
                        { type: 'cta_copy', text: 'Copy Chat JID', code: chatId }
                    ]
                },
                message
            );
        } catch (err) {
            console.error('LIDMap Error:', err);
            await sock.sendMessage(
                chatId,
                { text: `❌ *LID Map Error:* ${err.message}` },
                { quoted: message }
            );
        }
    }
};
