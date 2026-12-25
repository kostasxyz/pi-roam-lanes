// The sidebar as lanes: which sessions stand in each project's, in what order, and which lanes start open. Plain
// functions of the rows, the person's open requests and the time.
import type { SelectionRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { markOf } from "@earendil-works/pi-roam/v1/web/sessions";
import { Lead, Pinned } from "./contract.ts";
import { grouped, inboxTime, type Waiting } from "./grouping.ts";

export type Row = SelectionRow<WorkspaceId>;

/** What a session is at, the most pressing first. */
export const STATUSES = ["needs", "failed", "working", "done", "idle"] as const;
export type Status = (typeof STATUSES)[number];

export type Lane = {
	readonly place: WorkspaceId;
	/** Its project's row; none for a place of another kind. */
	readonly project: Row | undefined;
	/** The session heading it, in no other list of the lane's. */
	readonly lead: Row | undefined;
	/** The sessions in play: those that need the person, the pinned, then by the last message. */
	readonly rows: readonly Row[];
	readonly snoozed: readonly Row[];
	readonly settled: readonly Row[];
	/** Its sessions in play by status, its lead's apart. */
	readonly counts: Readonly<Record<Status, number>>;
	/** The most pressing status in it, its lead's too. */
	readonly top: Status;
	/** When something last happened in it; 0: never. */
	readonly at: number;
	/** Whether it starts open: something is going on, or was these days. */
	readonly active: boolean;
};

const DAY = 24 * 60 * 60 * 1000;
/** A lane with nothing but idle sessions stays open this long after the last word in one. */
export const QUIET_AFTER = 3 * DAY;

export function statusOf(row: Row, waiting: Waiting): Status {
	if (waiting.has(row.row)) return "needs";
	const mark = markOf(row);
	return mark === "unread" ? "done" : mark;
}

const presses = (status: Status) => status === "needs" || status === "failed";

/**
 * The lanes, those that need the person first, then by the last thing that happened; projects with nothing in play
 * last, by name. `loose`: the sessions right at `root`, in no project.
 */
export function lanesOf(
	rows: readonly Row[],
	projects: readonly Row[],
	root: WorkspaceId,
	waiting: Waiting,
	now: number,
): { readonly lanes: readonly Lane[]; readonly loose: Lane } {
	const groups = grouped(rows, waiting, now);
	const play = [...groups.pinned, ...groups.inbox, ...groups.working];
	const places = new Set([...projects.map(({ row }) => row), ...rows.map(({ parent }) => parent)]);
	places.delete(root);
	const laneAt = (place: WorkspaceId): Lane => {
		const here = (row: Row) => row.parent === place;
		const inPlay = play.filter(here);
		const lead = place === root ? undefined : inPlay.find(({ marks }) => marks[Lead.name] === true);
		const others = inPlay.filter((row) => row !== lead);
		const counts: Record<Status, number> = { needs: 0, failed: 0, working: 0, done: 0, idle: 0 };
		for (const row of others) counts[statusOf(row, waiting)]++;
		const all = inPlay.map((row) => statusOf(row, waiting));
		const top = STATUSES.find((status) => all.includes(status)) ?? "idle";
		const at = Math.max(0, ...inPlay.map(inboxTime));
		return {
			place,
			project: projects.find(({ row }) => row === place),
			lead,
			rows: others.sort((a, b) => standing(b) - standing(a) || inboxTime(b) - inboxTime(a)),
			snoozed: groups.snoozed.filter(here),
			settled: groups.settled.filter(here),
			counts,
			top,
			at,
			active: inPlay.length > 0 && (top !== "idle" || now - at < QUIET_AFTER),
		};
	};
	const standing = (row: Row) => (presses(statusOf(row, waiting)) ? 2 : row.marks[Pinned.name] === true ? 1 : 0);
	const lanes = [...places].map(laneAt);
	const rank = ({ top, at }: Lane) => (presses(top) ? 2 : at > 0 ? 1 : 0);
	const name = ({ project }: Lane) => project?.name ?? "";
	return {
		lanes: lanes.sort((a, b) => rank(b) - rank(a) || b.at - a.at || name(a).localeCompare(name(b))),
		loose: laneAt(root),
	};
}

/** A hue the words always get, in degrees. */
export function hue(words: string): number {
	let hash = 0;
	for (const letter of words) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
	return hash % 360;
}

/** The letter, or the emoji, a lane's tile shows. */
export function initial(name: string): string {
	const [first] = new Intl.Segmenter().segment(name.replace(/^[^\p{L}\p{N}\p{Extended_Pictographic}\p{RI}]+/u, ""));
	return first?.segment.toLocaleUpperCase() ?? "·";
}
