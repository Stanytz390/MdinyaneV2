/*****************************************************************************
 *                                                                           *
 *                     Developed By StanyTz                                  *
 *                                                                           *
 *  🌐  GitHub   : https://github.com/Stanytz390/MdinyaneV2                  *
 *  ▶️  YouTube  : https://youtube.com/@Stanytz_tricks                       *
 *  💬  WhatsApp : https://whatsapp.com/channel/0029Vb7fzu4EwEjmsD4Tzs1p     *
 *                                                                           *
 *    © 2026 MDINYANE V2. All rights reserved.                               *
 *                                                                           *
 *    Description: Download WhatsApp session credentials from Pastebin /     *
 *                 paste.rs using the unique MDINYANE~V2~PB~<pasteId>        *
 *                 format (with legacy fallback) into session/creds.json.    *
 *                                                                           *
 *****************************************************************************/

import fs from 'fs';
import path from 'path';
import axios from 'axios';

const VALID_PASTE_ID = /^[A-Za-z0-9_-]{3,64}$/;

/**
 * Parse a session identifier into { provider, pasteId, format }.
 *
 * Supported formats:
 *   - MDINYANE~V2~PB~<pasteId>  (Primary: Pastebin first, paste.rs fallback)
 *   - MDINYANE~V2~PR~<pasteId>  (paste.rs first, Pastebin fallback)
 *   - MDINYANE~V2~<pasteId>     (Short branded: Pastebin first, paste.rs fallback)
 *   - Legacy: stany~bots_<pasteId>, Stanytz378/iamlegendv2_<pasteId>
 *   - Raw paste ID (fallback)
 *
 * @param {string} txt - Full session identifier
 * @returns {{ provider: 'pastebin' | 'pasters', pasteId: string, format: string } | null}
 */
export function parseSessionId(txt) {
    if (typeof txt !== 'string') return null;
    const raw = txt.trim();
    if (!raw) return null;

    // 1. Primary MDINYANE~V2~... format (tilde separator never collides with _)
    if (/^MDINYANE~V2~/i.test(raw)) {
        const parts = raw.split('~').map((p) => p.trim()).filter(Boolean);
        // MDINYANE~V2~PB~<id> or MDINYANE~V2~PR~<id>
        if (parts.length >= 4) {
            const code = parts[2].toUpperCase();
            const pasteId = parts.slice(3).join('~');
            if (!VALID_PASTE_ID.test(pasteId)) return null;
            if (code === 'PR') {
                return { provider: 'pasters', pasteId, format: 'MDINYANE~V2~PR' };
            }
            return { provider: 'pastebin', pasteId, format: 'MDINYANE~V2~PB' };
        }
        // Short MDINYANE~V2~<id>
        if (parts.length === 3 && VALID_PASTE_ID.test(parts[2])) {
            return { provider: 'pastebin', pasteId: parts[2], format: 'MDINYANE~V2' };
        }
        return null;
    }

    // 2. Legacy formats (split on FIRST underscore after known prefix so IDs with _ stay intact)
    const legacyPrefixes = ['stany~bots_', 'Stanytz378/iamlegendv2_'];
    for (const prefix of legacyPrefixes) {
        if (raw.toLowerCase().startsWith(prefix.toLowerCase())) {
            const pasteId = raw.slice(prefix.length).trim();
            if (!VALID_PASTE_ID.test(pasteId)) return null;
            return { provider: 'pastebin', pasteId, format: 'legacy' };
        }
    }

    // 3. Generic underscore legacy fallback (takes everything after first underscore)
    const underscoreIdx = raw.indexOf('_');
    if (underscoreIdx > 0 && underscoreIdx < raw.length - 1) {
        const pasteId = raw.slice(underscoreIdx + 1).trim();
        if (VALID_PASTE_ID.test(pasteId)) {
            return { provider: 'pastebin', pasteId, format: 'legacy' };
        }
    }

    // 4. Raw paste ID fallback
    if (VALID_PASTE_ID.test(raw)) {
        return { provider: 'pastebin', pasteId: raw, format: 'raw' };
    }

    return null;
}

