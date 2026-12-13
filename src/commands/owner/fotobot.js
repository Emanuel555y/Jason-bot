import fs from "node:fs/promises";
import path from "node:path";
import { downloadMedia } from "../../utils/download.js";

function unwrapMessage(message) {
    let current = message;
    while (current) {
        const wrapped =
            current.ephemeralMessage?.message ||
            current.viewOnceMessage?.message ||
            current.viewOnceMessageV2?.message ||
            current.viewOnceMessageV2Extension?.message;
        if (!wrapped) break;
        current = wrapped;
    }
    return current;
}

function getImageMessage(message) {
    return unwrapMessage(message)?.imageMessage || null;
}

export default {
    name: "fotobot",
    aliases: ["setfoto"],
    description: "Altera a imagem exibida no menu",
    category: "owner",
    ownerOnly: true,

    async execute(sock, msg) {
        const jid = msg.key?.remoteJid;
        const reply = text => sock.sendMessage(jid, { text }, { quoted: msg });
        const currentMessage = unwrapMessage(msg.message);
        const quotedMessage = unwrapMessage(
            currentMessage?.extendedTextMessage?.contextInfo?.quotedMessage ||
            currentMessage?.imageMessage?.contextInfo?.quotedMessage ||
            currentMessage?.videoMessage?.contextInfo?.quotedMessage
        );
        const imageMessage =
            getImageMessage(currentMessage) ||
            getImageMessage(quotedMessage);

        if (!imageMessage) {
            await reply("📌 Envie uma imagem com a legenda .fotobot ou responda a uma imagem com .fotobot.");
            return;
        }

        try {
            const image = await downloadMedia(imageMessage, "image");
            if (!image?.length) throw new Error("A imagem recebida está vazia.");
            if (image.length > 5 * 1024 * 1024) {
                throw new Error("A imagem precisa ter no máximo 5 MB.");
            }

            const imagePath = path.join(process.cwd(), "assets", "bot", "menu.jpg");
            await fs.mkdir(path.dirname(imagePath), { recursive: true });
            const temporaryPath = imagePath + ".tmp";
            await fs.writeFile(temporaryPath, image);
            await fs.rename(temporaryPath, imagePath);

            await reply("✅ Imagem do menu atualizada!");
        } catch (error) {
            console.error("Falha no comando .fotobot:", error?.message || error);
            await reply(`❌ ${error.message || "Não consegui atualizar a imagem do menu."}`);
        }
    }
};
