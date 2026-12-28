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
import BRAND, { buildWatermarkBlock } from '../lib/core/.brandCore.js';

const categoryIcons = {
    general: '📱',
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
                        body: `Explore ${commandHandler.commands.size} commands across ${commandHandler.categories.size} categories with 10 stylish themes.`,
                        footer: config.botName,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}menu`, text: '📜 Full Menu' },
                            { type: 'quick_reply', id: `${prefix}smenu`, text: '⚡ Smart Menu' }
                        ]
                    },
                    {
                        header: { title: '🔗 WhatsApp v7 LID', ...(thumb ? { image: thumb } : {}) },
                        body: `Bidirectional LID ⇄ Phone JID mapping (${lidStats.totalMappings} cached) plus Group Status support.`,
                        footer: config.botName,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}lidmap`, text: '🪪 My LID' },
                            { type: 'quick_reply', id: `${prefix}waupdate`, text: '🆕 Updates' }
                        ]
                    },
                    {
                        header: { title: '🤖 AI & Search', ...(thumb ? { image: thumb } : {}) },
                        body: 'Chat with AI models, search YouTube/Wikipedia/IMDB, generate images, and analyze media.',
                        footer: config.botName,
                        buttons: [
                            { type: 'quick_reply', id: `${prefix}menu ai`, text: '🤖 AI Cmds' },
                            { type: 'quick_reply', id: `${prefix}menu search`, text: '🔍 Search' }
                        ]
                    },
                    {
                        header: { title: '👥 Group & Admin', ...(thumb ? { image: thumb } : {}) },
                        body: 'Anti-link, anti-spam, welcome/goodbye, tagall, hidetag, promote/demote & Group Status.',
                        footer: config.botName,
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
                        body: `✨ *${config.botName} INTERACTIVE CAROUSEL*\nSwipe cards left/right and tap any button!`,
                        footer: 'iPhone & Android Compatible',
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
                        title: `${config.botName} • Links`,
                        body: `╭━━『 *🔗 QUICK LINKS & ACTIONS* 』━⬣\n┃ 📢 Official WhatsApp Channel\n┃ 📞 Contact Bot Owner\n┃ 📋 Copy Bot Prefix One-Tap\n╰━━━━━━━━━━━━━━⬣`,
                        footer: config.botName,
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

            // 3. Default / List mode — Native Category Picker (iPhone + Android + Web)
            if (mode === 'list') {
                const entries = Array.from(commandHandler.categories.entries()).sort((a, b) => a[0].localeCompare(b[0]));
                const sections = [];
                for (let i = 0; i < entries.length; i += 10) {
                    sections.push({
                        title: i === 0 ? 'Bot Categories' : `Categories ${Math.floor(i / 10) + 1}`,
                        rows: entries.slice(i, i + 10).map(([cat, cmds]) => ({
                            id: `${prefix}menu ${cat}`,
                            title: `${categoryIcons[cat] || '📂'} ${cat.toUpperCase()}`,
                            description: `${cmds.length} commands`
                        }))
                    });
                }

                return await sendListMenu(
                    sock,
                    chatId,
                    {
                        title: `${config.botName} • Hub`,
                        body: `Tap *Browse Categories* to pick any command category.\n\n📦 *Plugins:* ${commandHandler.commands.size}\n🔗 *LIDs:* ${lidStats.totalMappings}`,
                        buttonText: 'Browse Categories',
                        footer: 'Works on iPhone, Android & Web',
                        sections
                    },
                    message
                );
            }

            // Main Interactive Hub with Quick-Reply Buttons
            const body =
                `╭━━『 *🎛️ ${config.botName} HUB* 』━⬣\n` +
                `┃\n` +
                `┃ ✨ *Cross-Platform Interactive Hub*\n` +
                `┃ 📱 Works on *iPhone, Android & Web*\n` +
                `┃\n` +
                `┃ 📦 *Plugins:* ${commandHandler.commands.size}\n` +
                `┃ 🗂️ *Categories:* ${commandHandler.categories.size}\n` +
                `┃ 🔗 *LID Cached:* ${lidStats.totalMappings}\n` +
                `┃ 🔧 *Prefixes:* ${config.prefixes.join(', ')}\n` +
                `┃\n` +
                `┃ _Tap a button below or try:_\n` +
                `┃ • \`${prefix}bmenu list\`  — Category Dropdown\n` +
                `┃ • \`${prefix}bmenu cards\` — Swipeable Cards\n` +
                `┃ • \`${prefix}bmenu links\` — URL / Copy / Call\n` +
                `┃ • \`${prefix}menu style\`  — 10 Menu Themes\n` +
                `╰━━━━━━━━━━━━━━⬣\n\n` +
                `${buildWatermarkBlock()}`;

            await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ʜᴜʙ`,
                    body,
                    footer: BRAND.FOOTER,
                    image: thumb,
                    buttons: [
                        { id: `${prefix}bmenu list`, text: '📂 Category List' },
                        { id: `${prefix}bmenu cards`, text: '🃏 Carousel' },
                        { id: `${prefix}bmenu links`, text: '🔗 Links & CTA' },
                        { id: `${prefix}waupdate`, text: '🆕 WA Updates' },
                        { id: `${prefix}lidmap`, text: '🪪 LID Map' },
                        { id: `${prefix}menu`, text: '📜 Full Menu' }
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
