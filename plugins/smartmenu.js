import config from '../config.js';
import CommandHandler from '../lib/commandHandler.js';
import store from '../lib/lightweight_store.js';
import { getMappingStats } from '../lib/lidMapping.js';
import { sendQuickReplyButtons } from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock } from '../lib/core/.brandCore.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

const menuEmojis = ['✨', '🌟', '⭐', '💫', '🎯', '🎨', '🎪', '🎭'];
const activeEmojis = ['✅', '🟢', '💚', '✔️', '☑️'];
const disabledEmojis = ['❌', '🔴', '⛔', '🚫', '❎'];
const fastEmojis = ['⚡', '🚀', '💨', '⏱️', '🔥'];
const slowEmojis = ['🐢', '🐌', '⏳', '⌛', '🕐'];

const categoryEmojis = {
    general: ['📱', '🔧', '⚙️', '🛠️'],
    owner: ['👑', '🔱', '💎', '🎖️'],
    admin: ['🛡️', '⚔️', '🔐', '👮'],
    group: ['👥', '👫', '🧑‍🤝‍🧑', '👨‍👩‍👧‍👦'],
    download: ['📥', '⬇️', '💾', '📦'],
    ai: ['🤖', '🧠', '💭', '🎯'],
    search: ['🔍', '🔎', '🕵️', '📡'],
    apks: ['📲', '📦', '💿', '🗂️'],
    info: ['ℹ️', '📋', '📊', '📄'],
    fun: ['🎮', '🎲', '🎰', '🎪'],
    stalk: ['👀', '🔭', '🕵️', '🎯'],
    games: ['🎮', '🕹️', '🎯', '🏆'],
    images: ['🖼️', '📸', '🎨', '🌄'],
    menu: ['📜', '📋', '📑', '📚'],
    tools: ['🔨', '🔧', '⚡', '🛠️'],
    stickers: ['🎭', '😀', '🎨', '🖼️'],
    quotes: ['💬', '📖', '✍️', '💭'],
    music: ['🎵', '🎶', '🎧', '🎤'],
    utility: ['📂', '🔧', '⚙️', '🛠️']
};

