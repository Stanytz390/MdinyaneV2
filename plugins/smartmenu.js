import config from '../config.js';
import CommandHandler from '../lib/commandHandler.js';
import store from '../lib/lightweight_store.js';
import { getMappingStats } from '../lib/lidMapping.js';
import { sendQuickReplyButtons } from '../lib/interactive.js';
import { registerMenuSession } from './list.js';
import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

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

function formatTime() {
    return new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: config.timeZone || 'UTC'
    });
}

function formatUptime() {
    let s = Math.floor(process.uptime());
    const d = Math.floor(s / 86400);
    s %= 86400;
    const h = Math.floor(s / 3600);
    s %= 3600;
    const m = Math.floor(s / 60);
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
}

export default {
    command: 'smenu',
    aliases: ['shelp', 'smart', 'help2'],
    category: 'general',
    description: 'Compact vertical reply-by-number smart menu with live status and clickable buttons',
    usage: '.smenu',
    isPrefixless: true,
    async handler(sock, message, _args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const prefix = config.prefixes?.[0] || '.';
        try {
            const imagePath = path.join(process.cwd(), 'assets/thumb.png');
            const thumbnail = fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null;
            const categories = Array.from(CommandHandler.categories.keys()).sort((a, b) => a.localeCompare(b));
            const stats = CommandHandler.getDiagnostics();
            const botMode = await store.getBotMode().catch(() => 'public');
            const lidStats = getMappingStats();
            const ramUsed = (process.memoryUsage().rss / 1024 / 1024).toFixed(0);
            const ramTotal = (os.totalmem() / 1024 / 1024).toFixed(0);

            const lines = [
                `✦ *${BRAND.BOT_NAME_STYLED}*  •  _${toSmallCaps('smart')}_`,
                `───────────────`,
                `> ᴍᴏᴅᴇ: ${toSmallCaps(botMode)}  •  ᴘʀᴇғɪx: \`${(config.prefixes || ['.']).join(' ')}\``,
                `> ᴜᴘᴛɪᴍᴇ: ${formatUptime()}  •  ʀᴀᴍ: ${ramUsed}/${ramTotal} MB`,
                `> ʟɪᴅ: ${lidStats.totalMappings}  •  ᴛɪᴍᴇ: ${formatTime()}`
            ];

            const topCmds = stats.slice(0, 3).filter((s) => s.usage > 0);
            if (topCmds.length > 0) {
                lines.push('');
                lines.push(`*${toSmallCaps('top commands')}*`);
                topCmds.forEach((c, i) => {
                    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉';
                    lines.push(`> ${medal} \`${prefix}${c.command}\``);
                });
            }

            lines.push('');
            lines.push(`*${toSmallCaps('reply with a number')}*`);
            categories.forEach((cat, idx) => {
                lines.push(`> *${idx + 1}.* ${categoryIcons[cat] || '▸'} ${toSmallCaps(cat)}`);
            });
            lines.push(`> *0.* 📋 ${toSmallCaps('all commands')}`);
            lines.push('');
            lines.push(buildWatermarkBlock());

            const sent = await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • sᴍᴀʀᴛ`,
                    body: lines.join('\n'),
                    footer: BRAND.FOOTER,
                    image: thumbnail || undefined,
                    buttons: [
                        { id: `${prefix}menu list`, text: '📂 Categories' },
                        { id: `${prefix}menu style`, text: '🎨 Themes' },
                        { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                        { id: `${prefix}ping`, text: '🏓 Ping' }
                    ]
                },
                message
            );
            registerMenuSession(chatId, sent, { type: 'main', categories });
        } catch (error) {
            console.error('Menu Error:', error);
            await sock.sendMessage(
                chatId,
                { text: `❌ *Menu Error*\n\n${error.message}` },
                { quoted: message }
            );
        }
    }
};
