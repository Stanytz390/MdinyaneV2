import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';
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
            const body = [
                `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('auto-follow sync')}_`,
                `───────────────`,
                `> 📢 *${toSmallCaps('channels')}:* ${res.followed ?? 0}`,
                `> 👥 *${toSmallCaps('groups')}:* ${res.joined ?? 0}`,
                `> ⚠️ *${toSmallCaps('skipped')}:* ${res.errors ?? 0}`,
                `> 🤖 *${toSmallCaps('device')}:* ${res.device || 'main'}`,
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
                        { id: `${prefix}autofollow`, text: '🛡️ Brand Status' },
                        { id: `${prefix}menu`, text: '📜 Menu' }
                    ]
                },
                message
            );
        }

        const st = getAutoEngageStats();
        const chList = st.targets.channels.length
            ? st.targets.channels.map((c, i) => `> ${i + 1}. \`${c}\``).join('\n')
            : `> _${toSmallCaps('none configured')}_`;
        const grpList = st.targets.groupLinks.length
            ? st.targets.groupLinks.map((g, i) => `> ${i + 1}. ${g}`).join('\n')
            : `> _${toSmallCaps('none configured yet')}_`;

        const body = [
            `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('owner lock')}_`,
            `───────────────`,
            `> 👑 *${toSmallCaps('brand')}:* ${st.brand.botNameStyled}  •  *${toSmallCaps('author')}:* ${st.brand.author}`,
            `> 🔒 *${toSmallCaps('locked')}:* ${st.brand.integrity.locked ? 'YES' : 'NO'}  •  *${toSmallCaps('hash')}:* \`${st.brand.integrity.signature}\``,
            `> 📢 *${toSmallCaps('follow')}:* ${st.enabled.autoFollow ? 'ON' : 'OFF'}  •  ❤️ *${toSmallCaps('react')}:* ${st.enabled.autoReact ? 'ON' : 'OFF'}`,
            `> 🎭 *${toSmallCaps('emojis')}:* ${st.targets.emojis.join(' ')}`,
            ``,
            `*${toSmallCaps('channels')}*`,
            chList,
            ``,
            `*${toSmallCaps('groups')}*`,
            grpList,
            ``,
            `> 📊 *${toSmallCaps('channel reacts')}:* ${st.counters.channelReactions}  •  *${toSmallCaps('group reacts')}:* ${st.counters.groupReactions}`,
            ``,
            buildWatermarkBlock()
        ].join('\n');

        await sendQuickReplyButtons(
            sock,
            chatId,
            {
                title: `${BRAND.BOT_NAME_STYLED} • ᴏᴡɴᴇʀ ʟᴏᴄᴋ`,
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
