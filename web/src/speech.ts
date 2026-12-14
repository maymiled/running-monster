import { useEffect, useRef, useState } from "react";

/**
 * Dictation with the browser's speech recognition (Safari / Chrome).
 * Where it isn't available, `supported` is false and the keyboard's own
 * microphone key still works in the text field.
 */
type SR = {
	lang: string;
	continuous: boolean;
	interimResults: boolean;
	start: () => void;
	stop: () => void;
	onresult: ((e: any) => void) | null;
	onend: (() => void) | null;
	onerror: ((e: any) => void) | null;
};

const getSR = (): (new () => SR) | null =>
	typeof window === "undefined" ? null : ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null);

export function useDictation(onText: (text: string) => void) {
	const [listening, setListening] = useState(false);
	const [interim, setInterim] = useState("");
	const [error, setError] = useState<string | null>(null);
	const rec = useRef<SR | null>(null);
	const cb = useRef(onText);
	cb.current = onText;
	const supported = getSR() !== null;

	useEffect(() => () => rec.current?.stop(), []);

	const start = () => {
		const Ctor = getSR();
		if (!Ctor) return;
		setError(null);
		const r = new Ctor();
		r.lang = "fr-FR";
		r.continuous = true;
		r.interimResults = true;
		r.onresult = (e: any) => {
			let live = "";
			for (let i = e.resultIndex; i < e.results.length; i++) {
				const res = e.results[i];
				if (res.isFinal) cb.current(res[0].transcript.trim());
				else live += res[0].transcript;
			}
			setInterim(live);
		};
		r.onerror = (e: any) =>
			setError(e?.error === "not-allowed" ? "Micro refusé : autorise-le dans les réglages du navigateur." : "La dictée s'est arrêtée.");
		r.onend = () => {
			setListening(false);
			setInterim("");
		};
		rec.current = r;
		try {
			r.start();
			setListening(true);
		} catch {
			setError("Impossible de démarrer la dictée.");
		}
	};
	const stop = () => rec.current?.stop();

	return { supported, listening, interim, error, start, stop };
}
