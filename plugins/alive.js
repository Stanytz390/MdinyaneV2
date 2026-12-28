import os from 'os';
import process from 'process';
import fs from 'fs';
import path from 'path';
import commandHandler from '../lib/commandHandler.js';
import { getMappingStats } from '../lib/lidMapping.js';
import { sendQuickReplyButtons } from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock } from '../lib/core/.brandCore.js';

export default {
    command: 'alive',
    aliases: ['status', 'bot'],
    category: 'general',
    description: 'Check bot status and system info with clickable buttons',
    usage: '.alive',
    isPrefixless: true,
    async handler(sock, message, _args, context) {
        const { chatId, config } = context;
        const prefix = config.prefixes?.[0] || '.';
        try {
            let uptime = Math.floor(process.uptime());
            const days = Math.floor(uptime / 86400);
            uptime %= 86400;
            const hours = Math.floor(uptime / 3600);
            uptime %= 3600;
            const minutes = Math.floor(uptime / 60);
            const seconds = Number(uptime) % 60;
            const uptimeParts = [];
            if (days) uptimeParts.push(`${days}d`);
            if (hours) uptimeParts.push(`${hours}h`);
            if (minutes) uptimeParts.push(`${minutes}m`);
            if (seconds || uptimeParts.length === 0) uptimeParts.push(`${seconds}s`);
            const uptimeText = uptimeParts.join(' ');
            const totalMem = (os.totalmem() / 1024 / 1024).toFixed(2);
            const freeMem = (os.freemem() / 1024 / 1024).toFixed(2);
            const usedMem = (Number(totalMem) - Number(freeMem)).toFixed(2);
            const cpuLoad = os.loadavg()[0].toFixed(2);
            const platform = os.platform();
            const arch = os.arch();
            const nodeVersion = process.version;
            const lidStats = getMappingStats();
            const thumbPath = path.join(process.cwd(), 'assets/thumb.png');
            const thumb = fs.existsSync(thumbPath) ? fs.readFileSync(thumbPath) : undefined;

            const text =
                `╭━━『 *${config.botName} IS ACTIVE!* 』━⬣\n` +
                `┃\n` +
                `┃ 🔖 *Version:* ${config.version}\n` +
                `┃ ⏱️ *Uptime:* ${uptimeText}\n` +
                `┃ 💾 *RAM Usage:* ${usedMem} MB / ${totalMem} MB\n` +
                `┃ 📊 *CPU Load:* ${cpuLoad}\n` +
                `┃ 📦 *Plugins:* ${commandHandler.commands.size}\n` +
                `┃ 🔗 *LID Cached:* ${lidStats.totalMappings}\n` +
                `┃ 💻 *Platform:* ${platform} (${arch})\n` +
                `┃ 🟢 *Node.js:* ${nodeVersion}\n` +
                `┃\n` +
                `╰━━━━━━━━━━━━━━⬣\n\n` +
                `${buildWatermarkBlock()}`;

            await sendQuickReplyButtons(
                sock,
                chatId,
                {
                    title: `${BRAND.BOT_NAME_STYLED} • ᴏɴʟɪɴᴇ`,
                    body: text,
                    footer: BRAND.FOOTER,
                    image: thumb,
                    buttons: [
                        { id: `${prefix}menu`, text: '📜 Menu' },
                        { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                        { id: `${prefix}ping`, text: '🏓 Ping' },
                        { id: 'owner', text: '👑 Owner' }
                    ]
                },
                message
            );
        } catch (error) {
            console.error('Error in alive command:', error);
            await sock.sendMessage(chatId, { text: '✅ Bot is alive and running!' }, { quoted: message });
        }
    }
};
