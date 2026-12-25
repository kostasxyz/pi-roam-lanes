// The lists the lanes are made of, held for the rail's life, and the snoozes that are over written back.
import { type Context, MyMarks, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type PagedHold, useAction, useHeld, useSelection } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useRef } from "react";
import {
	LeadSessions,
	PinnedSessions,
	Projects,
	ReturnedSessions,
	RevivedSessions,
	SettledSessions,
	SnoozedSessions,
	UnfiledSessions,
	WorkingSessions,
} from "./contract.ts";
import { giveBack } from "./filing.ts";
import { filingOf, nextWake, returnedAt, type Waiting } from "./grouping.ts";
import { lanesOf, type Row } from "./lanes.ts";
import { useRailForMenus } from "./marks-held.ts";
import { lanesPlugin } from "./plugin.ts";
import { useNow } from "./use-now.ts";
import { useWaiting } from "./use-waiting.ts";

/** The lists' screen: the rail's own, so moving about in the app opens no new list. */
export const SCREEN = { screen: lanesPlugin.id("rail") };
const NO_READ = [] as const;
const NO_ROWS: readonly never[] = [];

export type More = (ctx: Context) => Promise<unknown>;

export const rowsOf = <Of>(list: PagedHold<Of>): readonly Of[] => (list.kind === "ready" ? list.rows : NO_ROWS);

/** Loads the next page of each of `lists` that has one; `undefined`: none has. */
export function moreOf(...lists: readonly PagedHold<unknown>[]): More | undefined {
	const left = lists.flatMap((list) => (list.kind === "ready" && list.moreAfter ? [list.more] : []));
	return left.length === 0 ? undefined : (ctx) => Promise.all(left.map((more) => more(ctx)));
}

export function useLanes(root: WorkspaceId) {
	const options = { workspace: root, ...SCREEN };
	const unfiled = useSelection(UnfiledSessions, options);
	const returned = useSelection(ReturnedSessions, options);
	const revived = useSelection(RevivedSessions, options);
	const pinned = useSelection(PinnedSessions, options);
	const working = useSelection(WorkingSessions, options);
	const snoozed = useSelection(SnoozedSessions, options);
	const settled = useSelection(SettledSessions, options);
	const leads = useSelection(LeadSessions, options);
	const projects = useSelection(Projects, options);
	const { waiting, words } = useWaiting();
	const now = useNow(nextWake(rowsOf(snoozed), Date.now()));
	useReturns(rowsOf(snoozed), waiting, now);
	useRailForMenus(root, rowsOf(leads));
	const inPlay = [unfiled, returned, revived, pinned, working, snoozed, leads];
	const rows = [...inPlay, settled].flatMap(rowsOf);
	const failed = [...inPlay, settled, projects].find((list) => list.kind === "failed");
	return {
		...lanesOf(rows, rowsOf(projects), root, waiting, now),
		words,
		waiting,
		error: failed?.kind === "failed" ? failed.error : undefined,
		unavailable: unfiled.kind === "unavailable",
		ready: unfiled.kind === "ready" && projects.kind === "ready",
		/** The next pages of everything but the settled ones, whose folds ask for their own. */
		more: moreOf(...inPlay, projects),
		moreSettled: moreOf(settled),
	};
}

/** Stores each snooze that is over as a return, once: the lane already shows it, and a refused write isn't repeated. */
function useReturns(rows: readonly Row[], waiting: Waiting, now: number): void {
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	const { overlap } = useAction(marks);
	const asked = useRef(new Set<string>());
	useEffect(() => {
		if (marks === undefined) return;
		for (const row of rows) {
			const at = returnedAt(row, waiting.get(row.row), now);
			const key = `${row.row} ${filingOf(row).until}`;
			if (at === undefined || asked.current.has(key)) continue;
			asked.current.add(key);
			void overlap((ctx) => giveBack((args, each) => marks.plain.set(args, each), row.row, at, ctx));
		}
	}, [marks, overlap, rows, waiting, now]);
}
