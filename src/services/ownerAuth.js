function normalizePhoneJid(value) {
    if (typeof value !== "string") return "";

    const match = value.trim().match(/^(\d+)(?::\d+)?@(s\.whatsapp\.net|c\.us)$/i);
    return match ? match[1] : "";
}

function normalizePhoneNumber(value) {
    const digits = String(value || "").replace(/\D/g, "");
    return /^\d{8,15}$/.test(digits) ? digits : "";
}

function normalizeLid(value) {
    if (typeof value !== "string") return "";

    const match = value.trim().match(/^([^@]+?)(?::\d+)?@lid$/i);
    return match ? `${match[1]}@lid` : "";
}

function getMappingValue(value) {
    if (typeof value === "string") return value;
    if (!value || typeof value !== "object") return "";

    return value.lid || value.phoneNumber || value.pn || value.id || "";
}

async function getPhoneForLid(lidMapping, lid) {
    try {
        const mapped = await lidMapping?.getPNForLID?.(lid);
        return normalizePhoneJid(getMappingValue(mapped));
    } catch {
        return "";
    }
}

async function getLidForPhone(lidMapping, phone) {
    try {
        const mapped = await lidMapping?.getLIDForPN?.(`${phone}@s.whatsapp.net`);
        return normalizeLid(getMappingValue(mapped));
    } catch {
        return "";
    }
}

/**
 * Checks the sender against the explicitly configured owner identity.
 * Baileys v7 may expose either a phone-number JID (PN) or a Linked Identity
 * JID (LID). Never trust pushName, message text, or `fromMe` for authorization.
 */
export async function isOwnerMessage(msg, sock = null) {
    const configuredOwner = normalizePhoneNumber(process.env.OWNER_NUMBER);
    const configuredOwnerLid = normalizeLid(process.env.OWNER_LID);

    if (!configuredOwner && !configuredOwnerLid) return false;

    const key = msg?.key || {};
    const candidates = [
        // Baileys v7 alternate identities and sender metadata.
        key.senderPn,
        key.participantPn,
        key.participantAlt,
        key.remoteJidAlt,
        msg?.senderPn,
        msg?.participantPn,
        msg?.participantAlt,
        msg?.remoteJidAlt,
        // Primary identities: in a group the sender is `participant`,
        // while in a direct chat it is normally `remoteJid`.
        key.participant,
        key.remoteJid,
        msg?.participant,
        msg?.remoteJid
    ].filter(value => typeof value === "string" && value.length > 0);

    const phones = new Set(candidates.map(normalizePhoneJid).filter(Boolean));
    const lids = new Set(candidates.map(normalizeLid).filter(Boolean));

    if (configuredOwner && phones.has(configuredOwner)) return true;
    if (configuredOwnerLid && lids.has(configuredOwnerLid)) return true;

    const lidMapping = sock?.signalRepository?.lidMapping;
    if (!lidMapping) return false;

    // Prefer resolving each incoming LID to its cached phone-number identity.
    if (configuredOwner) {
        for (const lid of lids) {
            if (await getPhoneForLid(lidMapping, lid) === configuredOwner) {
                return true;
            }
        }

        // Baileys also supports the reverse lookup (configured PN -> known LID).
        const ownerLid = await getLidForPhone(lidMapping, configuredOwner);
        if (ownerLid && lids.has(ownerLid)) return true;
    }

    return false;
}
