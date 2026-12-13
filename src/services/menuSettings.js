import fs from "node:fs/promises";
import path from "node:path";

const settingsPath = path.resolve("data/menu-settings.json");
let writeQueue = Promise.resolve();

async function readSettings() {
    try {
        const parsed = JSON.parse(await fs.readFile(settingsPath, "utf8"));
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
        if (error.code === "ENOENT") return {};
        throw error;
    }
}

async function saveSettings(settings) {
    await fs.mkdir(path.dirname(settingsPath), { recursive: true });
    const temporaryPath = settingsPath + ".tmp";
    await fs.writeFile(temporaryPath, JSON.stringify(settings, null, 2) + "\n", "utf8");
    await fs.rename(temporaryPath, settingsPath);
}

export async function getMenuName() {
    const settings = await readSettings();
    return typeof settings.name === "string" && settings.name.trim()
        ? settings.name.trim()
        : "CHIRU-SAN BOT";
}

export async function setMenuName(name) {
    const cleanName = String(name || "").trim();
    if (!cleanName || cleanName.length > 40) {
        throw new Error("O nome precisa ter entre 1 e 40 caracteres.");
    }

    const operation = writeQueue.then(async () => {
        const settings = await readSettings();
        settings.name = cleanName;
        await saveSettings(settings);
    });
    writeQueue = operation.catch(() => {});
    await operation;
}
