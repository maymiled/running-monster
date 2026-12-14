import { Check, Lock, Minus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Session } from "../../../src/shared/types";
import { onTypeColor, slotLabel, TYPE_LABEL, typeColor } from "../lib";

const SPLASH_CSS = `
@keyframes splat{0%{transform:translate(0,0) scale(.4);opacity:1}70%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes pop{0%{transform:scale(.6)}55%{transform:scale(1.12)}100%{transform:scale(1)}}
`;

/** Paint droplets that fly out when a session is marked done. */
function Splash({ color, burst, size }: { color: string; burst: number; size: number }) {
	if (!burst) return null;
	const drops = Array.from({ length: 8 }, (_, i) => {
		const a = (i / 8) * Math.PI * 2 + (burst % 3) * 0.4;
		const dist = size * (0.55 + ((i * 37) % 10) / 22);
		return { dx: Math.cos(a) * dist, dy: Math.sin(a) * dist, r: 3 + ((i * 13) % 4) };
	});
	return (
		<span key={burst} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
			{drops.map((d, i) => (
				<span
					key={i}
					className="absolute rounded-full"
					style={{
						width: d.r * 2,
						height: d.r * 2,
						background: color,
						["--dx" as string]: `${d.dx}px`,
						["--dy" as string]: `${d.dy}px`,
						animation: `splat 650ms cubic-bezier(.15,.7,.3,1) both`,
					}}
				/>
			))}
		</span>
	);
}

function useBurst(status: Session["status"]) {
	const [burst, setBurst] = useState(0);
	const prev = useRef(status);
	useEffect(() => {
		if (status === "done" && prev.current !== "done") setBurst((b) => b + 1);
		prev.current = status;
	}, [status]);
	return burst;
}

export function CheckButton({ session, onToggle }: { session: Session; onToggle: () => void }) {
	const color = typeColor(session.type);
	const s = session.status;
	const burst = useBurst(s);
	return (
		<button
			type="button"
			onClick={onToggle}
			aria-pressed={s === "done"}
			aria-label={s === "done" ? `Marquer « ${session.title} » comme à faire` : `Marquer « ${session.title} » comme faite`}
			className="press relative grid h-12 w-12 shrink-0 place-items-center"
		>
			<style>{SPLASH_CSS}</style>
			<Splash color={color} burst={burst} size={26} />
			<span
				className="relative grid h-9 w-9 place-items-center rounded-full"
				style={{
					border: `2px solid ${s === "todo" ? "var(--line)" : color}`,
					background: s === "done" ? color : s === "partial" ? `color-mix(in oklab, ${color} 35%, transparent)` : "transparent",
					color: s === "done" ? onTypeColor(session.type) : color,
					animation: s === "done" && burst ? "pop 420ms cubic-bezier(.2,.9,.3,1.3)" : undefined,
					transition: "background 200ms ease-out, border-color 200ms ease-out",
				}}
			>
				{s === "done" && <Check size={20} strokeWidth={3} />}
				{s === "partial" && <Minus size={20} strokeWidth={3} />}
				{s === "skipped" && <X size={16} strokeWidth={2.5} style={{ color: "var(--muted)" }} />}
			</span>
		</button>
	);
}

/** Big "C'est fait" button for the Today screen: paint pours across it when pressed. */
export function PourButton({ session, onToggle }: { session: Session; onToggle: () => void }) {
	const color = typeColor(session.type);
	const done = session.status === "done";
	const burst = useBurst(session.status);
	return (
		<button
			type="button"
			onClick={onToggle}
			aria-pressed={done}
			className="press relative h-16 w-full overflow-visible rounded-full text-[18px] font-bold"
			style={{ background: "var(--surface-2)" }}
		>
			<style>{SPLASH_CSS}</style>
			<span
				aria-hidden
				className="absolute inset-0 rounded-full"
				style={{
					background: color,
					transformOrigin: "left center",
					transform: done ? "scaleX(1)" : "scaleX(0)",
					transition: "transform 650ms cubic-bezier(.65,0,.2,1)",
				}}
			/>
			<span className="absolute inset-y-0 right-0 w-16">
				<Splash color={color} burst={burst} size={40} />
			</span>
			<span className="relative flex items-center justify-center gap-2" style={{ color: done ? onTypeColor(session.type) : "var(--text)" }}>
				{done ? (
					<>
						<Check size={22} strokeWidth={3} /> Fait. Bien joué.
					</>
				) : (
					"C'est fait"
				)}
			</span>
		</button>
	);
}

export function SessionRow({ session, onOpen, onToggle }: { session: Session; onOpen: () => void; onToggle: () => void }) {
	const color = typeColor(session.type);
	const done = session.status === "done" || session.status === "partial";
	const skipped = session.status === "skipped";
	return (
		<div className="relative flex items-center gap-1 overflow-hidden rounded-2xl bg-surface pl-1">
			{/* a wash of the sport's colour sweeps in when done */}
			<span
				aria-hidden
				className="absolute inset-0"
				style={{
					background: `linear-gradient(100deg, color-mix(in oklab, ${color} 30%, transparent), color-mix(in oklab, ${color} 8%, transparent) 70%)`,
					transformOrigin: "left center",
					transform: done ? "scaleX(1)" : "scaleX(0)",
					transition: "transform 600ms cubic-bezier(.65,0,.2,1)",
				}}
			/>
			<button type="button" onClick={onOpen} className="press relative flex min-h-16 flex-1 items-center gap-3 py-2.5 pl-3 text-left">
				<span
					aria-hidden
					className="h-9 w-2 shrink-0 rounded-full"
					style={{ background: color, opacity: skipped ? 0.3 : 1, borderRadius: "40% 60% 55% 45% / 60% 40% 60% 40%" }}
				/>
				<span className="flex min-w-0 flex-col">
					<span className={`truncate text-[17px] font-semibold ${skipped ? "text-muted line-through" : ""}`}>{session.title}</span>
					<span className="flex items-center gap-1.5 text-[13px] text-muted">
						<span>{slotLabel(session.slot)}</span>
						<span aria-hidden>·</span>
						<span style={{ color }}>{TYPE_LABEL[session.type]}</span>
						{session.priority === "bonus" && <span className="rounded-full border border-line px-2 text-[12px]">bonus</span>}
						{session.locked && <Lock size={12} aria-label="créneau fixe" />}
						{session.doneSource === "whoop" && <span className="text-[12px]">auto WHOOP</span>}
					</span>
				</span>
			</button>
			<span className="relative pr-1">
				<CheckButton session={session} onToggle={onToggle} />
			</span>
		</div>
	);
}
