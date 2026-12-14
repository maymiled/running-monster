/** Tiny key/value settings stored in D1 (strongly consistent). */
export async function getSetting(db: D1Database, key: string): Promise<string | null> {
	const row = await db.prepare("SELECT value FROM settings WHERE key = ?1").bind(key).first<{ value: string }>();
	return row?.value ?? null;
}

export async function setSetting(db: D1Database, key: string, value: string): Promise<void> {
	await db
		.prepare("INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = datetime('now')")
		.bind(key, value)
		.run();
}

/** Comma-separated WHOOP user ids allowed on this server. Empty = nobody (fail closed). */
export function allowedWhoopUsers(env: Env): string[] {
	return String(env.ALLOWED_WHOOP_USER_IDS ?? "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
}
