// The lanes on page stand-ins: what stands in which, what is said of a folded one, who heads one, and what the row's
// buttons and menu items store.
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
	allow,
	constant,
	BACKGROUND_CONTEXT as context,
	type EpochMs,
	RequestInbox,
	type RequestInboxPage,
	type SessionId,
	type Static,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns, type StandIn } from "@earendil-works/pi-roam/v1/testing/page";
import { componentOf } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, type RailRow, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { waitFor } from "@testing-library/dom";
import { ACTIONS } from "../actions.ts";
import {
	Filed,
	FiledAt,
	Label,
	Lead,
	LeadSessions,
	Projects,
	SettledSessions,
	SnoozedSessions,
	SnoozedUntil,
	UnfiledSessions,
	WorkingSessions,
} from "../contract.ts";
import { initial, lanesOf, QUIET_AFTER, type Row } from "../lanes.ts";
import { heldMarks } from "../marks-held.ts";
import { INDEFINITE } from "../presets.ts";
import { LanesRail } from "../rail.tsx";
import { railRowOf } from "../rail-rows.ts";

const pi = ids.workspace("pi");
const site = ids.workspace("site");
const tools = ids.workspace("tools");
const quiet = ids.workspace("quiet");
const busy = ids.workspace("busy");
const chief = ids.workspace("chief");
const next = ids.workspace("next");
const asleep = ids.workspace("asleep");
const done = ids.workspace("done");
const old = ids.workspace("old");
const loose = ids.workspace("loose");
const NOW = Date.now();
const FILED_AT = NOW - 60_000;

/** The person's request inbox: one open request of `session`. */
function asking(session: WorkspaceId): StandIn {
	const row = {
		request: "r1",
		type: "question",
		workspace: session,
		place: "Root",
		asker: "Pi",
		why: "",
		input: null,
		description: "Which player?",
		rule: { kind: "first" },
		atLeast: "participant",
		raisedAt: NOW as EpochMs,
		expiresAt: (NOW + 1e9) as EpochMs,
		eligible: 1,
		answered: 0,
		canAnswer: true,
		canWithdraw: false,
		outcome: null,
		conversation: { session: session as unknown as SessionId, key: "main" },
	} as unknown as Static<typeof RequestInboxPage>["rows"][number];
	const page = async () => ({ rows: [row] });
	return {
		serve: (host) =>
			host.serve(
				RequestInbox,
				() => ({ revision: constant("1"), count: async () => 1, page, actionablePage: page }),
				{ admit: () => constant(allow({})) },
			),
	};
}

let page: PageStandIns;

const session = (workspace: WorkspaceId, name: string, ago: number, more: object = {}, marks: object = {}) => ({
	kind: SessionWorkspace.name,
	workspace,
	name,
	facts: { touchedAt: (NOW - ago) as EpochMs, ...more },
	marks: marks as Row["marks"],
});

async function railWith(serve: readonly StandIn[], thingsShown: "content" | "all" = "content"): Promise<void> {
	page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				children: [
					{
						workspace: site,
						kind: Project.name,
						name: "garden-site",
						children: [
							session(busy, "Lyrics", 5000, { attention: "working" }, { [Label.name]: "lyrics" }),
							session(chief, "Chief", 9000, {}, { [Lead.name]: true }),
							session(next, "Next", 1000),
							session(
								asleep,
								"Asleep",
								90_000,
								{},
								{
									[Filed.name]: "snoozed",
									[FiledAt.name]: FILED_AT,
									[SnoozedUntil.name]: INDEFINITE,
								},
							),
							session(done, "Done", 90_000, {}, { [Filed.name]: "settled", [FiledAt.name]: FILED_AT }),
						],
					},
					{
						workspace: tools,
						kind: Project.name,
						name: "team-tools",
						children: [session(old, "Old", QUIET_AFTER + 60_000)],
					},
					{ workspace: quiet, kind: Project.name, name: "arcade" },
					session(loose, "Loose", 2000),
				],
			},
			selections: [
				{ selection: Projects, workspace: pi, rows: [quiet, site, tools] },
				{ selection: UnfiledSessions, workspace: pi, rows: [next, loose, chief, old] },
				{ selection: WorkingSessions, workspace: pi, rows: [busy] },
				{ selection: SnoozedSessions, workspace: pi, rows: [asleep] },
				{ selection: SettledSessions, workspace: pi, rows: [done] },
				{ selection: LeadSessions, workspace: pi, rows: [chief] },
			],
			serve,
			answers: () => null,
			components: [
				componentOf(RailRowView, ({ row }: { row: RailRow }) => (
					<span data-row="">
						<span>{row.name}</span>
					</span>
				)),
			],
			builtIns: ["things", "transcript", "mentions", "preferences"],
		},
		context,
	);
	const names = new Map([
		[pi, "Root"],
		[site, "garden-site"],
		[tools, "team-tools"],
		[quiet, "arcade"],
	]);
	const model = {
		root: pi,
		rootPath: [pi],
		thingsShown,
		things: (place: WorkspaceId) => ({
			kind: "ready",
			content: contentOf(place),
			here: place === pi ? GLOBALS : place === site ? OWN : [],
			above: [],
			aboveCount: 0,
			hidden: place === pi ? [{ kind: "thing", workspace: pi, thing: "off", name: "Old skill" }] : [],
		}),
		sections: [{ slot: "body", part: "pi.coding.places", order: 50, component: () => <span>the tree</span> }],
		offersAny: () => false,
		state: { useOpening: () => "folded", useSelected: () => false },
		source: {
			useThings: () => undefined,
			useGrouping: () => undefined,
			useFacts: (place: WorkspaceId | undefined) =>
				place === undefined
					? { kind: "loading" }
					: { kind: "ready", value: { kind: Project.name, name: names.get(place), makes: [] } },
		},
	} as unknown as RailModel;
	page.render(<LanesRail model={model} />);
	await waitFor(() => assert.equal(lanes().length, 3));
}

