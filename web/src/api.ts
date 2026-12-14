import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { HealthResponse, JournalEntry, Session, SessionStatus, Template, WeekResponse } from "../../src/shared/types";
import { withSession } from "./lib";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const res = await fetch(path, {
		...init,
		headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
		credentials: "same-origin",
	});
	if (!res.ok) {
		const body = (await res.json().catch(() => null)) as { error?: string } | null;
		throw new Error(body?.error ?? `Erreur ${res.status}`);
	}
	return (await res.json()) as T;
}

export const useWeek = (weekStart: string) =>
	useQuery({
		queryKey: ["week", weekStart],
		queryFn: () => request<WeekResponse>(`/api/weeks/${weekStart}`),
	});

export type SessionPatch = Partial<{
	status: SessionStatus;
	feeling: number | null;
	note: string | null;
	tags: string[];
}>;

/** Optimistic update: the UI changes at once, and rolls back if the server refuses. */
export function useUpdateSession(weekStart: string) {
	const qc = useQueryClient();
	const key = ["week", weekStart];
	return useMutation({
		mutationFn: ({ id, patch }: { id: string; patch: SessionPatch }) =>
			request<Session>(`/api/sessions/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
		onMutate: async ({ id, patch }) => {
			await qc.cancelQueries({ queryKey: key });
			const previous = qc.getQueryData<WeekResponse>(key);
			if (previous) {
				const current = previous.sessions.find((x) => x.id === id);
				if (current) {
					const next: Session = {
						...current,
						...patch,
						doneSource: patch.status === undefined ? current.doneSource : patch.status === "todo" ? null : "manual",
					};
					qc.setQueryData(key, withSession(previous, next));
				}
			}
			return { previous };
		},
		onError: (_err, _vars, ctx) => {
			if (ctx?.previous) qc.setQueryData(key, ctx.previous);
		},
		onSettled: () => {
			qc.invalidateQueries({ queryKey: key });
			qc.invalidateQueries({ queryKey: ["journal"] });
		},
	});
}

export const useHealth = (days = 90) =>
	useQuery({ queryKey: ["health", days], queryFn: () => request<HealthResponse>(`/api/health?days=${days}`) });

export const useTemplates = () =>
	useQuery({ queryKey: ["templates"], queryFn: () => request<Template[]>("/api/templates"), staleTime: 3_600_000 });

export const useJournal = (limit = 30) =>
	useQuery({ queryKey: ["journal", limit], queryFn: () => request<JournalEntry[]>(`/api/journal?limit=${limit}`) });
