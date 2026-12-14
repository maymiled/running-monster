import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Session, SessionType } from "../../../src/shared/types";
import { useUpdateSession, useWeek } from "../api";
import { FlowArt } from "../components/FlowArt";
import { SessionRow } from "../components/SessionRow";
import { SessionSheet } from "../components/SessionSheet";
import { addDays, dayNumber, localISO, mondayOf, TYPE_LABEL, typeColor, weekdayShort, weekTitle } from "../lib";

const TYPE_ORDER: SessionType[] = ["course", "muscu", "hyrox", "balance", "pilates", "abcore"];

export function WeekScreen() {
	const today = localISO();
	const [weekStart, setWeekStart] = useState(mondayOf(today));
	const [openId, setOpenId] = useState<string | null>(null);
	const { data, isPending, error, refetch } = useWeek(weekStart);
	const update = useUpdateSession(weekStart);

	const toggle = (x: Session) => update.mutate({ id: x.id, patch: { status: x.status === "done" ? "todo" : "done" } });
	const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
	const open = data?.sessions.find((x) => x.id === openId) ?? null;
	const isCurrent = weekStart === mondayOf(today);

	return (
		<main className="pb-32">
			<header className="relative">
				{data ? (
					<FlowArt
						sessions={data.sessions}
						height={280}
						top={0.42}
						label={`Semaine du ${weekTitle(weekStart)} : ${data.summary.done} séances faites sur ${data.summary.planned}`}
					/>
				) : (
					<div style={{ height: 280 }} />
				)}
				<div className="absolute inset-x-0 top-0 mx-auto max-w-lg px-3" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
					<div className="flex items-center justify-between">
						<button
							type="button"
							onClick={() => setWeekStart(addDays(weekStart, -7))}
							aria-label="Semaine précédente"
							className="press grid h-12 w-12 place-items-center rounded-full bg-bg/40 backdrop-blur"
						>
							<ChevronLeft size={22} />
						</button>
						{!isCurrent ? (
							<button type="button" onClick={() => setWeekStart(mondayOf(today))} className="press rounded-full bg-bg/40 px-3 py-2 text-[13px] font-semibold backdrop-blur">
								Revenir à cette semaine
							</button>
						) : (
							<span className="text-[13px] font-semibold text-muted">Cette semaine</span>
						)}
						<button
							type="button"
							onClick={() => setWeekStart(addDays(weekStart, 7))}
							aria-label="Semaine suivante"
							className="press grid h-12 w-12 place-items-center rounded-full bg-bg/40 backdrop-blur"
						>
							<ChevronRight size={22} />
						</button>
					</div>
					<h1 className="display rise mt-3 px-2 text-[54px]">{weekTitle(weekStart)}</h1>
				</div>
				{data && (
					<div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-lg items-end justify-between px-5">
						<p className="rise" style={{ ["--i" as string]: 1 }}>
							<span className="bib text-[64px]">{data.summary.done}</span>
							<span className="bib text-[34px] text-muted">/{data.summary.planned}</span>
							<span className="ml-2 text-[15px] text-muted">séances</span>
						</p>
						{data.summary.bonusDone > 0 && <p className="pb-3 text-[14px] text-muted">+{data.summary.bonusDone} bonus</p>}
					</div>
				)}
			</header>

			<div className="mx-auto max-w-lg px-4">
				{error && (
					<div className="mt-4 rounded-2xl border border-line p-4">
						<p>Impossible de charger la semaine : {error.message}</p>
						<button type="button" onClick={() => refetch()} className="press mt-3 min-h-11 rounded-full bg-surface-2 px-4 font-semibold">
							Réessayer
						</button>
					</div>
				)}
				{isPending && <div className="mt-4 h-40 animate-pulse rounded-3xl bg-surface" />}

				{data && (
					<>
						<ul aria-label="Par sport" className="rise mt-3 flex flex-wrap gap-2" style={{ ["--i" as string]: 2 }}>
							{TYPE_ORDER.filter((t) => data.summary.byType[t]).map((t) => {
								const v = data.summary.byType[t];
								const full = v.done === v.planned;
								return (
									<li
										key={t}
										className="flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-2 text-[14px] font-semibold"
										style={{
											borderColor: `color-mix(in oklab, ${typeColor(t)} 45%, transparent)`,
											background: full ? `color-mix(in oklab, ${typeColor(t)} 22%, transparent)` : "transparent",
										}}
									>
										<span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: typeColor(t) }} />
										{TYPE_LABEL[t]}
										<span className="num">
											{v.done}
											<span className="text-muted">/{v.planned}</span>
										</span>
									</li>
								);
							})}
						</ul>

						{data.sessions.length === 0 && (
							<p className="mt-6 rounded-2xl border border-line p-4 text-muted">Rien de prévu cette semaine. Demande à Claude de te préparer un plan.</p>
						)}

						<ol className="mt-6 flex flex-col gap-5">
							{days.map((d, i) => {
								const list = data.sessions.filter((x) => x.date === d);
								const isToday = d === today;
								return (
									<li key={d} className="rise" style={{ ["--i" as string]: 3 + i }}>
										<div className="mb-2 flex items-baseline gap-2 px-1">
											<span className={`display text-[30px] ${isToday ? "" : "text-muted"}`}>{dayNumber(d)}</span>
											<span className={`text-[15px] font-semibold capitalize ${isToday ? "" : "text-muted"}`}>{weekdayShort(d)}</span>
											{isToday && (
												<span className="ml-1 rounded-full bg-text px-2.5 py-0.5 text-[12px] font-bold text-bg">aujourd'hui</span>
											)}
										</div>
										<div className="flex flex-col gap-2">
											{list.length === 0 ? (
												<p className="rounded-2xl border border-dashed border-line px-4 py-3 text-[15px] text-muted">Repos</p>
											) : (
												list.map((x) => <SessionRow key={x.id} session={x} onOpen={() => setOpenId(x.id)} onToggle={() => toggle(x)} />)
											)}
										</div>
									</li>
								);
							})}
						</ol>

						{update.error && (
							<p role="alert" className="mt-4 rounded-2xl border border-line p-3 text-[15px]">
								Pas enregistré : {update.error.message}
							</p>
						)}
					</>
				)}
			</div>

			{open && (
				<SessionSheet key={open.id} session={open} onClose={() => setOpenId(null)} onPatch={(patch) => update.mutate({ id: open.id, patch })} />
			)}
		</main>
	);
}
