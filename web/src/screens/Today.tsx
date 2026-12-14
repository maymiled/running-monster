import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import type { Session } from "../../../src/shared/types";
import { useHealth, useUpdateSession, useWeek } from "../api";
import { RecoveryCard } from "../components/Health";
import { FlowArt } from "../components/FlowArt";
import { PourButton } from "../components/SessionRow";
import { SessionSheet } from "../components/SessionSheet";
import { localISO, longDate, mondayOf, slotLabel, TYPE_LABEL, typeColor, weekdayShort } from "../lib";

export function TodayScreen() {
	const today = localISO();
	const weekStart = mondayOf(today);
	const { data, isPending, error } = useWeek(weekStart);
	const update = useUpdateSession(weekStart);
	const health = useHealth(60);
	const [openId, setOpenId] = useState<string | null>(null);
	const [askFeeling, setAskFeeling] = useState(false);

	const todays = data?.sessions.filter((x) => x.date === today) ?? [];
	const next = data?.sessions.find((x) => x.date > today && x.status === "todo");
	const open = data?.sessions.find((x) => x.id === openId) ?? null;
	const toggle = (x: Session) => {
		const done = x.status !== "done";
		update.mutate({ id: x.id, patch: { status: done ? "done" : "todo" } });
		// Right after a session: ask how it went (after the paint has poured).
		if (done && x.feeling === null && !x.note)
			setTimeout(() => {
				setAskFeeling(true);
				setOpenId(x.id);
			}, 1100);
	};
	const [weekday, ...rest] = longDate(today).split(" ");

	return (
		<main className="pb-32">
			<header className="relative">
				{data ? (
					<FlowArt
						sessions={data.sessions}
						height={360}
						top={0.12}
						fadeFrom={0.3}
						label={`Ta semaine en peinture : ${data.summary.done} séances faites sur ${data.summary.planned}`}
					/>
				) : (
					<div style={{ height: 360 }} />
				)}
				<div
					className="absolute inset-x-0 bottom-0 mx-auto max-w-lg px-5 pb-2"
					style={{ paddingTop: "max(16px, env(safe-area-inset-top))" }}
				>
					<h1 className="display rise text-[76px] capitalize" style={{ ["--i" as string]: 0 }}>
						{weekday}
					</h1>
					<div className="rise mt-3 flex items-center justify-between gap-3" style={{ ["--i" as string]: 1 }}>
						<p className="text-[18px] text-muted">{rest.join(" ")}</p>
						{data && (
							<a href="#semaine" className="press rounded-full border border-line bg-bg/60 px-3.5 py-1.5 text-[14px] font-semibold backdrop-blur">
								<span className="bib text-[17px]">{data.summary.done}</span>
								<span className="text-muted">/{data.summary.planned}</span> cette semaine
							</a>
						)}
					</div>
				</div>
			</header>

			<div className="mx-auto mt-6 flex max-w-lg flex-col gap-3 px-4">
				{error && <p className="rounded-2xl border border-line p-4">Impossible de charger ta journée : {error.message}</p>}
				{isPending && <div className="h-48 animate-pulse rounded-3xl bg-surface" />}

				{data && todays.length === 0 && (
					<section className="rise rounded-3xl bg-surface p-6" style={{ ["--i" as string]: 2 }}>
						<p className="display text-[40px]">Repos.</p>
						<p className="mt-2 text-muted">Rien de prévu aujourd'hui. Ton corps construit pendant que tu récupères.</p>
					</section>
				)}

				{todays.map((x, i) => {
					const color = typeColor(x.type);
					return (
						<article key={x.id} className="rise rounded-3xl bg-surface p-5" style={{ ["--i" as string]: 2 + i }}>
							<button type="button" onClick={() => { setAskFeeling(false); setOpenId(x.id); }} className="press block w-full text-left">
								<div className="flex items-center justify-between">
									<span className="flex items-center gap-2 text-[14px] font-semibold" style={{ color }}>
										<span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
										{TYPE_LABEL[x.type]} · {slotLabel(x.slot)}
									</span>
									<ArrowUpRight size={20} className="text-muted" aria-label="Détails" />
								</div>
								<h2 className="display mt-3 text-[40px]">{x.title}</h2>
								{x.details && <p className="mt-3 line-clamp-3 text-[15.5px] leading-relaxed text-muted">{x.details}</p>}
							</button>
							<div className="mt-5">
								<PourButton session={x} onToggle={() => toggle(x)} />
							</div>
						</article>
					);
				})}

				{data && (
					<div className="rise flex flex-col gap-3" style={{ ["--i" as string]: 3 + todays.length }}>
						<RecoveryCard health={health.data} todays={todays} />
						<a href="#semaine" className="press rounded-3xl bg-surface p-4">
							<p className="text-[13.5px] text-muted">Ensuite</p>
							{next ? (
								<>
									<p className="mt-2 text-[17px] leading-tight font-bold">{next.title}</p>
									<p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-muted">
										<span aria-hidden className="h-2 w-2 rounded-full" style={{ background: typeColor(next.type) }} />
										<span className="capitalize">{weekdayShort(next.date)}</span> · {slotLabel(next.slot)}
									</p>
								</>
							) : (
								<p className="mt-2 font-semibold">Semaine bouclée.</p>
							)}
						</a>
					</div>
				)}
			</div>

			{open && (
				<SessionSheet
					key={open.id}
					session={open}
					focusFeeling={askFeeling}
					onClose={() => setOpenId(null)}
					onPatch={(p) => update.mutate({ id: open.id, patch: p })}
				/>
			)}
		</main>
	);
}
