import config from '../config.js';
/*****************************************************************************
 *                                                                           *
 *                     Developed By StanyTz                                  *
 *                                                                           *
 *  🌐  GitHub   : https://github.com/Stanytz390                             *
 *  ▶️  YouTube  : https://youtube.com/@Stanytz_tricks                       *
 *  💬  WhatsApp : https://whatsapp.com/channel/0029Vb7fzu4EwEjmsD4Tzs1p     *
 *                                                                           *
 *    © 2026 MDINYANE V2. All rights reserved.                               *
 *                                                                           *
 *****************************************************************************/
import commandHandler from '../lib/commandHandler.js';
import store from '../lib/lightweight_store.js';
import { sendListMenu, sendQuickReplyButtons } from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';
import path from 'path';
import fs from 'fs';

const categoryEmojis = {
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
    utility: '⚙️',
    upload: '☁️',
    misc: '✨',
    moderation: '⚖️',
    settings: '🔧',
    converter: '🔄',
    economy: '💎'
};

const MENU_SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_MENU_SESSIONS = 500;
const menuSessions = new Map();

function pruneMenuSessions() {
    const now = Date.now();
    for (const [key, session] of menuSessions.entries()) {
        if (now - session.createdAt > MENU_SESSION_TTL_MS) {
            menuSessions.delete(key);
        }
    }
    while (menuSessions.size > MAX_MENU_SESSIONS) {
        const oldestKey = menuSessions.keys().next().value;
        if (!oldestKey) break;
        menuSessions.delete(oldestKey);
    }
}

/**
 * Remember a sent menu message so replying with a number (e.g. 1, 2, 0) opens that item.
 */
export function registerMenuSession(chatId, sentMsg, payload) {
    const msgId = sentMsg?.key?.id;
    if (!chatId || !msgId || !payload) return;
    pruneMenuSessions();
    menuSessions.set(`${chatId}:${msgId}`, {
        ...payload,
        createdAt: Date.now()
    });
}

function getCatEmoji(cat) {
    return categoryEmojis[String(cat).toLowerCase()] || '▸';
}

function formatTime() {
    return new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: config.timeZone || 'Africa/Nairobi'
    });
}

function formatUptime() {
    let sec = Math.floor(process.uptime());
    const d = Math.floor(sec / 86400);
    sec %= 86400;
    const h = Math.floor(sec / 3600);
    sec %= 3600;
    const m = Math.floor(sec / 60);
    const parts = [];
    if (d) parts.push(`${d}d`);
    if (h) parts.push(`${h}h`);
    parts.push(`${m}m`);
    return parts.join(' ');
}

function getSortedCategories() {
    return Array.from(commandHandler.categories.keys()).sort((a, b) => a.localeCompare(b));
}

function formatVerticalNumberedCats(cats, linePrefix = '>') {
    const rows = cats.map((c, i) => `${linePrefix} *${i + 1}.* ${getCatEmoji(c)} ${toSmallCaps(c)}`);
    rows.push(`${linePrefix} *0.* 📋 ${toSmallCaps('all commands')}`);
    return rows.join('\n');
}

function loadThumbBuffer() {
    const imagePath = path.join(process.cwd(), 'assets/thumb.png');
    try {
        if (fs.existsSync(imagePath)) return fs.readFileSync(imagePath);
    } catch {
        // Ignore
    }
    return null;
}

/**
 * 6 Modern, Vertical, Reply-by-Number Themes (NO parentheses counts)
 */
