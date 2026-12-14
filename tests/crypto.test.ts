import { describe, expect, it } from "vitest";
import { decryptJson, encryptJson, signWhoop, toB64, verifyWhoopSignature } from "../src/crypto";

const key = toB64(crypto.getRandomValues(new Uint8Array(32)));

describe("token encryption (AES-GCM)", () => {
	it("round-trips and never stores the plaintext", async () => {
		const tokens = { access_token: "secret-access", refresh_token: "secret-refresh", expires_at: 123 };
		const box = await encryptJson(key, tokens);
		expect(box.data).not.toContain("secret");
		expect(await decryptJson(key, box)).toEqual(tokens);
	});
	it("uses a fresh IV each time", async () => {
		const a = await encryptJson(key, { x: 1 });
		const b = await encryptJson(key, { x: 1 });
		expect(a.iv).not.toBe(b.iv);
		expect(a.data).not.toBe(b.data);
	});
	it("refuses a tampered ciphertext or a wrong key", async () => {
		const box = await encryptJson(key, { x: 1 });
		const other = toB64(crypto.getRandomValues(new Uint8Array(32)));
		await expect(decryptJson(other, box)).rejects.toThrow();
		const bytes = Uint8Array.from(atob(box.data), (c) => c.charCodeAt(0));
		bytes[0] ^= 1;
		await expect(decryptJson(key, { iv: box.iv, data: toB64(bytes) })).rejects.toThrow();
	});
	it("rejects a key that is not 32 bytes", async () => {
		await expect(encryptJson(toB64(new Uint8Array(16)), {})).rejects.toThrow(/32 bytes/);
	});
});

describe("WHOOP webhook signature", () => {
	const secret = "client-secret";
	const body = JSON.stringify({ user_id: 1, type: "recovery.updated", trace_id: "t1" });
	it("accepts a valid signature", async () => {
		const sig = await signWhoop(secret, "1765700000000", body);
		expect(await verifyWhoopSignature(secret, "1765700000000", body, sig)).toBe(true);
	});
	it("rejects a changed body, timestamp, secret or garbage", async () => {
		const sig = await signWhoop(secret, "1765700000000", body);
		expect(await verifyWhoopSignature(secret, "1765700000000", body + " ", sig)).toBe(false);
		expect(await verifyWhoopSignature(secret, "1765700000001", body, sig)).toBe(false);
		expect(await verifyWhoopSignature("other", "1765700000000", body, sig)).toBe(false);
		expect(await verifyWhoopSignature(secret, "1765700000000", body, "%%%")).toBe(false);
	});
});
