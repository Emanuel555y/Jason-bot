function normalizePhoneJid(value) {
    if (typeof value !== "string") return "";

    const jid = value.trim();
    // Baileys pode incluir o identificador do dispositivo: numero:dispositivo@s.whatsapp.net.
    const match = jid.match(/^(\d+)(?::\d+)?@(s\.whatsapp\.net|c\.us)$/i);
    if (!match) return "";

    return match[1];
}

export async function isOwnerMessage(msg) {
    // OWNER_NUMBER deve estar em formato internacional, somente dígitos.
    const configuredOwner = String(process.env.OWNER_NUMBER || "").replace(/\D/g, "");
    if (!configuredOwner || configuredOwner.length < 8 || configuredOwner.length > 15) {
        return false;
    }

    const key = msg?.key || {};
    // Em conversas/grupos com LID, o Baileys pode fornecer o JID telefônico alternativo.
    // Nunca autorizamos um LID isolado: ele não contém um número de telefone verificável.
    const candidates = [
        key.participantAlt,
        key.remoteJidAlt,
        msg?.participantAlt,
        msg?.remoteJidAlt,
        key.participant,
        key.remoteJid
    ];

    return candidates.some(candidate => {
        const phone = normalizePhoneJid(candidate);
        return phone !== "" && phone === configuredOwner;
    });
}
