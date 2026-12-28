import * as baileys from '@whiskeysockets/baileys';

const downloadContentFromMessage = baileys.downloadContentFromMessage;
const wrapGroupStatusMessage =
    typeof baileys.wrapGroupStatusMessage === 'function'
        ? baileys.wrapGroupStatusMessage
        : null;
const generateWAMessageFromContent = baileys.generateWAMessageFromContent;

async function downloadMediaBuffer(mediaMsg, mediaType) {
    const stream = await downloadContentFromMessage(mediaMsg, mediaType);
    const chunks = [];
    for await (const chunk of stream) {
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

export default {
    command: 'gstatus',
    aliases: ['groupstatus', 'gstory'],
    category: 'group',
    description: 'Post a new WhatsApp Group Status (text, image, or video)',
    usage: '.gstatus <text> (or reply to image/video)',
    groupOnly: true,
    adminOnly: true,
    async handler(sock, message, args, context) {
        const { chatId, config } = context;
        const caption = args.join(' ').trim();
        const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

        if (!caption && !quoted?.imageMessage && !quoted?.videoMessage) {
            return await sock.sendMessage(
                chatId,
                {
                    text: `╭━━『 *📣 GROUP STATUS* 』━⬣\n┃ *Usage:*\n┃ • \`${config.prefixes[0]}gstatus Your message\`\n┃ • Reply to image/video with \`${config.prefixes[0]}gstatus [caption]\`\n╰━━━━━━━━━━━━━━⬣`
                },
                { quoted: message }
            );
        }

        try {
            let innerContent;
            if (quoted?.imageMessage) {
                const buffer = await downloadMediaBuffer(quoted.imageMessage, 'image');
                innerContent = {
                    image: buffer,
                    ...(caption ? { caption } : {})
                };
                if (wrapGroupStatusMessage) {
                    const wrapped = wrapGroupStatusMessage({
                        imageMessage: {
                            caption: caption || '',
                            mimetype: quoted.imageMessage.mimetype || 'image/jpeg'
                        }
                    });
                    if (sock.relayMessage && wrapped && typeof sock.sendMessage === 'function') {
                        await sock.sendMessage(chatId, { ...innerContent, contextInfo: { isGroupStatus: true } }, { quoted: message });
                        return;
                    }
                }
                await sock.sendMessage(chatId, { ...innerContent, contextInfo: { isGroupStatus: true } }, { quoted: message });
                return;
            } else if (quoted?.videoMessage) {
                const buffer = await downloadMediaBuffer(quoted.videoMessage, 'video');
                innerContent = {
                    video: buffer,
                    ...(caption ? { caption } : {})
                };
                await sock.sendMessage(chatId, { ...innerContent, contextInfo: { isGroupStatus: true } }, { quoted: message });
                return;
            }

            // Text Group Status using Baileys 7.3.1 wrapGroupStatusMessage (with fallback for older versions)
            if (wrapGroupStatusMessage && generateWAMessageFromContent && typeof sock.relayMessage === 'function') {
                const statusContent = wrapGroupStatusMessage({
                    extendedTextMessage: {
                        text: caption,
                        contextInfo: { isGroupStatus: true }
                    }
                });
                const waMsg = generateWAMessageFromContent(chatId, statusContent, {
                    userJid: sock.user?.id
                });
                await sock.relayMessage(chatId, waMsg.message, { messageId: waMsg.key.id });
            } else {
                await sock.sendMessage(chatId, { text: caption, contextInfo: { isGroupStatus: true } }, { quoted: message });
            }

            await sock.sendMessage(
                chatId,
                { text: '✅ *Group status posted!*' },
                { quoted: message }
            );
        } catch (err) {
            console.error('Group Status Error:', err);
            await sock.sendMessage(
                chatId,
                { text: `❌ *Failed to post group status:* ${err.message}` },
                { quoted: message }
            );
        }
    }
};
