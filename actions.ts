// What the plugin adds to a session's row menu, in the lanes and in the tree.
import type { Context } from "@earendil-works/pi-roam/v1";
import { InboxIcon, KeepIcon, KeepOffIcon, TaskAltIcon } from "@earendil-works/pi-roam/v1/web";
import type { RailAction, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { askAfterMenu } from "./asking.ts";
import { Label, Lead } from "./contract.ts";
import { giveBack, lead, pin, settle, unlead } from "./filing.ts";
import { type Group, groupOf, type SessionFacts } from "./grouping.ts";
import { ClockIcon, FlagIcon, LabelIcon } from "./icons.tsx";
import { heldMarks, heldRail } from "./marks-held.ts";
import { messages } from "./messages.ts";
import { lanesPlugin } from "./plugin.ts";
import { drawnInLanes, sessionFacts } from "./rail-rows.ts";

type SessionRow = RailRow & { readonly kind: "workspace" };

/** A session's group as its row alone tells it: the person's open requests aren't known here. */
const standing = (facts: SessionFacts): Group => groupOf(facts, undefined, Date.now());

/** An item on sessions' rows where `offered`. */
function sessionAction(
	short: string,
	item: Pick<RailAction, "title" | "order" | "icon">,
	offered: (facts: SessionFacts, row: SessionRow) => boolean,
	run: (row: SessionRow, facts: SessionFacts, ctx: Context) => Promise<void> | void,
): RailAction {
	return {
		...item,
		id: lanesPlugin.id(short),
		appliesTo: (row) => {
			const facts = sessionFacts(row);
			return row.kind === "workspace" && facts !== undefined && offered(facts, row);
		},
		run: async (row, ctx) => {
			const facts = sessionFacts(row);
			if (row.kind === "workspace" && facts !== undefined) await run(row, facts, ctx);
		},
	};
}

const pinItem = (pinned: boolean) =>
	sessionAction(
		pinned ? "pin" : "unpin",
		{ title: messages.message(pinned ? "pin" : "unpin"), order: 2, icon: pinned ? KeepIcon : KeepOffIcon },
		(facts, row) => {
			const group = standing(facts);
			return drawnInLanes(row) && group !== "snoozed" && group !== "settled" && (group === "pinned") !== pinned;
		},
		(row, _facts, ctx) => pin(heldMarks(), row.workspace, pinned, ctx),
	);

const backItem = (from: "snoozed" | "settled") =>
	sessionAction(
		from === "snoozed" ? "wake" : "unsettle",
		{ title: messages.message(from === "snoozed" ? "wake" : "unsettle"), order: 70, icon: InboxIcon },
		(facts) => standing(facts) === from,
		(row, _facts, ctx) => giveBack(heldMarks(), row.workspace, Date.now(), ctx),
	);

/** The place a session is in; its row's path may start anywhere above. */
const placeOf = (row: SessionRow) => row.path.at(-2);

const leadsOf = (row: SessionRow) =>
	heldRail()
		.leads.filter(({ parent }) => parent === placeOf(row))
		.map((each) => each.row);

const inPlay = (facts: SessionFacts) => !["snoozed", "settled"].includes(standing(facts));

const labelOf = ({ marks }: SessionFacts) => String(marks[Label.name] ?? "");

export const ACTIONS: readonly RailAction[] = [
	sessionAction(
		"make-lead",
		{ title: messages.message("makeLead"), order: 72, icon: FlagIcon },
		// The sessions outside any project have no lane to head.
		(facts, row) => facts.marks[Lead.name] !== true && inPlay(facts) && placeOf(row) !== heldRail().root,
		(row, _facts, ctx) => lead(heldMarks(), row.workspace, leadsOf(row), ctx),
	),
	sessionAction(
		"remove-lead",
		{ title: messages.message("removeLead"), order: 72, icon: FlagIcon },
		(facts) => facts.marks[Lead.name] === true,
		async (row, _facts, ctx) => void (await unlead(heldMarks(), [row.workspace, ...leadsOf(row)], ctx)),
	),
	sessionAction(
		"label",
		{ title: messages.message("label"), order: 73, icon: LabelIcon },
		() => true,
		(row, facts) => askAfterMenu({ session: row.workspace, name: row.name, failed: false, label: labelOf(facts) }),
	),
	pinItem(true),
	pinItem(false),
	backItem("snoozed"),
	backItem("settled"),
	sessionAction(
		"snooze",
		{ title: messages.message("snooze"), order: 70, icon: ClockIcon },
		() => true,
		(row, facts) => askAfterMenu({ session: row.workspace, name: row.name, failed: facts.attention === "failed" }),
	),
	sessionAction(
		"settle",
		{ title: messages.message("settle"), order: 71, icon: TaskAltIcon },
		// A run's answer would bring it straight back.
		(facts) => standing(facts) !== "settled" && facts.attention !== "working",
		(row, facts, ctx) => settle(heldMarks(), row.workspace, facts, ctx),
	),
];