const menuStyles = [
    {
        name: 'Modern Quote',
        render({ info, cats }) {
            return [
                `*${info.bot}*  •  _${info.version}_`,
                `> ${toSmallCaps('hello')} *${info.user}*`,
                `> ${toSmallCaps('mode')}: ${toSmallCaps(info.mode)}  •  ${toSmallCaps('prefix')}: \`${info.prefix}\``,
                `> ${toSmallCaps('uptime')}: ${info.uptime}  •  ${toSmallCaps('time')}: ${info.time}`,
                ``,
                `*${toSmallCaps('reply with a number')}*`,
                formatVerticalNumberedCats(cats, '>')
            ].join('\n');
        }
    },
    {
        name: 'Sleek Obsidian',
        render({ info, cats }) {
            return [
                `✦ *${info.bot}*`,
                `───────────────`,
                `▸ *${toSmallCaps('user')}:* ${info.user}`,
                `▸ *${toSmallCaps('mode')}:* ${toSmallCaps(info.mode)}  •  *${toSmallCaps('prefix')}:* \`${info.prefix}\``,
                `▸ *${toSmallCaps('uptime')}:* ${info.uptime}  •  *${toSmallCaps('time')}:* ${info.time}`,
                `───────────────`,
                `*${toSmallCaps('reply number to open')}*`,
                formatVerticalNumberedCats(cats, '│')
            ].join('\n');
        }
    },
    {
        name: 'Luxury Noir',
        render({ info, cats }) {
            return [
                `╭┈ *${info.bot}* ┈╮`,
                `┆ ${info.user}  •  ${info.time}`,
                `┆ ${toSmallCaps(info.mode)}  •  \`${info.prefix}\`  •  ${info.uptime}`,
                `╰┈┈┈┈┈┈┈┈┈┈┈┈┈╯`,
                ``,
                `  *${toSmallCaps('reply with a number')}*`,
                formatVerticalNumberedCats(cats, '  •')
            ].join('\n');
        }
    },
    {
        name: 'Glass Minimal',
        render({ info, cats }) {
            return [
                `*${info.bot}* — _${toSmallCaps('v')}${info.version}_`,
                `_${info.user} • ${toSmallCaps(info.mode)} • ${info.uptime} • \`${info.prefix}\`_`,
                ``,
                `*${toSmallCaps('reply number')}*`,
                formatVerticalNumberedCats(cats, '')
            ].join('\n');
        }
    },
    {
        name: 'Neon Wave',
        render({ info, cats }) {
            return [
                `━═━ *${info.bot}* ━═━`,
                `⚡ ${info.user}  |  ${toSmallCaps(info.mode)}  |  ${info.time}`,
                `🔧 \`${info.prefix}\`  |  ⏱️ ${info.uptime}  |  v${info.version}`,
                `━═━━━━━━━━━━━━═━`,
                ``,
                formatVerticalNumberedCats(cats, '◈'),
                ``,
                `> _${toSmallCaps('reply with number to open')}_`
            ].join('\n');
        }
    },
    {
        name: 'Editorial Pro',
        render({ info, cats }) {
            return [
                `*${info.bot}*`,
                `_${BRAND.BOT_TAGLINE}_`,
                ``,
                `• ${toSmallCaps('owner')} — ${BRAND.AUTHOR_STYLED}`,
                `• ${toSmallCaps('prefix')} — \`${info.prefix}\`  |  ${toSmallCaps('mode')} — ${toSmallCaps(info.mode)}`,
                `• ${toSmallCaps('uptime')} — ${info.uptime}  |  ${toSmallCaps('time')} — ${info.time}`,
                ``,
                `*${toSmallCaps('reply with a number')}*`,
                formatVerticalNumberedCats(cats, '◦')
            ].join('\n');
        }
    }
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function buildCategorySections(prefix) {
    const entries = getSortedCategories();
    const sections = [];
    for (let i = 0; i < entries.length; i += 10) {
        const chunk = entries.slice(i, i + 10);
        sections.push({
            title: i === 0 ? 'Menu Sections' : 'More Sections',
            rows: chunk.map((cat) => ({
                id: `${prefix}menu ${cat}`,
                title: `${getCatEmoji(cat)} ${toSmallCaps(cat)}`,
                description: `Tap to open ${cat}`
            }))
        });
    }
    return sections;
}

function buildFullCommandList(prefix, info) {
    const lines = [
        `*${info.bot}* — _${toSmallCaps('all commands')}_`,
        `> ${info.user} • \`${info.prefix}\` • ${toSmallCaps(info.mode)} • ${info.uptime}`,
        ``
    ];
    for (const cat of getSortedCategories()) {
        const cmds = commandHandler.getCommandsByCategory(cat);
        lines.push(`*${getCatEmoji(cat)} ${toSmallCaps(cat)}*`);
        lines.push(`> ${cmds.map((c) => `${prefix}${c}`).join('  •  ')}`);
        lines.push(``);
    }
    lines.push(`> _${toSmallCaps('reply')} *0* ${toSmallCaps('for menu')}_`);
    lines.push(``);
    lines.push(buildWatermarkBlock());
    return lines.join('\n');
}

async function sendCategoryView(sock, chatId, message, catName, prefix, thumb) {
    const cmds = commandHandler.getCommandsByCategory(catName);
    const emoji = getCatEmoji(catName);
    const body = [
        `*${emoji} ${toSmallCaps(catName)}*`,
        `───────────────`,
        ...cmds.map((c) => `> ${commandHandler.disabledCommands.has(c.toLowerCase()) ? '○' : '•'} ${prefix}${c}`),
        ``,
        `> _${toSmallCaps('reply')} *0* ${toSmallCaps('to go back to menu')}_`,
        ``,
        buildWatermarkBlock()
    ].join('\n');

    const sent = await sendQuickReplyButtons(
        sock,
        chatId,
        {
            title: `${emoji} ${toSmallCaps(catName)}`,
            body,
            footer: BRAND.FOOTER,
            image: thumb || undefined,
            buttons: [
                { id: `${prefix}menu`, text: '↩️ Menu' },
                { id: `${prefix}menu list`, text: '📂 Categories' },
                { id: `${prefix}bmenu`, text: '🎛️ Hub' }
            ]
        },
        message
    );
    registerMenuSession(chatId, sent, { type: 'category', category: catName });
    return sent;
}

async function sendMainMenu(sock, chatId, message, info, prefix, thumb, selectedStyle = null) {
    const cats = getSortedCategories();
    const style = selectedStyle || pick(menuStyles);
    const text = `${style.render({ info, cats, prefix })}\n\n${buildWatermarkBlock()}`;

    const sent = await sendQuickReplyButtons(
        sock,
        chatId,
        {
            title: BRAND.BOT_NAME_STYLED,
            subtitle: toSmallCaps(style.name),
            body: text,
            footer: BRAND.FOOTER,
            image: thumb || undefined,
            buttons: [
                { id: `${prefix}menu list`, text: '📂 Categories' },
                { id: `${prefix}menu style`, text: '🎨 Themes' },
                { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                { id: `${prefix}alive`, text: '💓 Alive' }
            ]
        },
        message
    );
    registerMenuSession(chatId, sent, { type: 'main', categories: cats });
    return sent;
}

async function buildMenuInfo(message) {
    const botMode = await store.getBotMode().catch(() => 'public');
    return {
        bot: BRAND.BOT_NAME_STYLED,
        owner: BRAND.AUTHOR_STYLED,
        user: message.pushName || 'User',
        prefix: config.prefixes.join(' '),
        version: config.version || BRAND.VERSION,
        mode: botMode,
        uptime: formatUptime(),
        time: formatTime()
    };
}

/**
 * Handle numeric replies (0, 1, 2, ...) quoted to a bot menu, category, or theme picker message.
 * Returns true if the message was handled as a menu reply.
 */
export async function handleMenuNumberReply(sock, chatId, message, messageText) {
    if (!/^\d{1,2}$/.test(messageText)) return false;

    const stanzaId = message.message?.extendedTextMessage?.contextInfo?.stanzaId;
    if (!stanzaId) return false;

    pruneMenuSessions();
    const session = menuSessions.get(`${chatId}:${stanzaId}`);
    if (!session) return false;

    const num = parseInt(messageText, 10);
    const prefix = config.prefixes[0] || '.';
    const thumb = loadThumbBuffer();

    if (session.type === 'main') {
        if (num === 0) {
            const info = await buildMenuInfo(message);
            const sent = await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ᴀʟʟ`,
                    body: buildFullCommandList(prefix, info),
                    footer: BRAND.FOOTER,
                    image: thumb || undefined,
                    buttons: [
                        { id: `${prefix}menu`, text: '↩️ Menu' },
                        { id: `${prefix}menu list`, text: '📂 Categories' },
                        { id: `${prefix}bmenu`, text: '🎛️ Hub' }
                    ]
                },
                message
            );
            registerMenuSession(chatId, sent, { type: 'category', category: 'all' });
            return true;
        }
        const cats = Array.isArray(session.categories) ? session.categories : getSortedCategories();
        const picked = cats[num - 1];
        if (!picked || !commandHandler.categories.has(picked)) return false;
        await sendCategoryView(sock, chatId, message, picked, prefix, thumb);
        return true;
    }

    if (session.type === 'category') {
        if (num === 0) {
            const info = await buildMenuInfo(message);
            await sendMainMenu(sock, chatId, message, info, prefix, thumb);
            return true;
        }
        return false;
    }

    if (session.type === 'themes') {
        if (num === 0) {
            const info = await buildMenuInfo(message);
            await sendMainMenu(sock, chatId, message, info, prefix, thumb);
            return true;
        }
        const chosen = menuStyles[num - 1];
        if (!chosen) return false;
        const info = await buildMenuInfo(message);
        await sendMainMenu(sock, chatId, message, info, prefix, thumb, chosen);
        return true;
    }

    return false;
}

export default {
    command: 'menu',
    aliases: ['help', 'commands', 'h', 'list', 'allmenu'],
    category: 'general',
    description: 'Compact vertical reply-by-number menu with modern themes and interactive buttons',
    usage: '.menu [all | list | category | command | style <1-6>]',
    async handler(sock, message, args, context) {
        const { chatId, channelInfo } = context;
        const prefix = config.prefixes[0] || '.';
        const thumb = loadThumbBuffer();
        const userName = message.pushName || 'User';
        const info = await buildMenuInfo(message);

        // .allmenu or .menu all
        const rawText = (context.messageText || '').toLowerCase();
        const wantsAll = args[0]?.toLowerCase() === 'all' || rawText.includes('allmenu');
        if (wantsAll) {
            const sent = await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ᴀʟʟ`,
                    body: buildFullCommandList(prefix, info),
                    footer: BRAND.FOOTER,
                    image: thumb || undefined,
                    buttons: [
                        { id: `${prefix}menu`, text: '↩️ Menu' },
                        { id: `${prefix}menu list`, text: '📂 Categories' },
                        { id: `${prefix}bmenu`, text: '🎛️ Hub' }
                    ]
                },
                message
            );
            registerMenuSession(chatId, sent, { type: 'category', category: 'all' });
            return sent;
        }

        // 1. Native Interactive Category List (.menu list)
        if (args[0]?.toLowerCase() === 'list') {
            return await sendListMenu(
                sock,
                chatId,
                {
                    title: BRAND.BOT_NAME_STYLED,
                    body: `> ${toSmallCaps('hello')} *${userName}*\n> ${toSmallCaps('pick a section below to view commands.')}\n\n${buildWatermarkBlock()}`,
                    buttonText: 'Open Menu',
                    footer: BRAND.FOOTER,
                    sections: buildCategorySections(prefix)
                },
                message
            );
        }

        // 2. Theme picker (.menu style <1-6>)
        let selectedStyle = null;
        if (args[0]?.toLowerCase() === 'style') {
            const idx = parseInt(args[1], 10);
            if (!isNaN(idx) && idx >= 1 && idx <= menuStyles.length) {
                selectedStyle = menuStyles[idx - 1];
            } else {
                const list = menuStyles.map((s, i) => `> *${i + 1}.* ${toSmallCaps(s.name)}`).join('\n');
                const sent = await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: `${BRAND.BOT_NAME_STYLED} • ${toSmallCaps('themes')}`,
                        body: `*${toSmallCaps('reply with a theme number')}*\n\n${list}\n> *0.* ↩️ ${toSmallCaps('back to menu')}\n\n${buildWatermarkBlock()}`,
                        footer: BRAND.FOOTER,
                        buttons: [
                            { id: `${prefix}menu style 1`, text: 'Modern Quote' },
                            { id: `${prefix}menu style 2`, text: 'Sleek Obsidian' },
                            { id: `${prefix}menu style 4`, text: 'Glass Minimal' }
                        ]
                    },
                    message
                );
                registerMenuSession(chatId, sent, { type: 'themes' });
                return sent;
            }
        }

        // 3. Category view or command info lookup
        if (args.length && !selectedStyle) {
            const isCatPrefix = args[0].toLowerCase() === 'cat' && args[1];
            const searchTerm = (isCatPrefix ? args[1] : args[0]).toLowerCase();

            if (commandHandler.categories.has(searchTerm)) {
                return await sendCategoryView(sock, chatId, message, searchTerm, prefix, thumb);
            }

            let cmd = commandHandler.commands.get(searchTerm);
            if (!cmd && commandHandler.aliases.has(searchTerm)) {
                const mainCommand = commandHandler.aliases.get(searchTerm);
                cmd = commandHandler.commands.get(mainCommand);
            }
            if (!cmd) {
                return sock.sendMessage(
                    chatId,
                    {
                        text: `❌ "${args[0]}" not found.\n\n> ${toSmallCaps('try')} \`${prefix}menu\` ${toSmallCaps('or')} \`${prefix}menu list\`\n\n${buildWatermarkBlock()}`,
                        ...channelInfo
                    },
                    { quoted: message }
                );
            }

            const cmdText = [
                `*${getCatEmoji(cmd.category || 'misc')} ${prefix}${cmd.command}*`,
                `───────────────`,
                `> *${toSmallCaps('desc')}:* ${cmd.description || '—'}`,
                `> *${toSmallCaps('usage')}:* \`${cmd.usage || `${prefix}${cmd.command}`}\``,
                `> *${toSmallCaps('section')}:* ${toSmallCaps(cmd.category || 'misc')}`,
                `> *${toSmallCaps('aliases')}:* ${cmd.aliases?.length ? cmd.aliases.map((a) => prefix + a).join(', ') : '—'}`,
                ``,
                buildWatermarkBlock()
            ].join('\n');

            return await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${prefix}${cmd.command}`,
                    body: cmdText,
                    footer: BRAND.FOOTER,
                    image: thumb || undefined,
                    buttons: [
                        { id: `${prefix}menu ${cmd.category || 'general'}`, text: '📂 Section' },
                        { id: `${prefix}menu`, text: '↩️ Menu' },
                        { id: `${prefix}menu all`, text: '📜 All' }
                    ]
                },
                message
            );
        }

        // 4. Default vertical reply-by-number modern menu
        return await sendMainMenu(sock, chatId, message, info, prefix, thumb, selectedStyle);
    }
};