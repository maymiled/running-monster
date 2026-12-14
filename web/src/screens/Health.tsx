import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useHealth } from "../api";
import { Journal } from "../components/Journal";
import { fmt, RecoveryGauge, TrendChart } from "../components/Health";
import { parseISO } from "../lib";

const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

export function HealthScreen() {
	const { data, isPending, error, refetch } = useHealth(90);
	const [syncing, setSyncing] = useState(false);
	const [syncMsg, setSyncMsg] = useState<string | null>(null);

	const sync = async () => {
		setSyncing(true);
		setSyncMsg(null);
		try {
			const res = await fetch("/api/sync", { method: "POST" });
			const body = (await res.json()) as { message: string };
			setSyncMsg(body.message);
			refetch();
		} catch {
			setSyncMsg("Synchro impossible, réessaie plus tard.");
		} finally {
			setSyncing(false);
		}
	};

	const b = data?.baseline;
	const trend = data?.trend.rhrPer90d ?? null;
	const series = data?.series ?? [];
	const weekly = (data?.weekly ?? []).slice(-8);
	const maxEasy = Math.max(150, ...weekly.map((w) => w.easyMin));
	const sleeps = series.slice(-14);

	return (
		<main className="mx-auto max-w-lg px-4 pb-32" style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}>
			<div className="flex items-start justify-between">
				<h1 className="display rise text-[64px]">Santé</h1>
				<button
					type="button"
					onClick={sync}
					disabled={syncing}
					aria-label="Synchroniser WHOOP maintenant"
					className="press mt-2 grid h-12 w-12 place-items-center rounded-full bg-surface"
				>
					<RefreshCw size={20} className={syncing ? "animate-spin" : ""} />
				</button>
			</div>
			{syncMsg && <p className="mt-2 text-[14px] text-muted">{syncMsg}</p>}
			{data?.sync.needsReconnect && (
				<p role="alert" className="mt-3 rounded-2xl border p-4 text-[15px]" style={{ borderColor: "var(--rec-low)" }}>
					La connexion WHOOP a expiré. Reconnecte le connecteur WHOOP dans Claude pour relancer la synchro.
				</p>
			)}
			{error && <p className="mt-6 rounded-2xl border border-line p-4">Impossible de charger tes données : {error.message}</p>}
			{isPending && <div className="mt-6 h-64 animate-pulse rounded-3xl bg-surface" />}

			{data && series.length === 0 && (
				<p className="mt-6 rounded-3xl border border-dashed border-line p-5 text-muted">
					Aucune donnée WHOOP pour l'instant. Une fois WHOOP connecté, la synchro tourne toute seule toutes les 3 heures.
				</p>
			)}

			{data && series.length > 0 && b && (
				<>
					{/* The goal: resting heart rate going down */}
					<section aria-label="Objectif FC au repos" className="rise mt-4 rounded-3xl bg-surface p-5" style={{ ["--i" as string]: 1 }}>
						<p className="text-[14px] font-semibold" style={{ color: "var(--heart)" }}>
							Objectif : faire baisser ma FC au repos
						</p>
						<div className="mt-2 flex items-end gap-3">
							<span className="bib text-[84px]" style={{ color: "var(--heart)" }}>
								{fmt(b.rhr7)}
							</span>
							<span className="pb-3 text-[15px] text-muted">
								bpm
								<br />
								moyenne 7 j
							</span>
						</div>
						<p className="mt-1 text-[16px] leading-snug">
							{trend === null ? (
								"Il faut quelques semaines de données pour voir une tendance."
							) : trend <= -0.5 ? (
								<>
									Tendance de fond : <b style={{ color: "var(--rec-high)" }}>−{fmt(Math.abs(trend), 1)} bpm</b> sur 3 mois. Ton cœur devient plus efficace.
								</>
							) : trend >= 0.5 ? (
								<>
									Tendance de fond : <b style={{ color: "var(--rec-low)" }}>+{fmt(trend, 1)} bpm</b> sur 3 mois. Souvent la fatigue, le stress ou le sommeil.
								</>
							) : (
								"Tendance de fond : stable sur 3 mois."
							)}
						</p>
						<div className="mt-4">
							<TrendChart
								values={series.map((x) => x.rhr)}
								color="var(--heart)"
								unit="bpm"
								label={`FC au repos sur 90 jours, moyenne 7 jours ${fmt(b.rhr7)} bpm`}
							/>
							<div className="flex justify-between pl-[30px] text-[11.5px] text-muted">
								<span>{shortDay.format(parseISO(series[0].date))}</span>
								<span>aujourd'hui</span>
							</div>
						</div>

						<p className="mt-4 border-t border-line pt-4 text-[14px] leading-relaxed text-muted">
							C'est un travail de fond : la FC au repos baisse de quelques battements sur des mois, avec un entraînement régulier, du bon sommeil et moins de stress. Une journée haute ne veut rien dire, on regarde la courbe épaisse.
						</p>
					</section>

					{/* What moves it: easy aerobic volume */}
					<section aria-label="Endurance facile par semaine" className="rise mt-3 rounded-3xl bg-surface p-5" style={{ ["--i" as string]: 2 }}>
						<h2 className="text-[18px] font-bold">Ce qui la fait baisser</h2>
						<p className="mt-1 text-[14.5px] text-muted">
							Le levier principal : du volume en endurance facile (zones 1 et 2), chaque semaine, sur la durée. Repère : 150 min.
						</p>
						<ol className="mt-4 flex h-36 items-end gap-2">
							{weekly.map((w) => (
								<li key={w.weekStart} className="flex flex-1 flex-col items-center gap-1">
									<span className="num text-[11.5px] text-muted">{w.easyMin}</span>
									<span
										className="w-full rounded-t-lg"
										style={{
											height: `${(w.easyMin / maxEasy) * 96}px`,
											background: w.easyMin >= 150 ? "var(--course)" : "color-mix(in oklab, var(--course) 45%, var(--surface-2))",
										}}
									/>
									<span className="text-[11px] text-muted">{parseISO(w.weekStart).getDate()}</span>
								</li>
							))}
						</ol>
						<p className="mt-2 text-[12.5px] text-muted">Minutes en zones 1–2 par semaine (date du lundi).</p>
					</section>

					<div className="rise mt-3 grid grid-cols-2 gap-3" style={{ ["--i" as string]: 3 }}>
						<section aria-label="Récupération" className="flex flex-col items-center rounded-3xl bg-surface p-4">
							{data.today?.recovery != null ? (
								<RecoveryGauge pct={data.today.recovery} size={110} />
							) : (
								<p className="py-8 text-[14px] text-muted">Pas de récup aujourd'hui</p>
							)}
							<p className="mt-1 text-[13px] text-muted">VFC 7 j : {fmt(b.hrv7)} ms</p>
						</section>
						<section aria-label="Sommeil, 14 dernières nuits" className="rounded-3xl bg-surface p-4">
							<p className="text-[13px] text-muted">Sommeil · 14 nuits</p>
							<p className="bib mt-1 text-[30px]">
								{b.sleep7 !== null ? `${Math.floor(b.sleep7)}h${String(Math.round((b.sleep7 % 1) * 60)).padStart(2, "0")}` : "–"}
							</p>
							<ol className="mt-3 flex h-14 items-end gap-[3px]" aria-hidden>
								{sleeps.map((s) => (
									<li
										key={s.date}
										className="flex-1 rounded-sm"
										style={{
											height: `${Math.max(8, ((s.sleepH ?? 0) / 9) * 100)}%`,
											background: (s.sleepH ?? 0) >= 7 ? "var(--abcore)" : "color-mix(in oklab, var(--abcore) 40%, var(--surface-2))",
										}}
									/>
								))}
							</ol>
							<p className="mt-1 text-[11.5px] text-muted">moyenne 7 j · plein = 7 h ou plus</p>
						</section>
					</div>

					<section aria-label="Variabilité cardiaque" className="rise mt-3 rounded-3xl bg-surface p-5" style={{ ["--i" as string]: 4 }}>
						<h2 className="text-[18px] font-bold">VFC</h2>
						<p className="mt-1 text-[14.5px] text-muted">Plus elle monte, mieux ton système nerveux récupère. Elle bouge souvent avec la FC au repos, en sens inverse.</p>
						<div className="mt-3">
							<TrendChart values={series.map((x) => x.hrv)} color="var(--abcore)" unit="ms" label={`VFC sur 90 jours, moyenne 7 jours ${fmt(b.hrv7)} ms`} />
						</div>
					</section>

					<Journal />

					<p className="mt-4 text-center text-[12.5px] text-muted">
						{data.sync.lastOk ? `Dernière synchro WHOOP : ${data.sync.lastOk.slice(0, 16).replace("T", " ")}` : "Données WHOOP"}
						{" · "}Ces chiffres ne remplacent pas un avis médical.
					</p>
				</>
			)}
		</main>
	);
}
