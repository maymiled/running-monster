import type { Session } from "../../../src/shared/types";
import { isFinished, typeColor } from "../lib";

/**
 * Signature element: one arc per core session of the week, in order.
 * An arc takes its sport's colour once the session is done (half-strength if partial).
 */
export function WeekRing({
	sessions,
	size = 168,
	done,
	planned,
	caption = "séances faites",
}: {
	sessions: Session[];
	size?: number;
	done: number;
	planned: number;
	caption?: string;
}) {
	const core = sessions.filter((x) => x.priority === "core" && x.type !== "repos");
	const n = Math.max(core.length, 1);
	const stroke = size * 0.085;
	const r = (size - stroke) / 2;
	const c = size / 2;
	// Round caps reach stroke/2 past each end: widen the gap so segments stay visibly apart.
	const capDeg = ((stroke / 2 / r) * 180) / Math.PI;
	const gapDeg = n > 1 ? 5 + 2 * capDeg : 0;
	const seg = 360 / n;

	const arc = (i: number) => {
		const a0 = ((i * seg + gapDeg / 2 - 90) * Math.PI) / 180;
		const a1 = (((i + 1) * seg - gapDeg / 2 - 90) * Math.PI) / 180;
		const large = seg - gapDeg > 180 ? 1 : 0;
		return `M ${c + r * Math.cos(a0)} ${c + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)}`;
	};

	return (
		<div className="relative shrink-0" style={{ width: size, height: size }}>
			<svg
				width={size}
				height={size}
				viewBox={`0 0 ${size} ${size}`}
				role="img"
				aria-label={`${done} séances faites sur ${planned}`}
			>
				{core.map((x, i) => (
					<path
						key={x.id}
						d={arc(i)}
						fill="none"
						strokeLinecap="round"
						strokeWidth={stroke}
						stroke={isFinished(x) ? typeColor(x.type) : "var(--line)"}
						opacity={x.status === "partial" ? 0.55 : 1}
						style={{ transition: "stroke 300ms ease-out" }}
					/>
				))}
			</svg>
			<div className="absolute inset-0 grid place-content-center text-center">
				<div className="bib" style={{ fontSize: size * 0.3 }}>
					{done}
					<span className="text-muted" style={{ fontSize: size * 0.17 }}>
						/{planned}
					</span>
				</div>
				<div className="mt-1 text-[13px] text-muted">{caption}</div>
			</div>
		</div>
	);
}
