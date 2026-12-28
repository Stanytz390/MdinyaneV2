import config from '../config.js';
/*****************************************************************************
 *                                                                           *
 *                     Developed By StanyTz                                  *
 *                                                                           *
 *  🌐  GitHub   : https://github.com/Stanytz390                             *
 *  ▶️  YouTube  : https://youtube.com/@Stanytz_tricks                       *
 *  💬  WhatsApp : https://whatsapp.com/channel/0029Vb7fzu4EwEjmsD4Tzs1p     *
 *                                                                           *
 *    © 2026 GlobalTechInfo. All rights reserved.                            *
 *                                                                           *
 *    Description: This file is part of the ᴍᴅɪɴʏᴀɴᴇ ᴠ2😩 Project.           *
 *                 Unauthorized copying or distribution is prohibited.       *
 *                                                                           *
 *****************************************************************************/
import commandHandler from '../lib/commandHandler.js';
import store from '../lib/lightweight_store.js';
import { getMappingStats } from '../lib/lidMapping.js';
import { sendListMenu, sendQuickReplyButtons } from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';
import path from 'path';
import fs from 'fs';
import os from 'os';

const categoryEmojis = {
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
    utility: '⚙️',
    misc: '📂',
    moderation: '⚖️',
    settings: '⚡',
    converter: '🔄',
    economy: '💰'
};

function getCatEmoji(cat) {
    return categoryEmojis[String(cat).toLowerCase()] || '📂';
}

function formatTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: config.timeZone || 'UTC'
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

function formatMemory() {
    const used = (process.memoryUsage().rss / 1024 / 1024).toFixed(0);
    const total = (os.totalmem() / 1024 / 1024).toFixed(0);
    return `${used}MB / ${total}MB`;
}

function loadThumbBuffer() {
    const imagePath = path.join(process.cwd(), 'assets/thumb.png');
    try {
        if (fs.existsSync(imagePath)) {
            return fs.readFileSync(imagePath);
        }
    } catch {
        // Ignore thumbnail read errors
    }
    return null;
}

