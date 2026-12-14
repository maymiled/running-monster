import { FEELING_TAGS } from "../../../src/shared/types";
import { useJournal } from "../api";
import { longDate, TYPE_LABEL, typeColor } from "../lib";

const FEELING_WORD = ["", "Très dur", "Dur", "Correct", "Bien", "Top"];
const tagLabel = (id: string) => FEELING_TAGS.find((t) => t.id === id)?.label ?? id;

/** Your post-session notes, most recent first. */
export function Journal() {
	const { data, isPending } = useJournal(30);
	return (
		<section aria-labelledby="journal-title" className="rise mt-3 rounded-3xl bg-surface p-5" style={{ ["--i" as string]: 5 }}>
			<h2 id="journal-title" className="text-[18px] font-bold">
				Journal
			</h2>
			<p className="mt-1 text-[14.5px] text-muted">Tes ressentis après chaque séance. Coche une séance puis dis ou écris comment c'était.</p>
			{isPending && <div className="mt-4 h-20 animate-pulse rounded-2xl bg-surface-2" />}
			{data && data.length === 0 && <p className="mt-4 text-[15px] text-muted">Rien pour l'instant.</p>}
			<ol className="mt-4 flex flex-col gap-3">
				{data?.map((e) => (
					<li key={e.id} className="rounded-2xl border border-line p-4">
						<div className="flex items-center gap-2 text-[13px]">
							<span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: typeColor(e.type) }} />
							<span className="font-semibold" style={{ color: typeColor(e.type) }}>
								{TYPE_LABEL[e.type]}
							</span>
							<span className="text-muted first-letter:uppercase">{longDate(e.date)}</span>
						</div>
						<p className="mt-1 text-[16px] font-semibold">
							{e.title}
							{e.feeling ? (
								<span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-[13px] font-semibold">
									<span className="bib">{e.feeling}</span>/5 · {FEELING_WORD[e.feeling]}
								</span>
							) : null}
						</p>
						{e.tags.length > 0 && <p className="mt-1.5 text-[13.5px] text-muted">{e.tags.map(tagLabel).join(" · ")}</p>}
						{e.note && <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line">{e.note}</p>}
					</li>
				))}
			</ol>
		</section>
	);
}
