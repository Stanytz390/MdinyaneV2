import fs from 'fs';
import path from 'path';
import commandHandler from '../lib/commandHandler.js';
import { getMappingStats } from '../lib/lidMapping.js';
import { sendQuickReplyButtons } from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock } from '../lib/core/.brandCore.js';

function getBaileysVersion() {
    try {
        const pkgPath = path.join(process.cwd(), 'node_modules/@whiskeysockets/baileys/package.json');
        if (fs.existsSync(pkgPath)) {
            return JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || 'unknown';
        }
    } catch {
        // Ignore
    }
    return 'unknown';
}

export default {
    command: 'waupdate',
    aliases: ['wafeatures', 'botupdates', 'changelog'],
    category: 'info',
    description: 'Show latest WhatsApp updates, Baileys version, LID mapping status & interactive engine info',
    usage: '.waupdate',
    async handler(sock, message, _args, context) {
        const { chatId, config } = context;
        const prefix = config.prefixes?.[0] || '.';
        const baileysVer = getBaileysVersion();
        const lidStats = getMappingStats();

        const body =
            `╭━━『 *🆕 WHATSAPP UPDATE STATUS* 』━⬣\n` +
            `┃\n` +
            `┃ ⚙️ *Baileys Engine:* v${baileysVer}\n` +
            `┃ 📦 *Total Plugins:* ${commandHandler.commands.size}\n` +
            `┃ 🗂️ *Categories:* ${commandHandler.categories.size}\n` +
            `┃ 🔗 *LID Mappings:* ${lidStats.totalMappings} cached\n` +
            `┃\n` +
            `┃ *✨ NEW ENHANCEMENTS:*\n` +
            `┃ ✅ Bidirectional LID ⇄ PN Auto-Mapping\n` +
            `┃ ✅ Native iOS / Android / Web Buttons\n` +
            `┃ ✅ Interactive Category List Dropdown\n` +
            `┃ ✅ Swipeable Carousel Cards (\`${prefix}bmenu cards\`)\n` +
            `┃ ✅ One-Tap Copy / URL / Call CTAs\n` +
            `┃ ✅ 10 Stylish Menu Themes (\`${prefix}menu style\`)\n` +
            `┃ ✅ Group Status Support (\`${prefix}gstatus\`)\n` +
            `┃ ✅ Unified Native Flow Reply Parser\n` +
            `┃ ✅ All 256+ Old Features Preserved\n` +
            `┃ ✅ Auto-Follow Channels & Auto-React\n` +
            `┃\n` +
            `╰━━━━━━━━━━━━━━⬣\n\n` +
            `${buildWatermarkBlock()}`;

        await sendQuickReplyButtons(
            sock,
            chatId,
            {
                title: `${BRAND.BOT_NAME_STYLED} • v${BRAND.VERSION}`,
                body,
                footer: BRAND.FOOTER,
                buttons: [
                    { id: `${prefix}bmenu`, text: '🎛️ Open Hub' },
                    { id: `${prefix}menu style`, text: '🎨 Themes' },
                    { id: `${prefix}lidmap stats`, text: '🔗 LID Stats' },
                    { id: `${prefix}alive`, text: '💓 Status' }
                ]
            },
            message
        );
    }
};