const menuStyles = [
    {
        name: 'Royal Hexagon',
        render({ info, categories, prefix }) {
            let t = `╭━━『 *${info.bot}* 』━⬣\n`;
            t += `┃ ✨ *Bot:* ${info.bot}\n`;
            t += `┃ 👤 *User:* ${info.user}\n`;
            t += `┃ 🔧 *Prefix:* ${info.prefix}\n`;
            t += `┃ 📦 *Plugins:* ${info.total}\n`;
            t += `┃ 💎 *Version:* ${info.version}\n`;
            t += `┃ 🌐 *Mode:* ${info.mode}\n`;
            t += `┃ ⏱️ *Uptime:* ${info.uptime}\n`;
            t += `┃ 🗂️ *LID Cache:* ${info.lids}\n`;
            t += `┃ ⏰ *Time:* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += `┃━━━ ${getCatEmoji(cat)} *${cat.toUpperCase()}* ━✦\n`;
                for (const c of cmds) t += `┃ ➤ ${prefix}${c}\n`;
            }
            t += `╰━━━━━━━━━━━━━⬣`;
            return t;
        }
    },
    {
        name: 'Starlight Orbit',
        render({ info, categories, prefix }) {
            let t = `◈╭─❍「 *${info.bot}* 」❍\n`;
            t += `◈├• 🌟 *Bot:* ${info.bot}\n`;
            t += `◈├• 👤 *User:* ${info.user}\n`;
            t += `◈├• ⚙️ *Prefix:* ${info.prefix}\n`;
            t += `◈├• 📦 *Plugins:* ${info.total}\n`;
            t += `◈├• 💎 *Version:* ${info.version}\n`;
            t += `◈├• 🌐 *Mode:* ${info.mode}\n`;
            t += `◈├• ⏱️ *Uptime:* ${info.uptime}\n`;
            t += `◈├• ⏰ *Time:* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += `◈├─❍「 ${getCatEmoji(cat)} *${cat.toUpperCase()}* 」❍\n`;
                for (const c of cmds) t += `◈├• ${prefix}${c}\n`;
            }
            t += `◈╰──★─☆──♪♪─❍`;
            return t;
        }
    },
    {
        name: 'Titanium Frame',
        render({ info, categories, prefix }) {
            let t = `┏━━━━ *${info.bot}* ━━━┓\n`;
            t += `┃• *Bot :* ${info.bot}\n`;
            t += `┃• *User :* ${info.user}\n`;
            t += `┃• *Prefixes :* ${info.prefix}\n`;
            t += `┃• *Plugins :* ${info.total}\n`;
            t += `┃• *Version :* ${info.version}\n`;
            t += `┃• *Mode :* ${info.mode}\n`;
            t += `┃• *Uptime :* ${info.uptime}\n`;
            t += `┃• *Time :* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += `┃━━━━ ${getCatEmoji(cat)} *${cat.toUpperCase()}* ━━◆\n`;
                for (const c of cmds) t += `┃ ▸ ${prefix}${c}\n`;
            }
            t += `┗━━━━━━━━━━━━━━━┛`;
            return t;
        }
    },
    {
        name: 'Crystal Double',
        render({ info, categories, prefix }) {
            let t = `✦═══ *${info.bot}* ═══✦\n`;
            t += `║➩ *Bot:* ${info.bot}\n`;
            t += `║➩ *User:* ${info.user}\n`;
            t += `║➩ *Prefixes:* ${info.prefix}\n`;
            t += `║➩ *Plugins:* ${info.total}\n`;
            t += `║➩ *Version:* ${info.version}\n`;
            t += `║➩ *Mode:* ${info.mode}\n`;
            t += `║➩ *Uptime:* ${info.uptime}\n`;
            t += `║➩ *Time:* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += `║══ ${getCatEmoji(cat)} *${cat.toUpperCase()}* ══✧\n`;
                for (const c of cmds) t += `║ ✦ ${prefix}${c}\n`;
            }
            t += `✦══════════════✦`;
            return t;
        }
    },
    {
        name: 'Bloom Floral',
        render({ info, categories, prefix }) {
            let t = `❀━━━ *${info.bot}* ━━━❀\n`;
            t += `┃☞ *Bot:* ${info.bot}\n`;
            t += `┃☞ *User:* ${info.user}\n`;
            t += `┃☞ *Prefixes:* ${info.prefix}\n`;
            t += `┃☞ *Plugins:* ${info.total}\n`;
            t += `┃☞ *Version:* ${info.version}\n`;
            t += `┃☞ *Uptime:* ${info.uptime}\n`;
            t += `┃☞ *Time:* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += `┃━━━〔 ${getCatEmoji(cat)} *${cat.toUpperCase()}* 〕━❀\n`;
                for (const c of cmds) t += `┃☞ ${prefix}${c}\n`;
            }
            t += `❀━━━━━━━━━━━━━━❀`;
            return t;
        }
    },
    {
        name: 'Diamond Pulse',
        render({ info, categories, prefix }) {
            let t = `◆━━━ *${info.bot}* ━━━◆\n`;
            t += `┃ ¤ *Bot:* ${info.bot}\n`;
            t += `┃ ¤ *User:* ${info.user}\n`;
            t += `┃ ¤ *Prefixes:* ${info.prefix}\n`;
            t += `┃ ¤ *Plugins:* ${info.total}\n`;
            t += `┃ ¤ *Version:* ${info.version}\n`;
            t += `┃ ¤ *Mode:* ${info.mode}\n`;
            t += `┃ ¤ *Time:* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += `┃━━ ${getCatEmoji(cat)} *${cat.toUpperCase()}* ━━◆◆\n`;
                for (const c of cmds) t += `┃ ¤ ${prefix}${c}\n`;
            }
            t += `◆━━━━━━━━━━━━━━━━◆`;
            return t;
        }
    },
    {
        name: 'Minimal Node',
        render({ info, categories, prefix }) {
            let t = `╭───⬣ *${info.bot}* ──⬣\n`;
            t += ` | ● *Bot:* ${info.bot}\n`;
            t += ` | ● *User:* ${info.user}\n`;
            t += ` | ● *Prefixes:* ${info.prefix}\n`;
            t += ` | ● *Plugins:* ${info.total}\n`;
            t += ` | ● *Version:* ${info.version}\n`;
            t += ` | ● *Time:* ${info.time}\n`;
            for (const [cat, cmds] of categories) {
                t += ` |───⬣ ${getCatEmoji(cat)} *${cat.toUpperCase()}* ──⬣\n`;
                for (const c of cmds) t += ` | ● ${prefix}${c}\n`;
            }
            t += `╰──────────⬣`;
            return t;
        }
    },
    {
        name: 'Cyber Matrix',
        render({ info, categories, prefix }) {
            let t = `╔════════════════════╗\n`;
            t += `║  ⚡ *${info.bot}* ⚡\n`;
            t += `╠════════════════════╣\n`;
            t += `║ ▸ *USER   :* ${info.user}\n`;
            t += `║ ▸ *MODE   :* ${info.mode.toUpperCase()}\n`;
            t += `║ ▸ *PREFIX :* ${info.prefix}\n`;
            t += `║ ▸ *CMDS   :* ${info.total}\n`;
            t += `║ ▸ *UPTIME :* ${info.uptime}\n`;
            t += `║ ▸ *RAM    :* ${info.ram}\n`;
            t += `║ ▸ *LID DB :* ${info.lids} mapped\n`;
            t += `╚════════════════════╝\n`;
            for (const [cat, cmds] of categories) {
                t += `\n┌─『 ${getCatEmoji(cat)} *${cat.toUpperCase()}* (${cmds.length}) 』\n`;
                cmds.forEach((c, i) => {
                    t += `${i === cmds.length - 1 ? '└' : '├'}─ ${prefix}${c}\n`;
                });
            }
            t += `\n_💡 Tip: Tap buttons below or try ${prefix}bmenu_`;
            return t;
        }
    },
    {
        name: 'Crystal Glass',
        render({ info, categories, prefix }) {
            let t = `╭┈─〔 *${info.bot}* 〕─┈╮\n`;
            t += `┆ ✦ *Hi:* ${info.user}\n`;
            t += `┆ ✦ *Ver:* v${info.version} • ${info.mode}\n`;
            t += `┆ ✦ *Cmds:* ${info.total} • *Prefix:* ${info.prefix}\n`;
            t += `┆ ✦ *Time:* ${info.time} • *Up:* ${info.uptime}\n`;
            t += `┆ ✦ *RAM:* ${info.ram} • *LIDs:* ${info.lids}\n`;
            t += `╰┈─────────────────┈╯\n`;
            for (const [cat, cmds] of categories) {
                t += `\n*${getCatEmoji(cat)} ${cat.toUpperCase()}*\n`;
                t += `> ${cmds.map(c => `${prefix}${c}`).join('  •  ')}\n`;
            }
            return t;
        }
    },
    {
        name: 'Royal Luxe',
        render({ info, categories, prefix }) {
            let t = `┏━♕━ *${info.bot}* ━♕━┓\n`;
            t += `┃ 👑 *Owner:* ${info.owner}\n`;
            t += `┃ 👤 *User:* ${info.user}\n`;
            t += `┃ 🧩 *Plugins:* ${info.total} active\n`;
            t += `┃ 🔗 *LID Map:* ${info.lids} synced\n`;
            t += `┃ ⚙️ *Mode:* ${info.mode} | *Prefix:* ${info.prefix}\n`;
            t += `┃ 🕒 *Time:* ${info.time} | *Up:* ${info.uptime}\n`;
            t += `┗━━━━━━━━━━━━━━━━━━━┛\n`;
            for (const [cat, cmds] of categories) {
                t += `\n╭── ${getCatEmoji(cat)} *${cat.toUpperCase()}*\n`;
                t += `│ ${cmds.map(c => `\`${prefix}${c}\``).join(' ')}\n`;
                t += `╰──────────────\n`;
            }
            return t;
        }
    }
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function buildCategorySections(prefix) {
    const entries = Array.from(commandHandler.categories.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const sections = [];
    for (let i = 0; i < entries.length; i += 10) {
        const chunk = entries.slice(i, i + 10);
        sections.push({
            title: i === 0 ? 'Categories' : `More Categories (${Math.floor(i / 10) + 1})`,
            rows: chunk.map(([cat, cmds]) => ({
                id: `${prefix}menu ${cat}`,
                title: `${getCatEmoji(cat)} ${cat.toUpperCase()}`,
                description: `${cmds.length} commands • tap to view`
            }))
        });
    }
    return sections;
}

export default {
    command: 'menu',
    aliases: ['help', 'commands', 'h', 'list', 'allmenu'],
    category: 'general',
    description: 'Show all commands with stylish themes and clickable buttons',
    usage: '.menu [command | category | list | style <1-10>]',
    async handler(sock, message, args, context) {
        const { chatId, channelInfo } = context;
        const prefix = config.prefixes[0] || '.';
        const thumb = loadThumbBuffer();
        const userName = message.pushName || 'User';
        const botMode = await store.getBotMode().catch(() => 'public');
        const lidStats = getMappingStats();

        // 1. Interactive Category List picker (.menu list) — works on iOS, Android & Web
        if (args[0]?.toLowerCase() === 'list') {
            return await sendListMenu(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ${toSmallCaps('categories')}`,
                    body: `✨ *Hi ${userName}!*\n${toSmallCaps('select any category below to view commands.')}\n\n📦 *${toSmallCaps('total')}:* ${commandHandler.commands.size}\n🗂️ *${toSmallCaps('categories')}:* ${commandHandler.categories.size}\n🔗 *${toSmallCaps('lid cache')}:* ${lidStats.totalMappings}\n\n${buildWatermarkBlock()}`,
                    buttonText: 'Open Categories',
                    footer: BRAND.FOOTER,
                    sections: buildCategorySections(prefix)
                },
                message
            );
        }

        // 2. Explicit theme selection (.menu style <1-10>)
        let selectedStyle = null;
        if (args[0]?.toLowerCase() === 'style' && args[1]) {
            const idx = parseInt(args[1], 10);
            if (!isNaN(idx) && idx >= 1 && idx <= menuStyles.length) {
                selectedStyle = menuStyles[idx - 1];
            } else {
                const list = menuStyles.map((s, i) => `• *${i + 1}.* ${s.name}`).join('\n');
                return await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: 'Menu Themes',
                        body: `🎨 *Available Menu Styles (1–${menuStyles.length})*\n\n${list}\n\n_Usage:_ \`${prefix}menu style 8\``,
                        footer: config.botName,
                        buttons: [
                            { id: `${prefix}menu style 8`, text: 'Cyber Matrix' },
                            { id: `${prefix}menu style 9`, text: 'Crystal Glass' },
                            { id: `${prefix}menu style 10`, text: 'Royal Luxe' }
                        ]
                    },
                    message
                );
            }
        }

        // 3. Command info lookup or category filter (.menu <cmd | category>)
        if (args.length && !selectedStyle) {
            const isCatPrefix = args[0].toLowerCase() === 'cat' && args[1];
            const searchTerm = (isCatPrefix ? args[1] : args[0]).toLowerCase();

            // Check category match first if explicit or exact match
            if (commandHandler.categories.has(searchTerm)) {
                const cmds = commandHandler.getCommandsByCategory(searchTerm);
                const emoji = getCatEmoji(searchTerm);
                let catText = `╭━━『 ${emoji} *${searchTerm.toUpperCase()}* 』━⬣\n`;
                catText += `┃ 📊 *Commands:* ${cmds.length}\n`;
                catText += `┃ 🔧 *Prefix:* ${prefix}\n`;
                catText += `┣━━━━━━━━━━━━━━⬣\n`;
                for (const c of cmds) {
                    const meta = commandHandler.commands.get(c.toLowerCase());
                    const off = commandHandler.disabledCommands.has(c.toLowerCase());
                    catText += `┃ ${off ? '🔴' : '🟢'} *${prefix}${c}*${meta?.description ? `\n┃    _${meta.description.slice(0, 48)}_` : ''}\n`;
                }
                catText += `╰━━━━━━━━━━━━━━⬣\n\n${buildWatermarkBlock()}`;

                return await sendQuickReplyButtons(
                    sock,
                    chatId,
                    {
                        title: `${emoji} ${searchTerm.toUpperCase()}`,
                        body: catText,
                        footer: BRAND.FOOTER,
                        image: thumb || undefined,
                        buttons: [
                            { id: `${prefix}menu list`, text: '📂 Categories' },
                            { id: `${prefix}menu`, text: '📜 All Menu' },
                            { id: `${prefix}bmenu`, text: '✨ Hub' }
                        ]
                    },
                    message
                );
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
                        text: `❌ Command or category "${args[0]}" not found.\n\nUse ${prefix}menu to see all commands or ${prefix}menu list for interactive categories.`,
                        ...channelInfo
                    },
                    { quoted: message }
                );
            }

            const cmdText = `╭━━━━━━━━━━━━━━⬣
┃ 📌 *COMMAND INFO*
┃
┃ ⚡ *Command:* ${prefix}${cmd.command}
┃ 📝 *Desc:* ${cmd.description || 'No description'}
┃ 📖 *Usage:* ${cmd.usage || `${prefix}${cmd.command}`}
┃ 🏷️ *Category:* ${getCatEmoji(cmd.category || 'misc')} ${cmd.category || 'misc'}
┃ 🔖 *Aliases:* ${cmd.aliases?.length ? cmd.aliases.map((a) => prefix + a).join(', ') : 'None'}
┃ 🛡️ *Access:* ${cmd.strictOwnerOnly ? 'Owner Only' : cmd.ownerOnly ? 'Owner/Sudo' : cmd.adminOnly ? 'Group Admin' : 'Everyone'}
┃
╰━━━━━━━━━━━━━━⬣`;

            return await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${prefix}${cmd.command}`,
                    body: cmdText,
                    footer: config.botName,
                    image: thumb || undefined,
                    buttons: [
                        { id: `${prefix}menu ${cmd.category || 'general'}`, text: '📂 Category' },
                        { id: `${prefix}menu`, text: '📜 Full Menu' },
                        { id: `${prefix}smenu`, text: '⚡ Smart Menu' }
                    ]
                },
                message
            );
        }

        // 4. Full stylish menu (random or selected style) + clickable buttons
        const style = selectedStyle || pick(menuStyles);
        const text = `${style.render({
            title: BRAND.BOT_NAME_STYLED,
            prefix,
            info: {
                bot: BRAND.BOT_NAME_STYLED,
                owner: BRAND.AUTHOR_STYLED,
                user: userName,
                prefix: config.prefixes.join(', '),
                total: commandHandler.commands.size,
                version: config.version || BRAND.VERSION,
                mode: botMode,
                uptime: formatUptime(),
                ram: formatMemory(),
                lids: lidStats.totalMappings,
                time: formatTime()
            },
            categories: commandHandler.categories
        })}\n\n${buildWatermarkBlock()}`;

        await sendQuickReplyButtons(
            sock,
            chatId,
            {
                title: `${BRAND.BOT_NAME_STYLED} • ᴏғғɪᴄɪᴀʟ`,
                subtitle: `${toSmallCaps('style')}: ${toSmallCaps(style.name)}`,
                body: text,
                footer: BRAND.FOOTER,
                image: thumb || undefined,
                buttons: [
                    { id: `${prefix}menu list`, text: '📂 Categories' },
                    { id: `${prefix}smenu`, text: '⚡ Smart Menu' },
                    { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                    { id: `${prefix}alive`, text: '💓 Alive' }
                ]
            },
            message
        );
    }
};