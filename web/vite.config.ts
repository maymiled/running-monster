import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => ({
	root: __dirname,
	// The demo is served from a sub-path (an artifact), so use relative asset URLs.
	base: mode === "demo" ? "./" : "/",
	plugins: [react(), tailwindcss()],
	build: { outDir: mode === "demo" ? "dist-demo" : "dist", emptyOutDir: true },
	server: { port: 5173, proxy: { "/api": "http://localhost:8788" } },
}));
