import { Activity, ArrowDown, ArrowUp, Moon, Waves } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { HealthResponse, Session } from "../../../src/shared/types";

export const recoveryColor = (pct: number) => (pct >= 67 ? "var(--rec-high)" : pct >= 34 ? "var(--rec-mid)" : "var(--rec-low)");

const fmt = (n: number | null | undefined, d = 0) =>
	n === null || n === undefined ? "–" : n.toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d });

const INTENSE = /fractionn|hyrox|engine|jambes [ab]\b|bas du corps|tempo|vma|seuil/i;

/** One plain sentence: what today's recovery means for today's session. */
export function adviceFor(recovery: number, todays: Session[]): string {
	const intense = todays.find((x) => x.status === "todo" && INTENSE.test(x.title));
	if (recovery >= 67) return intense ? `Feu vert : tu peux vraiment pousser sur « ${intense.title} ».` : "Feu vert : ton corps a bien récupéré.";
	if (recovery >= 34)
		return intense ? `Récup moyenne : fais « ${intense.title} » mais coupe une répétition si c'est dur.` : "Récup moyenne : séance normale, écoute tes sensations.";
	return intense
		? `Récup basse : transforme « ${intense.title} » en version facile, ou décale-la.`
		: "Récup basse : reste en facile aujourd'hui et couche-toi tôt.";
}

/** Recovery gauge: a 270° arc that fills to today's recovery %. */
export function RecoveryGauge({ pct, size = 128 }: { pct: number; size?: number }) {
	const stroke = size * 0.1;
	const r = (size - stroke) / 2;
	const c = size / 2;
	const len = 2 * Math.PI * r * 0.75;
	const color = recoveryColor(pct);
	return (
		<div className="relative shrink-0" style={{ width: size, height: size }}>
			<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Récupération ${Math.round(pct)} %`}>
				<g transform={`rotate(135 ${c} ${c})`}>
					<circle cx={c} cy={c} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${len} 999`} style={{ stroke: "var(--surface-2)" }} />
					<circle
						cx={c}
						cy={c}
						r={r}
						fill="none"
						strokeWidth={stroke}
						strokeLinecap="round"
						strokeDasharray={`${(len * pct) / 100} 999`}
						style={{ stroke: color, transition: "stroke-dasharray 900ms cubic-bezier(.2,.8,.2,1)" }}
					/>
				</g>
			</svg>
			<div className="absolute inset-0 grid place-content-center text-center">
				<div className="bib" style={{ fontSize: size * 0.32, color }}>
					{Math.round(pct)}
					<span style={{ fontSize: size * 0.16 }}>%</span>
				</div>
				<div className="text-[12px] text-muted">récup</div>
			</div>
		</div>
	);
}

function Delta({ now, ref30, unit, goodWhenDown }: { now: number | null; ref30: number | null; unit: string; goodWhenDown: boolean }) {
	if (now === null || ref30 === null) return null;
	const d = Math.round((now - ref30) * 10) / 10;
	if (Math.abs(d) < 0.3) return <span className="text-[12.5px] text-muted">stable</span>;
	const good = goodWhenDown ? d < 0 : d > 0;
	const Icon = d < 0 ? ArrowDown : ArrowUp;
	return (
		<span className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold" style={{ color: good ? "var(--rec-high)" : "var(--rec-low)" }}>
			<Icon size={13} strokeWidth={2.6} />
			{fmt(Math.abs(d), 1)} {unit}
		</span>
	);
}