/** A document in the project, none elsewhere. */
const contentOf = (place: WorkspaceId) =>
	place === site ? [{ kind: "thing", workspace: site, thing: "plan", name: "Plan" }] : [];

/** The project's own other thing. */
const OWN = [
	{
		group: { key: "files", title: "Session defaults", icon: () => null },
		rows: [{ kind: "thing", workspace: site, thing: "defaults", name: "Site defaults" }],
	},
];

/** Pi's other things: a kind with several and one with one. */
const GLOBALS = [
	{
		group: { key: "tools", title: "Agent tools", icon: () => null },
		rows: [
			{ kind: "thing", workspace: pi, thing: "bash", name: "Bash" },
			{ kind: "thing", workspace: pi, thing: "read", name: "Read" },
		],
	},
	{
		group: { key: "files", title: "AGENTS.md files", icon: () => null },
		rows: [{ kind: "thing", workspace: pi, thing: "agents", name: "AGENTS.md files" }],
	},
];

const lanes = () =>
	[...document.querySelectorAll<HTMLElement>('[data-lane]:not([data-lane="loose"])')].map((lane) => lane.dataset.lane);
const lane = (place: string) => document.querySelector<HTMLElement>(`[data-lane="${place}"]`)!;
const rowsIn = (place: string) =>
	[...lane(place).querySelectorAll<HTMLElement>("[data-lanes-row]")].map((row) => row.dataset.lanesRow);
const press = (within: Element, name: RegExp) =>
	[...within.querySelectorAll<HTMLElement>("button")]
		.find((each) => name.test(each.getAttribute("aria-label") ?? each.textContent ?? ""))!
		.click();
const marksSet = () =>
	page.log.calls
		.map(({ args }) => args as { readonly row: string; readonly mark: string; readonly value: unknown })
		.filter(({ mark }) => mark !== undefined)
		.map(({ row, mark, value }) => [row, mark, value]);
const run = (id: string, row: Row) =>
	ACTIONS.find((each) => each.id === `skapator.lanes.${id}`)!.run(railRowOf(row), context, {
		open: () => {},
	} as never);

