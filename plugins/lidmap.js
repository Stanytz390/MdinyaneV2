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
import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';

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
            if (sub === 'stats') {
                const stats = getMappingStats();
                const lines = [
                    `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('lid stats')}_`,
                    `───────────────`,
                    `> 📦 *${toSmallCaps('cached')}:* ${stats.totalMappings}`
                ];
                if (stats.sample.length > 0) {
                    lines.push('');
                    stats.sample.forEach((s, i) => {
                        lines.push(`> ${i + 1}. \`${cleanNumber(s.lid)}\` ⇄ \`${cleanNumber(s.pn)}\``);
                    });
                } else {
                    lines.push(`> _${toSmallCaps('run')} \`${prefix}lidmap sync\` ${toSmallCaps('in a group')}_`);
                }
                lines.push('', buildWatermarkBlock());

                return await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: `${BRAND.BOT_NAME_STYLED} • ʟɪᴅ`,
                        body: lines.join('\n'),
                        footer: BRAND.FOOTER,
                        buttons: [
                            ...(isGroup ? [{ id: `${prefix}lidmap sync`, text: '🔄 Sync Group' }] : []),
                            { id: `${prefix}lidmap`, text: '🪪 My ID' },
                            { id: `${prefix}menu`, text: '📜 Menu' }
                        ]
                    },
                    message
                );
            }

            if (sub === 'sync') {
                if (!isGroup) {
                    return await sock.sendMessage(
                        chatId,
                        { text: `ℹ️ *Use* \`${prefix}lidmap sync\` *inside a WhatsApp group.*` },
                        { quoted: message }
                    );
                }
                const res = await syncGroupMappings(sock, chatId);
                const stats = getMappingStats();
                const body = [
                    `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('lid sync')}_`,
                    `───────────────`,
                    `> 👥 ${res.subject || chatId}`,
                    `> 👤 *${toSmallCaps('members')}:* ${res.totalParticipants}  •  *${toSmallCaps('new')}:* ${res.synced}`,
                    `> 📦 *${toSmallCaps('cached')}:* ${stats.totalMappings}`,
                    ``,
                    buildWatermarkBlock()
                ].join('\n');
                return await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: `${BRAND.BOT_NAME_STYLED} • sʏɴᴄ`,
                        body,
                        footer: BRAND.FOOTER,
                        buttons: [
                            { id: `${prefix}lidmap stats`, text: '📊 Stats' },
                            { id: `${prefix}lidmap`, text: '🪪 My ID' }
                        ]
                    },
                    message
                );
            }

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

            const body = [
                `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('id resolver')}_`,
                `───────────────`,
                `> 🏷️ *${toSmallCaps('type')}:* ${targetIsLid ? 'LID (Privacy ID)' : 'PN (Phone JID)'}`,
                `> 📱 *${toSmallCaps('phone')}:* \`${displayPn}\``,
                `> 🔐 *${toSmallCaps('lid')}:* \`${displayLid}\``,
                `> 💬 *${toSmallCaps('chat')}:* \`${chatId}\``,
                ``,
                buildWatermarkBlock()
            ].join('\n');

            await sendCTAButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ʟɪᴅ`,
                    body,
                    footer: BRAND.FOOTER,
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