/** Today screen card: recovery, resting HR, HRV, sleep, plus advice for today's session. */
export function RecoveryCard({ health, todays }: { health: HealthResponse | undefined; todays: Session[] }) {
	const t = health?.today;
	if (!t || t.recovery === null) {
		return (
			<section aria-label="Récupération" className="flex items-center gap-4 rounded-3xl border border-dashed border-line p-5">
				<Activity size={26} className="shrink-0 text-muted" aria-hidden />
				<div>
					<p className="font-semibold">Récup WHOOP</p>
					<p className="text-[14px] text-muted">
						{health?.sync.needsReconnect
							? "La connexion WHOOP a expiré : reconnecte le connecteur WHOOP dans Claude."
							: health?.sync.lastError
								? "La dernière synchro a échoué. Réessaie depuis Santé."
								: "Pas encore de donnée aujourd'hui. Elle arrive après ton réveil."}
					</p>
				</div>
			</section>
		);
	}
	const b = health!.baseline;
	return (
		<section aria-label="Récupération du jour" className="rounded-3xl bg-surface p-5">
			<div className="flex items-center gap-5">
				<RecoveryGauge pct={t.recovery} />
				<dl className="grid flex-1 grid-cols-1 gap-2.5">
					<div>
						<dt className="text-[12.5px] text-muted">FC au repos</dt>
						<dd className="flex items-baseline gap-2">
							<span className="bib text-[26px]" style={{ color: "var(--heart)" }}>
								{fmt(t.rhr)}
							</span>
							<span className="text-[13px] text-muted">bpm</span>
							<Delta now={t.rhr} ref30={b.rhr30} unit="vs 30 j" goodWhenDown />
						</dd>
					</div>
					<div className="flex gap-5">
						<div>
							<dt className="text-[12.5px] text-muted">VFC</dt>
							<dd className="bib text-[22px]">
								{fmt(t.hrv)} <span className="text-[12px] font-normal text-muted">ms</span>
							</dd>
						</div>
						<div>
							<dt className="text-[12.5px] text-muted">Sommeil</dt>
							<dd className="bib text-[22px]">
								{t.sleepH !== null ? `${Math.floor(t.sleepH)}h${String(Math.round((t.sleepH % 1) * 60)).padStart(2, "0")}` : "–"}
							</dd>
						</div>
					</div>
				</dl>
			</div>
			<p className="mt-4 rounded-2xl px-4 py-3 text-[15px] leading-snug font-medium" style={{ background: `color-mix(in oklab, ${recoveryColor(t.recovery)} 16%, transparent)` }}>
				{adviceFor(t.recovery, todays)}
			</p>
		</section>
	);
}

/** Responsive SVG line chart: faint daily points, a bold rolling average, optional target line. */
export function TrendChart({
	values,
	color,
	height = 150,
	target,
	window = 7,
	unit,
	label,
}: {
	values: (number | null)[];
	color: string;
	height?: number;
	target?: number | null;
	window?: number;
	unit: string;
	label: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [w, setW] = useState(340);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(() => setW(el.clientWidth));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	const pts = values.map((v, i) => ({ i, v })).filter((p): p is { i: number; v: number } => p.v !== null);
	if (pts.length < 2) return <div ref={ref} className="grid h-24 place-items-center text-[14px] text-muted">Pas encore assez de données.</div>;

	const roll = values.map((_, i) => {
		const slice = values.slice(Math.max(0, i - window + 1), i + 1).filter((x): x is number => x !== null);
		return slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length : null;
	});
	const all = [...pts.map((p) => p.v), ...(target ? [target] : [])];
	const lo = Math.floor(Math.min(...all) - 1);
	const hi = Math.ceil(Math.max(...all) + 1);
	const padL = 30;
	const padB = 8;
	const x = (i: number) => padL + (i / Math.max(values.length - 1, 1)) * (w - padL - 6);
	const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * (height - 6 - padB);
	const line = roll
		.map((v, i) => (v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`))
		.filter(Boolean)
		.join(" ");
	const ticks = [lo, Math.round((lo + hi) / 2), hi];

	return (
		<div ref={ref} className="w-full">
			<svg width={w} height={height} role="img" aria-label={label}>
				{ticks.map((t) => (
					<g key={t}>
						<line x1={padL} x2={w - 6} y1={y(t)} y2={y(t)} strokeWidth={1} style={{ stroke: "var(--line)" }} />
						<text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize={11} style={{ fill: "var(--muted)" }}>
							{t}
						</text>
					</g>
				))}
				{target ? (
					<g>
						<line x1={padL} x2={w - 6} y1={y(target)} y2={y(target)} strokeWidth={1.5} strokeDasharray="5 5" style={{ stroke: "var(--text)" }} />
						<text x={w - 8} y={y(target) - 6} textAnchor="end" fontSize={11.5} fontWeight={700} style={{ fill: "var(--text)" }}>
							objectif {target} {unit}
						</text>
					</g>
				) : null}
				{pts.map((p) => (
					<circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={2} style={{ fill: color }} opacity={0.35} />
				))}
				<polyline points={line} fill="none" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: color }} />
			</svg>
		</div>
	);
}

export const SleepIcon = Moon;
export const WaveIcon = Waves;
export { fmt };