describe("the lanes", () => {
	afterEach(() => page.close(context));

	it("stand a project's sessions in its lane, its lead in the header, the filed ones behind folds", async () => {
		await railWith([]);
		await waitFor(() => assert.deepEqual(rowsIn(site), [next, busy]));
		assert.equal(lane(site).querySelector("[data-lane-title]")?.textContent, "Chief");
		assert.match(lane(site).textContent, /@garden-site/);
		assert.match(lane(site).textContent, /1 working/);
		assert.doesNotMatch(lane(site).textContent, /idle/);
		assert.match(lane(site).textContent, /Snoozed 1.*Settled 1/);
		assert.match(lane(site).textContent, /lyrics/);
		assert.deepEqual(rowsIn("loose"), [loose]);
		press(lane(site), /^Settled/);
		await waitFor(() => assert.deepEqual(rowsIn(site), [next, busy, done]));
	});

	it("show a project's documents in its lane, and Pi Roam's own tree not at all", async () => {
		await railWith([]);
		assert.equal(lane(site).querySelector("[data-lanes-content]")?.textContent, "Plan");
		assert.equal(document.querySelectorAll("[data-lanes-content]").length, 1);
		assert.doesNotMatch(document.body.textContent, /the tree|All places|Agent tools/);
	});

	it("show Pi's other things under Global while all things are on", async () => {
		await railWith([], "all");
		const globals = document.querySelector<HTMLElement>("[data-lanes-globals]")!;
		assert.match(globals.textContent ?? "", /Agent tools 2/);
		assert.match(globals.textContent ?? "", /AGENTS\.md files/);
		assert.match(globals.textContent ?? "", /Global/);
		press(globals, /^Agent tools/);
		await waitFor(() => assert.match(globals.textContent ?? "", /Bash.*Read/));
		press(globals, /^Disabled 1/);
		await waitFor(() => assert.match(globals.textContent ?? "", /Old skill/));
	});

	it("list a project's own things in its lane, and no project or session a second time", async () => {
		await railWith([], "all");
		assert.equal(lane(site).querySelector("[data-lanes-things]")?.textContent, "Site defaults");
		assert.doesNotMatch(document.body.textContent, /the tree|All places/);
		assert.equal(document.body.textContent.match(/Loose/g)?.length, 1);
	});

	it("fold quiet projects at first, and keep the person's own fold", async () => {
		await railWith([]);
		assert.deepEqual(lanes(), [site, tools, quiet]);
		assert.deepEqual(rowsIn(tools), []);
		const tile = (place: string) => lane(place).querySelector("button[aria-expanded]")?.textContent;
		assert.equal(tile(tools), "T");
		press(lane(tools), /^Unfold/);
		await waitFor(() => assert.deepEqual(rowsIn(tools), [old]));
		press(lane(site), /^Fold/);
		await waitFor(() => assert.deepEqual(rowsIn(site), []));
		assert.match(lane(site).textContent, /1 working/);
		assert.equal(tile(site), "C");
	});

	it("put a session that asks something first, its lane too, and say so while it is folded", async () => {
		await railWith([asking(old)]);
		await waitFor(() => assert.deepEqual(lanes(), [tools, site, quiet]));
		await waitFor(() => assert.deepEqual(rowsIn(tools), [old]));
		assert.match(lane(tools).textContent, /needs you.*Which player\?/);
		press(lane(tools), /^Fold/);
		await waitFor(() => assert.deepEqual(rowsIn(tools), []));
		assert.match(lane(tools).textContent, /1 needs you/);
	});

	it("wake a snoozed session that asks something, and store its return once", async () => {
		await railWith([asking(asleep)]);
		await waitFor(() => assert.deepEqual(rowsIn(site), [asleep, next, busy]));
		await waitFor(() => assert.equal(marksSet().length, 3));
		assert.deepEqual(marksSet()[0], [asleep, Filed.name, "returned"]);
	});

	it("settle from the row's button, which a working session doesn't have", async () => {
		await railWith([]);
		await waitFor(() => assert.deepEqual(rowsIn(site), [next, busy]));
		const names = (row: string) =>
			[...document.querySelectorAll(`[data-lanes-row="${row}"] button`)].map((each) =>
				each.getAttribute("aria-label"),
			);
		assert.deepEqual(names(busy), ["Snooze Lyrics"]);
		await waitFor(() => assert.ok(heldMarks()));
		press(document.querySelector(`[data-lanes-row="${next}"]`)!, /^Settle/);
		await waitFor(() => assert.deepEqual(marksSet().at(-1), [next, Lead.name, false]));
		assert.deepEqual(marksSet()[0], [next, Filed.name, "settled"]);
	});

	it("make another session the lead in the old one's place, and none outside a project", async () => {
		await railWith([]);
		await waitFor(() => assert.ok(heldMarks()));
		const row = (id: WorkspaceId, parent: WorkspaceId, marks: Row["marks"] = {}) =>
			({
				row: id,
				parent,
				kind: SessionWorkspace.name,
				name: "x",
				touchedAt: 1,
				attention: "none",
				summary: null,
				marks,
			}) as unknown as Row;
		await run("make-lead", row(next, site));
		assert.deepEqual(marksSet(), [
			[next, Lead.name, true],
			[chief, Lead.name, false],
		]);
		const make = ACTIONS.find(({ id }) => id === "skapator.lanes.make-lead")!;
		assert.equal(make.appliesTo?.(railRowOf(row(loose, pi))), false);
		assert.equal(make.appliesTo?.(railRowOf(row(chief, site, { [Lead.name]: true }))), false);
	});
});

it("puts a snoozed lead behind the fold, its project back in the header", () => {
	const lead = {
		row: chief,
		parent: site,
		kind: SessionWorkspace.name,
		name: "Chief",
		touchedAt: 100,
		attention: "none",
		summary: null,
		marks: { [Lead.name]: true, [Filed.name]: "snoozed", [FiledAt.name]: 200, [SnoozedUntil.name]: NOW + 1000 },
	} as unknown as Row;
	const { lanes: made } = lanesOf([lead], [], pi, new Map(), NOW);
	assert.equal(made[0]?.lead, undefined);
	assert.deepEqual(made[0]?.snoozed, [lead]);
	assert.equal(made[0]?.active, false);
});

it("takes a tile's letter past signs, and an emoji whole", () => {
	assert.equal(initial("garage"), "G");
	assert.equal(initial("@ultimate"), "U");
	assert.equal(initial("🇬🇷 site"), "🇬🇷");
	assert.equal(initial(""), "·");
});
