import test from "node:test";
import assert from "node:assert/strict";
import { isOwnerMessage } from "../src/services/ownerAuth.js";

const originalOwnerNumber = process.env.OWNER_NUMBER;
const originalOwnerLid = process.env.OWNER_LID;

test.beforeEach(() => {
    delete process.env.OWNER_NUMBER;
    delete process.env.OWNER_LID;
});

test.after(() => {
    if (originalOwnerNumber === undefined) delete process.env.OWNER_NUMBER;
    else process.env.OWNER_NUMBER = originalOwnerNumber;

    if (originalOwnerLid === undefined) delete process.env.OWNER_LID;
    else process.env.OWNER_LID = originalOwnerLid;
});

test("recognizes owner phone JID with device suffix", async () => {
    process.env.OWNER_NUMBER = "+55 (98) 99999-8888";
    assert.equal(await isOwnerMessage({ key: { participant: "5598999998888:12@s.whatsapp.net" } }), true);
});

test("recognizes phone JID in alternate identity when primary JID is a LID", async () => {
    process.env.OWNER_NUMBER = "5598999998888";
    assert.equal(await isOwnerMessage({ key: {
        participant: "123456789012345@lid",
        participantAlt: "5598999998888@s.whatsapp.net",
        remoteJid: "120363000000000000@g.us"
    } }), true);
});

test("recognizes legacy c.us phone JIDs", async () => {
    process.env.OWNER_NUMBER = "5598999998888";
    assert.equal(await isOwnerMessage({ key: { remoteJid: "5598999998888@c.us" } }), true);
});

test("resolves an incoming LID through Baileys cached LID-to-PN mapping", async () => {
    process.env.OWNER_NUMBER = "5598999998888";
    const sock = { signalRepository: { lidMapping: {
        async getPNForLID(lid) {
            assert.equal(lid, "123456789012345@lid");
            return "5598999998888@s.whatsapp.net";
        }
    } } };

    assert.equal(await isOwnerMessage({ key: { remoteJid: "123456789012345@lid" } }, sock), true);
});

test("recognizes configured owner LID directly", async () => {
    process.env.OWNER_LID = "123456789012345@lid";
    assert.equal(await isOwnerMessage({ key: { participant: "123456789012345:4@lid" } }), true);
});

test("resolves configured owner PN to a known LID", async () => {
    process.env.OWNER_NUMBER = "5598999998888";
    const sock = { signalRepository: { lidMapping: {
        async getLIDForPN(pn) {
            assert.equal(pn, "5598999998888@s.whatsapp.net");
            return "123456789012345@lid";
        }
    } } };

    assert.equal(await isOwnerMessage({ key: { participant: "123456789012345@lid" } }, sock), true);
});

test("fails closed when owner configuration is missing", async () => {
    assert.equal(await isOwnerMessage({ key: { participant: "5598999998888@s.whatsapp.net" } }), false);
});

test("does not trust fromMe or an unrelated sender", async () => {
    process.env.OWNER_NUMBER = "5598999998888";
    assert.equal(await isOwnerMessage({ key: {
        fromMe: true,
        participant: "5511999990000@s.whatsapp.net"
    } }), false);
});
