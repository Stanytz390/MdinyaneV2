import fs from 'fs';
import path from 'path';
import { getMappingStats } from '../lib/lidMapping.js';
import { sendQuickReplyButtons } from '../lib/interactive.js';
import BRAND, { buildWatermarkBlock, toSmallCaps } from '../lib/core/.brandCore.js';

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

        const body = [
            `✦ *${BRAND.BOT_NAME_STYLED}* • _${toSmallCaps('updates')}_`,
            `───────────────`,
            `> ⚙️ ʙᴀɪʟᴇʏs: v${baileysVer}  •  ʟɪᴅ: ${lidStats.totalMappings}`,
            ``,
            `> ✅ ${toSmallCaps('lid ⇄ pn auto-mapping')}`,
            `> ✅ ${toSmallCaps('ios / android / web buttons')}`,
            `> ✅ ${toSmallCaps('dropdown menu & carousel cards')}`,
            `> ✅ ${toSmallCaps('6 compact modern menu themes')}`,
            `> ✅ ${toSmallCaps('group status support')} (\`${prefix}gstatus\`)`,
            `> ✅ ${toSmallCaps('auto-follow channels & auto-react')}`,
            `> ✅ ${toSmallCaps('safe baileys v6/v7 compatibility')}`,
            ``,
            buildWatermarkBlock()
        ].join('\n');

        await sendQuickReplyButtons(
            sock,
            chatId,
            {
                title: `${BRAND.BOT_NAME_STYLED} • v${BRAND.VERSION}`,
                body,
                footer: BRAND.FOOTER,
                buttons: [
                    { id: `${prefix}bmenu`, text: '🎛️ Hub' },
                    { id: `${prefix}menu style`, text: '🎨 Themes' },
                    { id: `${prefix}lidmap stats`, text: '🔗 LID Stats' },
                    { id: `${prefix}alive`, text: '💓 Alive' }
                ]
            },
            message
        );
    }
};
