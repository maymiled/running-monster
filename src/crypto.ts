/**
 * Small Web Crypto helpers.
 * - AES-GCM to encrypt WHOOP tokens at rest (key = TOKEN_ENCRYPTION_KEY secret, 32 bytes, base64).
 * - HMAC-SHA256 to verify WHOOP webhook signatures (constant-time, via crypto.subtle.verify).
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

export const toB64 = (buf: ArrayBuffer | Uint8Array) => {
	const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
	let s = "";
	for (const b of bytes) s += String.fromCharCode(b);
	return btoa(s);
};
export const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function aesKey(secretB64: string) {
	const raw = fromB64(secretB64);
	if (raw.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes, base64 (openssl rand -base64 32)");
	return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptJson(secretB64: string, value: unknown): Promise<{ iv: string; data: string }> {
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secretB64), enc.encode(JSON.stringify(value)));
	return { iv: toB64(iv), data: toB64(data) };
}

export async function decryptJson<T>(secretB64: string, box: { iv: string; data: string }): Promise<T> {
	const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(box.iv) }, await aesKey(secretB64), fromB64(box.data));
	return JSON.parse(dec.decode(plain)) as T;
}

/** WHOOP: base64(HMAC-SHA256(timestamp + rawBody, clientSecret)). */
export async function verifyWhoopSignature(clientSecret: string, timestamp: string, rawBody: string, signatureB64: string) {
	let sig: Uint8Array;
	try {
		sig = fromB64(signatureB64);
	} catch {
		return false;
	}
	const key = await crypto.subtle.importKey("raw", enc.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
	return crypto.subtle.verify("HMAC", key, sig, enc.encode(timestamp + rawBody));
}

export async function signWhoop(clientSecret: string, timestamp: string, rawBody: string) {
	const key = await crypto.subtle.importKey("raw", enc.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	return toB64(await crypto.subtle.sign("HMAC", key, enc.encode(timestamp + rawBody)));
}
