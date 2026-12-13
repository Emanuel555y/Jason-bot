import { setMenuName } from "../../services/menuSettings.js";

export default {
    name: "nomebot",
    description: "Altera o nome exibido no menu",
    category: "owner",
    ownerOnly: true,

    async execute(sock, msg, args) {
        const jid = msg.key?.remoteJid;
        const reply = text => sock.sendMessage(jid, { text }, { quoted: msg });
        const name = args.join(" ").trim();

        if (!name) {
            await reply("📌 Informe o novo nome do menu.\nExemplo: .nomebot Chiru-san Bot");
            return;
        }

        try {
            await setMenuName(name);
            await reply(`✅ Nome do menu atualizado para: *${name}*`);
        } catch (error) {
            await reply(`❌ ${error.message || "Não consegui atualizar o nome do menu."}`);
        }
    }
};