/**
 * Validate and extract a JSON string response from a paste host.
 * @param {any} data
 * @returns {string | null}
 */
function normalizeJsonPayload(data) {
    const content = typeof data === 'string' ? data : JSON.stringify(data);
    const trimmed = content.trim();
    if (trimmed && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
        return content;
    }
    return null;
}

/**
 * Attempts to fetch raw JSON credentials from Pastebin.
 * @param {string} pasteId
 * @returns {Promise<string | null>}
 */
async function fetchFromPastebin(pasteId) {
    try {
        const url = `https://pastebin.com/raw/${encodeURIComponent(pasteId)}`;
        console.log(`[SESSION] Trying Pastebin: ${url}`);
        const response = await axios.get(url, { timeout: 15000 });
        const payload = normalizeJsonPayload(response.data);
        if (payload) {
            console.log(`[SESSION] Pastebin success, length: ${payload.length}`);
            return payload;
        }
        console.warn('[SESSION] Pastebin returned non-JSON content');
        return null;
    } catch (error) {
        console.warn(`[SESSION] Pastebin fetch failed: ${error.message}`);
        return null;
    }
}

/**
 * Attempts to fetch raw JSON credentials from paste.rs.
 * @param {string} pasteId
 * @returns {Promise<string | null>}
 */
async function fetchFromPasteRs(pasteId) {
    try {
        const url = `https://paste.rs/${encodeURIComponent(pasteId)}`;
        console.log(`[SESSION] Trying paste.rs: ${url}`);
        const response = await axios.get(url, { timeout: 15000 });
        const payload = normalizeJsonPayload(response.data);
        if (payload) {
            console.log(`[SESSION] paste.rs success, length: ${payload.length}`);
            return payload;
        }
        console.warn('[SESSION] paste.rs returned non-JSON content');
        return null;
    } catch (error) {
        console.warn(`[SESSION] paste.rs fetch failed: ${error.message}`);
        return null;
    }
}

/**
 * Downloads credentials from Pastebin / paste.rs and saves them to session/creds.json.
 * @param {string} txt - Session ID (e.g. "MDINYANE~V2~PB~AbC123xy")
 */
async function SaveCreds(txt) {
    const parsed = parseSessionId(txt);
    if (!parsed) {
        throw new Error('Invalid session ID format. Expected: MDINYANE~V2~PB~<pasteId>');
    }

    const { provider, pasteId, format } = parsed;
    console.log(`📥 Downloading session [${format}] (ID: ${pasteId})`);

    const fetchOrder =
        provider === 'pasters'
            ? [fetchFromPasteRs, fetchFromPastebin]
            : [fetchFromPastebin, fetchFromPasteRs];

    let data = null;
    for (const fetcher of fetchOrder) {
        data = await fetcher(pasteId);
        if (data) break;
    }

    if (!data) {
        throw new Error(
            'Failed to download credentials from Pastebin and paste.rs.\n' +
            'The paste may have expired or the session ID is invalid.\n' +
            `Session ID: MDINYANE~V2~PB~${pasteId}`
        );
    }

    // Validate that the downloaded content is valid JSON
    try {
        JSON.parse(data);
    } catch {
        throw new Error(`Downloaded session data is not valid JSON: ${data.substring(0, 100)}...`);
    }

    const sessionDir = path.join(process.cwd(), 'session');
    if (!fs.existsSync(sessionDir)) {
        fs.mkdirSync(sessionDir, { recursive: true });
        console.log(`[SESSION] Created session directory: ${sessionDir}`);
    }

    const credsPath = path.join(sessionDir, 'creds.json');
    fs.writeFileSync(credsPath, data);
    console.log('✅ Credentials saved to session/creds.json');
}

export default SaveCreds;
