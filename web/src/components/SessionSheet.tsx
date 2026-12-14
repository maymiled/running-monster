import { Lock, Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FEELING_TAGS, type Session, type SessionStatus } from "../../../src/shared/types";
import { useTemplates } from "../api";
import { longDate, slotLabel, TYPE_LABEL, typeColor } from "../lib";
import { useDictation } from "../speech";

const STATUS: { value: SessionStatus; label: string }[] = [
	{ value: "done", label: "Faite" },
	{ value: "partial", label: "En partie" },
	{ value: "skipped", label: "Sautée" },
	{ value: "todo", label: "À faire" },
];

const FEELINGS = ["Très dur", "Dur", "Correct", "Bien", "Top"];

type Patch = { status?: SessionStatus; feeling?: number | null; note?: string | null; tags?: string[] };

/** What the session actually is: exercises for strength, steps for runs, or "with your coach". */
function Programme({ session }: { session: Session }) {
	const { data: templates } = useTemplates();
	const color = typeColor(session.type);
	const template = session.templateId ? templates?.find((t) => t.id === session.templateId) : undefined;

	if (template) {
		return (
			<section aria-label="Exercices" className="mt-5">
				<p className="text-[14px] font-semibold text-muted">{template.focus}</p>
				<ol className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line">
					{template.exercises.map((e) => (
						<li key={e.position} className="flex items-center gap-3 px-4 py-3">
							<span className="bib w-6 text-[20px]" style={{ color }}>
								{e.position}
							</span>
							<span className="flex-1 text-[16px] font-semibold">{e.name}</span>
							<span className="bib text-[22px]">
								{e.sets}
								<span className="text-muted">×</span>
								{e.reps}
							</span>
						</li>
					))}
				</ol>
				<p className="mt-2 text-[13px] text-muted">Repos : 1 à 2 min entre les séries (2 min sur les gros mouvements).</p>
			</section>
		);
	}

	if (session.blocks?.length) {
		return (
			<section aria-label="Déroulé" className="mt-5">
				<ol className="relative ml-2 border-l-2" style={{ borderColor: `color-mix(in oklab, ${color} 45%, transparent)` }}>
					{session.blocks.map((b, i) => (
						<li key={i} className="relative pb-4 pl-5 last:pb-0">
							<span aria-hidden className="absolute top-1.5 -left-[7px] h-3 w-3 rounded-full" style={{ background: color }} />
							<p className="text-[14px] font-semibold" style={{ color }}>
								{b.label}
							</p>
							<p className="mt-0.5 text-[16px] leading-snug">{b.detail}</p>
						</li>
					))}
				</ol>
			</section>
		);
	}

	if (session.details) return <p className="mt-5 text-[16px] leading-relaxed">{session.details}</p>;
	return null;
}