function getRandomEmoji(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function getCategoryEmoji(category) {
    const emojis = categoryEmojis[category.toLowerCase()] || ['📂', '📁', '🗂️', '📋'];
    return getRandomEmoji(emojis);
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
    let s = Math.floor(process.uptime());
    const h = Math.floor(s / 3600);
    s %= 3600;
    const m = Math.floor(s / 60);
    return `${h}h ${m}m`;
}

export default {
    command: 'smenu',
    aliases: ['shelp', 'smart', 'help2'],
    category: 'general',
    description: 'Interactive smart menu with live status and clickable buttons',
    usage: '.smenu',
    isPrefixless: true,
    async handler(sock, message, _args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const prefix = config.prefixes?.[0] || '.';
        try {
            const imagePath = path.join(process.cwd(), 'assets/thumb.png');
            const thumbnail = fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null;
            const categories = Array.from(CommandHandler.categories.keys());
            const stats = CommandHandler.getDiagnostics();
            const botMode = await store.getBotMode().catch(() => 'public');
            const lidStats = getMappingStats();
            const ramUsed = (process.memoryUsage().rss / 1024 / 1024).toFixed(0);
            const ramTotal = (os.totalmem() / 1024 / 1024).toFixed(0);

            const menuEmoji = getRandomEmoji(menuEmojis);
            const activeEmoji = getRandomEmoji(activeEmojis);
            const disabledEmoji = getRandomEmoji(disabledEmojis);
            const fastEmoji = getRandomEmoji(fastEmojis);
            const slowEmoji = getRandomEmoji(slowEmojis);

            let menuText = `${menuEmoji} *${config.botName || 'ᴍᴅɪɴʏᴀɴᴇ ᴠ2😩'}* ${menuEmoji}\n\n`;
            menuText += `┏━━━━━━━━━━━━━━━━━━┓\n`;
            menuText += `┃ 📱 *Bot:* ${config.botName || 'ᴍᴅɪɴʏᴀɴᴇ ᴠ2😩'}\n`;
            menuText += `┃ 🔖 *Version:* ${config.version || '2.0.0'}\n`;
            menuText += `┃ 👤 *Owner:* ${config.botOwner || 'Unknown'}\n`;
            menuText += `┃ 🌐 *Mode:* ${botMode}\n`;
            menuText += `┃ ⏱️ *Uptime:* ${formatUptime()}\n`;
            menuText += `┃ 💾 *RAM:* ${ramUsed}MB / ${ramTotal}MB\n`;
            menuText += `┃ 🔗 *LID Cache:* ${lidStats.totalMappings}\n`;
            menuText += `┃ ⏰ *Time:* ${formatTime()}\n`;
            menuText += `┃ ℹ️ *Prefix:* ${config.prefixes ? config.prefixes.join(', ') : '.'}\n`;
            menuText += `┃ 📊 *Plugins:* ${CommandHandler.commands.size}\n`;
            menuText += `┗━━━━━━━━━━━━━━━━━━┛\n\n`;

            const topCmds = stats.slice(0, 3).filter(s => s.usage > 0);
            if (topCmds.length > 0) {
                menuText += `🔥 *TOP COMMANDS:*\n`;
                topCmds.forEach((c, i) => {
                    const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉';
                    menuText += `${rank} ${prefix}${c.command} • ${c.usage} uses\n`;
                });
                menuText += `\n`;
            }

            for (const cat of categories) {
                const catEmoji = getCategoryEmoji(cat);
                menuText += `${catEmoji} *${cat.toUpperCase()}*\n`;
                menuText += `┌─────────────────\n`;
                const catCmds = CommandHandler.getCommandsByCategory(cat);
                catCmds.forEach((cmdName, index) => {
                    const isLast = index === catCmds.length - 1;
                    const branch = isLast ? '└' : '├';
                    const isOff = CommandHandler.disabledCommands.has(cmdName.toLowerCase());
                    const cmdStats = stats.find(s => s.command === cmdName.toLowerCase());
                    const statusIcon = isOff ? disabledEmoji : activeEmoji;
                    let speedTag = '';
                    if (cmdStats && !isOff) {
                        const ms = parseFloat(cmdStats.average_speed);
                        if (ms > 0 && ms < 100) speedTag = ` ${fastEmoji}`;
                        else if (ms > 1000) speedTag = ` ${slowEmoji}`;
                    }
                    menuText += `${branch}─ ${statusIcon} ${prefix}${cmdName}${speedTag}\n`;
                });
                menuText += `\n`;
            }

            menuText += `┌────────────────\n`;
            menuText += `├  💡 *LEGEND*\n`;
            menuText += `├─ ${activeEmoji} Active Command\n`;
            menuText += `├─ ${disabledEmoji} Disabled Command\n`;
            menuText += `├─ ${fastEmoji} Fast Response\n`;
            menuText += `├─ ${slowEmoji} Slow Response\n`;
            menuText += `└────────────────\n\n${buildWatermarkBlock()}`;

            await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • sᴍᴀʀᴛ ᴍᴇɴᴜ`,
                    subtitle: 'Live Status • iOS & Android',
                    body: menuText,
                    footer: BRAND.FOOTER,
                    image: thumbnail || undefined,
                    buttons: [
                        { id: `${prefix}menu list`, text: '📂 Categories' },
                        { id: `${prefix}menu`, text: '📜 Stylish Menu' },
                        { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                        { id: `${prefix}ping`, text: '🏓 Ping' }
                    ]
                },
                message
            );
        } catch (error) {
            console.error('Menu Error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ *Menu Error*\n\n${error.message}`
            }, { quoted: message });
        }
    }
};
