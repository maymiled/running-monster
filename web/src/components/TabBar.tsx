import { CalendarDays, Dumbbell, HeartPulse, Settings2, Sunrise } from "lucide-react";

export type Tab = "aujourdhui" | "semaine" | "muscu" | "sante" | "reglages";

const TABS: { id: Tab; label: string; Icon: typeof Sunrise }[] = [
	{ id: "aujourdhui", label: "Aujourd'hui", Icon: Sunrise },
	{ id: "semaine", label: "Semaine", Icon: CalendarDays },
	{ id: "muscu", label: "Muscu", Icon: Dumbbell },
	{ id: "sante", label: "Santé", Icon: HeartPulse },
	{ id: "reglages", label: "Réglages", Icon: Settings2 },
];

/** Floating pill: frosted, so the paint shows through as you scroll. */
export function TabBar({ tab }: { tab: Tab }) {
	return (
		<nav
			aria-label="Navigation principale"
			className="fixed inset-x-0 z-20 flex justify-center px-3"
			style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
		>
			<ul
				className="grid w-full max-w-md grid-cols-5 rounded-full border p-1.5 shadow-[0_12px_40px_rgba(0,0,0,.35)] backdrop-blur-xl"
				style={{ background: "color-mix(in oklab, var(--surface) 72%, transparent)", borderColor: "color-mix(in oklab, var(--text) 10%, transparent)" }}
			>
				{TABS.map(({ id, label, Icon }) => {
					const on = tab === id;
					return (
						<li key={id}>
							<a
								href={`#${id}`}
								aria-current={on ? "page" : undefined}
								className="press flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold"
								style={{
									background: on ? "var(--text)" : "transparent",
									color: on ? "var(--bg)" : "var(--muted)",
									transition: "background 250ms ease-out, color 250ms ease-out",
								}}
							>
								<Icon size={20} strokeWidth={on ? 2.4 : 1.9} aria-hidden />
								{label}
							</a>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
