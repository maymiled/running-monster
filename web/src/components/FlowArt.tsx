import { useId, useMemo } from "react";
import type { Session } from "../../../src/shared/types";
import { isFinished, typeColor } from "../lib";

/**
 * Signature element: the week as poured paint.
 *
 * One stratum per core session, top to bottom in date order. A session you've
 * done is laid down in its sport's full colour; one still to do is a faint
 * ghost of it. Cream veins run between strata, a turbulence filter marbles the
 * edges, and the whole pour drifts slowly sideways. Every curve is periodic
 * over W, so the 2W-wide drawing loops seamlessly.
 */

const W = 400;

function hash(s: string) {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
	return h >>> 0;
}
function rng(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

type Wave = { base: number; a1: number; k1: number; p1: number; a2: number; k2: number; p2: number };
const yAt = (w: Wave, x: number) =>
	w.base + w.a1 * Math.sin((2 * Math.PI * w.k1 * x) / W + w.p1) + w.a2 * Math.sin((2 * Math.PI * w.k2 * x) / W + w.p2);

function edge(w: Wave, from = 0, to = 2 * W, step = 8) {
	let d = "";
	for (let x = from; x <= to; x += step) d += `${x === from ? "M" : "L"}${x.toFixed(1)} ${yAt(w, x).toFixed(1)} `;
	return d;
}

export function FlowArt({
	sessions,
	height = 300,
	top = 0.18,
	drift = true,
	fadeFrom = 0.35,
	label,
}: {
	sessions: Session[];
	height?: number;
	/** Fraction of the height left empty above the first stratum. */
	top?: number;
	drift?: boolean;
	/** Where (0–1 of the height) the art starts melting into the page. */
	fadeFrom?: number;
	label: string;
}) {
	const fid = useId().replace(/:/g, "");
	const core = sessions.filter((x) => x.type !== "repos" && x.priority === "core");
	const H = (height / 390) * W; // keep the drawing's aspect tied to a 390px phone

	const waves = useMemo(() => {
		const n = Math.max(core.length, 1);
		const start = H * top;
		const span = H * 0.92 - start;
		const weights = core.map((x) => 0.6 + rng(hash(x.id) ^ 0x9e37)() * 0.9);
		const total = weights.reduce((a, b) => a + b, 0) || 1;
		let acc = 0;
		return core.map((x, i) => {
			const r = rng(hash(x.id));
			const base = start + (span * acc) / total;
			acc += weights[i];
			return {
				base,
				a1: 6 + r() * 14,
				k1: 1 + Math.floor(r() * 2),
				p1: r() * Math.PI * 2,
				a2: 2 + r() * 7,
				k2: 3 + Math.floor(r() * 3),
				p2: r() * Math.PI * 2,
			} satisfies Wave;
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [core.map((x) => x.id).join(","), H, top]);

	return (
		<div
			className="pointer-events-none relative w-full overflow-hidden"
			style={{
				height,
				opacity: 0.8,
				WebkitMaskImage: `linear-gradient(to bottom, #000 ${fadeFrom * 100}%, transparent 100%)`,
				maskImage: `linear-gradient(to bottom, #000 ${fadeFrom * 100}%, transparent 100%)`,
			}}
			role="img"
			aria-label={label}
		>
			<svg
				className={drift ? "drift" : undefined}
				viewBox={`0 0 ${2 * W} ${H}`}
				preserveAspectRatio="none"
				style={{ width: "200%", height: "100%", display: "block", ["--drift" as string]: "70s" }}
			>
				<defs>
					<filter id={`m${fid}`} x="-5%" y="-10%" width="110%" height="120%">
						<feTurbulence type="fractalNoise" baseFrequency="0.006 0.03" numOctaves="2" seed="7" />
						<feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G" />
					</filter>
					<linearGradient id={`sheen${fid}`} x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#fff" stopOpacity="0.22" />
						<stop offset="0.35" stopColor="#fff" stopOpacity="0" />
						<stop offset="1" stopColor="#000" stopOpacity="0.25" />
					</linearGradient>
				</defs>
				<g filter={`url(#m${fid})`}>
					{core.map((x, i) => {
						const w = waves[i];
						const color = typeColor(x.type);
						const done = isFinished(x);
						const fill = done
							? x.status === "partial"
								? `color-mix(in oklab, ${color} 60%, var(--bg))`
								: color
							: `color-mix(in oklab, ${color} 40%, var(--cream) 14%)`;
						const area = `${edge(w)} L${2 * W} ${H + 20} L0 ${H + 20} Z`;
						return (
							<g key={x.id}>
								<path d={area} style={{ fill, transition: "fill 900ms ease-out" }} />
								{done && <path d={area} fill={`url(#sheen${fid})`} />}
								<path
									d={edge(w)}
									fill="none"
									style={{ stroke: "var(--cream)" }}
									strokeOpacity={done ? 0.9 : 0.25}
									strokeWidth={i % 3 === 0 ? 3.2 : 1.2}
								/>
								<path
									d={edge({ ...w, base: w.base + 9 + (i % 2) * 6, a2: w.a2 * 1.6 })}
									fill="none"
									style={{ stroke: "var(--cream)" }}
									strokeOpacity={done ? 0.45 : 0.12}
									strokeWidth={0.8}
								/>
							</g>
						);
					})}
				</g>
			</svg>
		</div>
	);
}