export function SessionSheet({
	session,
	onClose,
	onPatch,
	focusFeeling = false,
}: {
	session: Session;
	onClose: () => void;
	onPatch: (patch: Patch) => void;
	/** Open scrolled to "Ton ressenti" (right after marking a session done). */
	focusFeeling?: boolean;
}) {
	const [note, setNote] = useState(session.note ?? "");
	const ref = useRef<HTMLDialogElement>(null);
	const feelingRef = useRef<HTMLElement>(null);
	const color = typeColor(session.type);
	const dictation = useDictation((text) => setNote((n) => (n ? `${n.trimEnd()} ${text}` : text)));

	useEffect(() => {
		ref.current?.showModal();
		if (focusFeeling) setTimeout(() => feelingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
	}, [focusFeeling]);

	const saveNote = () => {
		const v = note.trim() || null;
		if (v !== (session.note ?? null)) onPatch({ note: v });
	};
	const toggleTag = (id: string) =>
		onPatch({ tags: session.tags.includes(id) ? session.tags.filter((t) => t !== id) : [...session.tags, id] });

	const chip = (on: boolean) => ({
		borderColor: on ? color : "var(--line)",
		background: on ? `color-mix(in oklab, ${color} 22%, transparent)` : "transparent",
	});

	return (
		<dialog
			ref={ref}
			onClose={() => {
				dictation.stop();
				saveNote();
				onClose();
			}}
			onClick={(e) => e.target === ref.current && ref.current?.close()}
			className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border-t border-line bg-surface p-0 text-text backdrop:bg-black/60 sm:mx-auto sm:max-w-lg"
			style={{ animation: "sheet-in 260ms cubic-bezier(.2,.9,.3,1)" }}
			aria-labelledby="sheet-title"
		>
			<style>{`@keyframes sheet-in{from{transform:translateY(100%)}to{transform:none}}@keyframes ping{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.8);opacity:0}}`}</style>
			<div className="px-5 pt-3 pb-[max(28px,env(safe-area-inset-bottom))]">
				<div aria-hidden className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
				<div className="flex items-start gap-3">
					<div className="min-w-0 flex-1">
						<div className="text-[13px] font-semibold" style={{ color }}>
							{TYPE_LABEL[session.type]}
							{session.priority === "bonus" ? " · bonus" : ""}
						</div>
						<h2 id="sheet-title" className="display mt-2 text-[38px]">
							{session.title}
						</h2>
						<p className="mt-2 flex flex-wrap items-center gap-1.5 text-[15px] text-muted">
							<span className="first-letter:uppercase">{longDate(session.date)}</span>
							<span aria-hidden>·</span>
							<span>{slotLabel(session.slot)}</span>
							{session.locked && (
								<span className="inline-flex items-center gap-1">
									<span aria-hidden>·</span>
									<Lock size={13} /> créneau fixe
								</span>
							)}
						</p>
					</div>
					<button type="button" onClick={() => ref.current?.close()} aria-label="Fermer" className="press grid h-11 w-11 place-items-center rounded-full bg-surface-2">
						<X size={20} />
					</button>
				</div>

				<Programme session={session} />

				<fieldset className="mt-6">
					<legend className="mb-2 text-[14px] font-semibold text-muted">Statut</legend>
					<div className="grid grid-cols-4 gap-2">
						{STATUS.map((s) => {
							const on = session.status === s.value;
							return (
								<button
									key={s.value}
									type="button"
									aria-pressed={on}
									onClick={() => onPatch({ status: s.value })}
									className="press min-h-12 rounded-full border text-[15px] font-semibold"
									style={chip(on)}
								>
									{s.label}
								</button>
							);
						})}
					</div>
				</fieldset>

				<section ref={feelingRef} aria-labelledby="feel-title" className="mt-7 scroll-mt-4 rounded-3xl bg-bg/50 p-4">
					<h3 id="feel-title" className="display text-[26px]">
						Ton ressenti
					</h3>

					<div className="mt-3 grid grid-cols-5 gap-2" role="group" aria-label="Note de la séance">
						{FEELINGS.map((label, i) => {
							const v = i + 1;
							const on = session.feeling === v;
							return (
								<button
									key={v}
									type="button"
									aria-pressed={on}
									aria-label={`${v} sur 5 : ${label}`}
									onClick={() => onPatch({ feeling: on ? null : v })}
									className="press flex min-h-14 flex-col items-center justify-center rounded-2xl border"
									style={chip(on)}
								>
									<span className="bib text-[22px]">{v}</span>
									<span className="text-[11px] text-muted">{label}</span>
								</button>
							);
						})}
					</div>

					<div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Comment tu te sens">
						{FEELING_TAGS.map((t) => {
							const on = session.tags.includes(t.id);
							return (
								<button
									key={t.id}
									type="button"
									aria-pressed={on}
									onClick={() => toggleTag(t.id)}
									className="press min-h-10 rounded-full border px-3.5 text-[14px] font-semibold"
									style={chip(on)}
								>
									{t.label}
								</button>
							);
						})}
					</div>

					<label className="mt-4 block">
						<span className="sr-only">Note</span>
						<div className="relative">
							<textarea
								value={dictation.listening && dictation.interim ? `${note}${note ? " " : ""}${dictation.interim}` : note}
								onChange={(e) => setNote(e.target.value)}
								onBlur={saveNote}
								rows={4}
								placeholder="Comment c'était ? Charges, sensations, ce qui a coincé…"
								className="w-full resize-none rounded-2xl border border-line bg-surface p-3 pr-16 text-[16px] leading-relaxed placeholder:text-muted"
							/>
							{dictation.supported && (
								<button
									type="button"
									onClick={dictation.listening ? () => { dictation.stop(); setTimeout(saveNote, 300); } : dictation.start}
									aria-label={dictation.listening ? "Arrêter la dictée" : "Dicter ma note"}
									aria-pressed={dictation.listening}
									className="press absolute right-2 bottom-3 grid h-12 w-12 place-items-center rounded-full"
									style={{ background: dictation.listening ? color : "var(--surface-2)", color: dictation.listening ? "var(--bg)" : "var(--text)" }}
								>
									{dictation.listening && (
										<span aria-hidden className="absolute inset-0 rounded-full" style={{ background: color, animation: "ping 1.2s ease-out infinite" }} />
									)}
									<span className="relative">{dictation.listening ? <Square size={16} fill="currentColor" /> : <Mic size={20} />}</span>
								</button>
							)}
						</div>
					</label>
					<p className="mt-2 text-[13px] text-muted" aria-live="polite">
						{dictation.error ??
							(dictation.listening
								? "Je t'écoute… touche le carré pour arrêter."
								: dictation.supported
									? "Touche le micro et parle, ou écris."
									: "Astuce : le micro de ton clavier marche aussi pour dicter.")}
					</p>
				</section>
			</div>
		</dialog>
	);
}
