import path from "node:path";
import fs from "node:fs/promises";
import { getMenuName } from "../../services/menuSettings.js";

export default {
    name: "menu",
    description: "Mostra todos os comandos",

    async execute(sock, msg) {
        const commandHandler = msg.commandHandler;
        const jid = msg.key.remoteJid;
        const sender = msg.key.participant || jid;
        const number = sender.split("@")[0];
        const botName = await getMenuName();

        const categories = {
            member: "👤 MEMBROS",
            admin: "🛡️ ADMINISTRAÇÃO",
            owner: "👑 DONA"
        };

        const commandsByCategory = {
            member: [],
            admin: [],
            owner: []
        };

        const seenCommands = new Set();

        for (const command of commandHandler.commands.values()) {
            if (seenCommands.has(command.name)) continue;
            seenCommands.add(command.name);

            const category = command.category || "member";
            if (commandsByCategory[category]) {
                commandsByCategory[category].push({
                    name: command.name,
                    description: command.description || "Sem descrição"
                });
            }
        }

        let menu = `╭━━━〔 🌸 ${botName} 〕━━━╮
│
│ 💗 Olá, @${number}!
│ ✨ Seja bem-vinda ao meu menuzinho!
│
╰━━━━━━━━━━━━━━━━━━━━━━╯

`;

        for (const [category, title] of Object.entries(categories)) {
            const commands = commandsByCategory[category];
            if (!commands.length) continue;

            menu += `╭───〔 ${title} 〕───╮\n`;
            commands.forEach((command, index) => {
                const prefix = index === commands.length - 1 ? "└" : "├";
                menu += `│ ${prefix} .${command.name} • ${command.description}\n`;
            });
            menu += `╰────────────────────╯\n\n`;
        }

        menu += `🌸 Use .menu sempre que quiser ver os comandos!
💗 Feito com carinho pela Chiru-san`;

        const menuImagePath = path.join(process.cwd(), "assets", "bot", "menu.jpg");
        let menuImage;
        try {
            menuImage = await fs.readFile(menuImagePath);
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
        }

        if (menuImage?.length) {
            await sock.sendMessage(jid, {
                image: menuImage,
                caption: menu,
                mentions: [sender]
            });
        } else {
            await sock.sendMessage(jid, {
                text: menu,
                mentions: [sender]
            });
        }
    }
};
