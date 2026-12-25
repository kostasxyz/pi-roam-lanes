// What the plugin stores and lists. A person files a session with private marks; each Selection is one slice of
// the sessions below the rail's root. The page pools the slices and decides each row's group (`grouping.ts`): a server
// condition can't read the clock, nor the person's open requests.
import {
	allOf,
	arr,
	attention,
	bool,
	EpochMs,
	int,
	listOf,
	marked,
	method,
	obj,
	oneOf,
	type SelectionDefinition,
	Server,
	SessionId,
	type Static,
	str,
	unread,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { MachineId } from "@earendil-works/pi-roam/v1/environments";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { lanesPlugin } from "./plugin.ts";

/**
 * How the person filed a session: not at all, snoozed, settled, or returned (woken or taken out of Settled, so it
 * stands in its lane at the time it came back rather than at its last message).
 */
export const Filed = lanesPlugin.mark("filed", oneOf("", "snoozed", "settled", "returned"), "");

/** When it was filed so; a settled session with a newer message is back in play. */
export const FiledAt = lanesPlugin.mark("filed-at", int<EpochMs>({ min: 0 }), 0 as EpochMs);

/** When a snoozed session wakes; 0: not snoozed. */
export const SnoozedUntil = lanesPlugin.mark("snoozed-until", int<EpochMs>({ min: 0 }), 0 as EpochMs);

/** Whether the session had already failed when it was snoozed: that failure doesn't wake it. */
export const FailedBefore = lanesPlugin.mark("failed-before", bool(), false);

/** The session its project's lane is headed by. The page keeps it to one a project (`actions.ts`). */
export const Lead = lanesPlugin.mark("lead", bool(), false);

export const LABEL_MAX = 24;

/** The person's own word for a session, a chip on its row. */
export const Label = lanesPlugin.mark("label", str({ max: LABEL_MAX }), "");

/**
 * The coding app's own pin, so a session pinned here is pinned in the project tree too. Named, not imported: Pi Roam
 * keeps the declaration private.
 */
export const Pinned = { name: "pi.coding.pinned" } as const;

const SESSIONS = { kinds: [SessionWorkspace], depth: "below" } as const satisfies Partial<SelectionDefinition>;
const NEWEST = [{ by: "touchedAt", dir: "desc" }] as const;

/** Never filed, not pinned, not at work: most of what is in play. */
export const UnfiledSessions = lanesPlugin.selection("unfiled", {
	...SESSIONS,
	where: allOf(marked(Filed, ""), marked(Pinned, false), attention("none", "failed", "needs-you")),
	sort: [...NEWEST],
});

/** Woken or unsettled, the latest return first. */
export const ReturnedSessions = lanesPlugin.selection("returned", {
	...SESSIONS,
	where: marked(Filed, "returned"),
	sort: [{ by: "mark", mark: FiledAt.name, dir: "desc" }],
});

/** Settled, then spoken in again. */
export const RevivedSessions = lanesPlugin.selection("revived", {
	...SESSIONS,
	where: allOf(marked(Filed, "settled"), unread(FiledAt, "touchedAt")),
	sort: [...NEWEST],
});

export const PinnedSessions = lanesPlugin.selection("pinned", {
	...SESSIONS,
	where: marked(Pinned, true),
	sort: [...NEWEST],
});

export const WorkingSessions = lanesPlugin.selection("working", {
	...SESSIONS,
	where: attention("working"),
	sort: [...NEWEST],
});

/** Snoozed, the next to wake first. */
export const SnoozedSessions = lanesPlugin.selection("snoozed", {
	...SESSIONS,
	where: marked(Filed, "snoozed"),
	sort: [{ by: "mark", mark: SnoozedUntil.name, dir: "asc" }],
});

/** Settled, the latest first. */
export const SettledSessions = lanesPlugin.selection("settled", {
	...SESSIONS,
	where: marked(Filed, "settled"),
	sort: [{ by: "mark", mark: FiledAt.name, dir: "desc" }],
});

/** The lanes' leads, wherever else they are listed. */
export const LeadSessions = lanesPlugin.selection("leads", {
	...SESSIONS,
	where: marked(Lead, true),
	sort: [...NEWEST],
});

/** Every project, one with no session in play too. */
export const Projects = lanesPlugin.selection("projects", {
	kinds: [Project],
	depth: "below",
	sort: [{ by: "name", dir: "asc" }],
});

/** Every session, the last made first: whose project "+ New" starts in (`last-project.ts`). */
export const MadeSessions = lanesPlugin.selection("made", {
	...SESSIONS,
	sort: [{ by: "madeAt", dir: "desc" }],
});

export const MARKS = [Filed, FiledAt, SnoozedUntil, FailedBefore, Lead, Label] as const;
export const SELECTIONS = [
	UnfiledSessions,
	ReturnedSessions,
	RevivedSessions,
	PinnedSessions,
	WorkingSessions,
	SnoozedSessions,
	SettledSessions,
	LeadSessions,
	Projects,
	MadeSessions,
] as const;

export const PullState = oneOf("open", "draft", "merged", "closed");
export type PullState = Static<typeof PullState>;

/** A pull request of a session's as GitHub last told it; `syncedAt` 0 and no title: not asked yet. */
export const Pull = obj({
	url: str(),
	repo: str(),
	number: int({ min: 1 }),
	title: str(),
	state: PullState,
	syncedAt: EpochMs,
});
export type Pull = Static<typeof Pull>;

/** A session's pull requests, for whoever is present in it: its worker adds them, a page showing them keeps them fresh. */
export const SessionPulls = lanesPlugin.remote("pulls", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({}),
	state: { pulls: listOf(Pull) },
	methods: {
		/** The session's agents, on `machine`, worked on `urls`; `changed`: what is stored may be out of date. */
		found: method(obj({ urls: arr(str({ max: 300 }), { max: 50 }), machine: MachineId, changed: bool() })),
		/** Reads the pull requests that are due (`dueAt`) from GitHub again. */
		refresh: method(obj({})),
	},
});
