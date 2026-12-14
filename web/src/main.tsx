import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Tab, TabBar } from "./components/TabBar";
import { HealthScreen } from "./screens/Health";
import { TodayScreen } from "./screens/Today";
import { WeekScreen } from "./screens/Week";
import "./styles.css";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

const TABS: Tab[] = ["aujourdhui", "semaine", "muscu", "sante", "reglages"];
const readTab = (): Tab => {
	const h = location.hash.slice(1) as Tab;
	return TABS.includes(h) ? h : "aujourdhui";
};

const SOON: Record<string, { title: string; text: string }> = {
	muscu: { title: "Muscu", text: "Le carnet série par série (charges, reps, minuteur de repos) arrive à la prochaine étape." },
	reglages: { title: "Réglages", text: "Tes dispos, tes séances muscu, le thème clair ou sombre et l'export de tes données." },
};

function App() {
	const [tab, setTab] = useState<Tab>(readTab);
	useEffect(() => {
		const on = () => {
			setTab(readTab());
			window.scrollTo(0, 0);
		};
		addEventListener("hashchange", on);
		return () => removeEventListener("hashchange", on);
	}, []);

	return (
		<>
			{tab === "aujourdhui" && <TodayScreen />}
			{tab === "semaine" && <WeekScreen />}
			{tab === "sante" && <HealthScreen />}
			{SOON[tab] && (
				<main className="mx-auto max-w-lg px-4 pb-28" style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}>
					<h1 className="display text-[64px]">{SOON[tab].title}</h1>
					<p className="mt-3 text-[17px] text-muted">{SOON[tab].text}</p>
				</main>
			)}
			<TabBar tab={tab} />
		</>
	);
}

const render = () =>
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<QueryClientProvider client={queryClient}>
				<App />
			</QueryClientProvider>
		</StrictMode>,
	);

// Demo build only: answer /api/* in the browser (see demo.ts). Tree-shaken out of the real build.
if (import.meta.env.VITE_DEMO === "true") import("./demo").then(render);
else render();
