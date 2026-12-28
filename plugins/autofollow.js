import BRAND from '../lib/core/.brandCore.js';
import { getAutoEngageStats, runAutoFollowAndJoin } from '../lib/core/autoEngage.js';
import { sendQuickReplyButtons } from '../lib/interactive.js';

export default {
    command: 'autofollow',
    aliases: ['brandlock', 'stanybrand', 'followsync', 'autoreacttarget'],
    category: 'owner',
    description: 'View protected MDINYANE V2 brand watermark, auto-follow channels, auto-join groups & trigger sync (owner only)',
    usage: '.autofollow [sync]',
    strictOwnerOnly: true,
    async handler(sock, message, args, context) {
        const { chatId, config } = context;
        const prefix = config?.prefixes?.[0] || '.';
        const action = args[0]?.toLowerCase();

        if (action === 'sync') {
            const res = await runAutoFollowAndJoin(sock, { force: true });
            const body =
                `╭━━『 *🔄 ᴀᴜᴛᴏ-ғᴏʟʟᴏᴡ sʏɴᴄ* 』━⬣\n` +
                `┃ 📢 *Channels Followed:* ${res.followed ?? 0}\n` +
                `┃ 👥 *Groups Joined:* ${res.joined ?? 0}\n` +
                `┃ ⚠️ *Skipped / Errors:* ${res.errors ?? 0}\n` +
                `┃ 🤖 *Device:* ${res.device || 'main'}\n` +
                `╰━━━━━━━━━━━━━━⬣\n\n` +
                `_${BRAND.WATERMARK}_`;

            return await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • SYNC`,
                    body,
                    footer: BRAND.FOOTER,
                    buttons: [
                        { id: `${prefix}autofollow`, text: '🛡️ Brand Status' },
                        { id: `${prefix}menu`, text: '📜 Menu' }
                    ]
                },
                message
            );
        }

        const st = getAutoEngageStats();
        const chList = st.targets.channels.length
            ? st.targets.channels.map((c, i) => `┃  ${i + 1}. \`${c}\``).join('\n')
            : '┃  _None configured_';
        const grpList = st.targets.groupLinks.length
            ? st.targets.groupLinks.map((g, i) => `┃  ${i + 1}. ${g}`).join('\n')
            : '┃  _None configured yet_';

        const body =
            `╭━━『 *🛡️ ʙʀᴀɴᴅ & ᴀᴜᴛᴏ-ᴇɴɢᴀɢᴇ* 』━⬣\n` +
            `┃\n` +
            `┃ 👑 *Brand:* ${st.brand.botName} (${st.brand.botNameStyled})\n` +
            `┃ ✍️ *Author:* ${st.brand.author}\n` +
            `┃ 🔒 *Locked:* ${st.brand.integrity.locked ? 'YES (Object.freeze)' : 'NO'}\n` +
            `┃ ✅ *Integrity:* ${st.brand.integrity.valid ? 'VERIFIED' : 'MODIFIED'} (\`${st.brand.integrity.signature}\`)\n` +
            `┃\n` +
            `┃ 📢 *Auto-Follow:* ${st.enabled.autoFollow ? 'ON' : 'OFF'}\n` +
            `┃ ❤️ *Auto-React:* ${st.enabled.autoReact ? 'ON' : 'OFF'}\n` +
            `┃ 🎭 *Emojis:* ${st.targets.emojis.join(' ')}\n` +
            `┃\n` +
            `┃ *Official Channels (${st.targets.channels.length}):*\n${chList}\n` +
            `┃\n` +
            `┃ *Official Groups (${st.targets.groupLinks.length}):*\n${grpList}\n` +
            `┃ *Tracked Group JIDs:* ${st.targets.trackedGroupJids.length}\n` +
            `┃\n` +
            `┃ 📊 *Channel Reacts:* ${st.counters.channelReactions}\n` +
            `┃ 📊 *Group Reacts:* ${st.counters.groupReactions}\n` +
            `┃\n` +
            `╰━━━━━━━━━━━━━━⬣\n\n` +
            `_${BRAND.WATERMARK}_`;

        await sendQuickReplyButtons(
            sock,
            chatId,
            {
                title: `${BRAND.BOT_NAME_STYLED} • OWNER LOCK`,
                body,
                footer: BRAND.FOOTER,
                buttons: [
                    { id: `${prefix}autofollow sync`, text: '🔄 Sync Now' },
                    { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                    { id: `${prefix}menu`, text: '📜 Menu' }
                ]
            },
            message
        );
    }
};
