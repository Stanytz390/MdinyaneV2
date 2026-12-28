import fs from 'fs';
import path from 'path';
import commandHandler from '../lib/commandHandler.js';
import { getMappingStats } from '../lib/lidMapping.js';
import {
    sendCarouselCards,
    sendCTAButtons,
    sendListMenu,
    sendQuickReplyButtons
} from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';

const categoryIcons = {
    general: '⚡',
    owner: '👑',
    admin: '🛡️',
    group: '👥',
    download: '📥',
    ai: '🤖',
    search: '🔍',
    apks: '📲',
    info: 'ℹ️',
    fun: '🎮',
    stalk: '👀',
    games: '🕹️',
    images: '🖼️',
    menu: '📜',
    tools: '🛠️',
    stickers: '🎭',
    quotes: '💬',
    music: '🎵',
    upload: '☁️',
    utility: '⚙️'
};

export default {
    command: 'bmenu',
    aliases: ['imenu', 'interactive', 'hub', 'cards'],
    category: 'general',
    description: 'Interactive Hub with clickable buttons, category list, carousel cards & CTA links (iPhone & Android)',
    usage: '.bmenu [list | cards | links]',
    isPrefixless: true,
    async handler(sock, message, args, context) {
        const { chatId, config } = context;
        const prefix = config.prefixes?.[0] || '.';
        const mode = args[0]?.toLowerCase() || '';
        const thumbPath = path.join(process.cwd(), 'assets/thumb.png');
        const thumb = fs.existsSync(thumbPath) ? fs.readFileSync(thumbPath) : undefined;
        const lidStats = getMappingStats();

        try {
            // 1. Swipeable Carousel Cards (.bmenu cards)
            if (mode === 'cards' || mode === 'carousel') {
                const cards = [
                    {
                        header: { title: '⚡ Core & Menus', ...(thumb ? { image: thumb } : {}) },
                        body: `Compact modern menus with 6 stylish themes & instant navigation.`,
                        footer: BRAND.BOT_NAME_STYLED,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}menu`, text: '📜 Menu' },
                            { type: 'quick_reply', id: `${prefix}smenu`, text: '⚡ Smart' }
                        ]
                    },
                    {
                        header: { title: '🔗 WhatsApp v7 LID', ...(thumb ? { image: thumb } : {}) },
                        body: `Bidirectional LID ⇄ Phone mapping (${lidStats.totalMappings} cached) plus Group Status.`,
                        footer: BRAND.BOT_NAME_STYLED,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}lidmap`, text: '🪪 My LID' },
                            { type: 'quick_reply', id: `${prefix}waupdate`, text: '🆕 Updates' }
                        ]
                    },
                    {
                        header: { title: '🤖 AI & Search', ...(thumb ? { image: thumb } : {}) },
                        body: 'AI chat, YouTube/Wiki/IMDB search, image generation & media tools.',
                        footer: BRAND.BOT_NAME_STYLED,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}menu ai`, text: '🤖 AI' },
                            { type: 'quick_reply', id: `${prefix}menu search`, text: '🔍 Search' }
                        ]
                    },
                    {
                        header: { title: '👥 Group & Admin', ...(thumb ? { image: thumb } : {}) },
                        body: 'Anti-link, anti-spam, welcome, tagall, hidetag, promote/demote & Group Status.',
                        footer: BRAND.BOT_NAME_STYLED,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}menu group`, text: '👥 Group' },
                            { type: 'quick_reply', id: `${prefix}menu admin`, text: '🛡️ Admin' }
                        ]
                    }
                ];

                return await sendCarouselCards(
                    sock,
                    chatId,
                    {
                        body: `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('carousel')}_\n> ${toSmallCaps('swipe left/right and tap any button')}`,
                        footer: BRAND.FOOTER,
                        cards
                    },
                    message
                );
            }

            // 2. CTA Links & One-Tap Copy (.bmenu links)
            if (mode === 'links' || mode === 'cta') {
                return await sendCTAButtons(
                    sock,
                    chatId,
                    {
                        title: `${BRAND.BOT_NAME_STYLED} • ʟɪɴᴋs`,
                        body: [
                            `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('quick links')}_`,
                            `> 📢 ${toSmallCaps('official whatsapp channel')}`,
                            `> 📞 ${toSmallCaps('contact bot owner')}`,
                            `> 📋 ${toSmallCaps('one-tap copy prefix')}`,
                            ``,
                            buildWatermarkBlock()
                        ].join('\n'),
                        footer: BRAND.FOOTER,
                        image: thumb,
                        buttons: [
                            {
                                type: 'cta_url',
                                text: 'Open Channel',
                                url: config.channelLink || 'https://whatsapp.com/channel/0029Vb7fzu4EwEjmsD4Tzs1p'
                            },
                            {
                                type: 'cta_copy',
                                text: 'Copy Prefix',
                                code: config.prefixes.join(' ')
                            },
                            {
                                type: 'cta_call',
                                text: 'Call Owner',
                                phoneNumber: `+${String(config.ownerNumber || '').replace(/[^\d]/g, '')}`
                            }
                        ]
                    },
                    message
                );
            }

            // 3. Native Category Picker (.bmenu list) — no parenthesized counts
            if (mode === 'list') {
                const entries = Array.from(commandHandler.categories.keys()).sort((a, b) => a.localeCompare(b));
                const sections = [];
                for (let i = 0; i < entries.length; i += 10) {
                    sections.push({
                        title: i === 0 ? 'Bot Categories' : 'More Categories',
                        rows: entries.slice(i, i + 10).map((cat) => ({
                            id: `${prefix}menu ${cat}`,
                            title: `${categoryIcons[cat] || '▸'} ${toSmallCaps(cat)}`,
                            description: `Open ${prefix}menu ${cat}`
                        }))
                    });
                }

                return await sendListMenu(
                    sock,
                    chatId,
                    {
                        title: BRAND.BOT_NAME_STYLED,
                        body: `> ${toSmallCaps('tap below to browse any section')}\n\n${buildWatermarkBlock()}`,
                        buttonText: 'Open Menu',
                        footer: BRAND.FOOTER,
                        sections
                    },
                    message
                );
            }

            // Main Interactive Hub with Quick-Reply Buttons
            const body = [
                `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('hub')}_`,
                `───────────────`,
                `> 📱 ${toSmallCaps('iphone • android • web')}`,
                `> 🔧 ᴘʀᴇғɪx: \`${config.prefixes.join(' ')}\`  •  ʟɪᴅ: ${lidStats.totalMappings}`,
                ``,
                `> • \`${prefix}bmenu list\`  — ${toSmallCaps('category dropdown')}`,
                `> • \`${prefix}bmenu cards\` — ${toSmallCaps('swipeable cards')}`,
                `> • \`${prefix}bmenu links\` — ${toSmallCaps('url / copy / call')}`,
                `> • \`${prefix}menu style\`  — ${toSmallCaps('6 modern themes')}`,
                ``,
                buildWatermarkBlock()
            ].join('\n');

            await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ʜᴜʙ`,
                    body,
                    footer: BRAND.FOOTER,
                    image: thumb,
                    buttons: [
                        { id: `${prefix}bmenu list`, text: '📂 Categories' },
                        { id: `${prefix}bmenu cards`, text: '🃏 Carousel' },
                        { id: `${prefix}bmenu links`, text: '🔗 Links & CTA' },
                        { id: `${prefix}waupdate`, text: '🆕 Updates' },
                        { id: `${prefix}lidmap`, text: '🪪 LID Map' },
                        { id: `${prefix}menu`, text: '📜 Menu' }
                    ]
                },
                message
            );
        } catch (err) {
            console.error('Interactive Hub Error:', err);
            await sock.sendMessage(chatId, { text: `❌ *Hub Error:* ${err.message}` }, { quoted: message });
        }
    }
};
