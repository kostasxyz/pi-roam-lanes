// The coding app's rail as lanes: Search and New, a lane per project, the sessions in none, what other plugins add,
// the Archive and, while the foot's switch asks for all things, Pi's others under Global. Pi Roam's own tree would list
// it all again, so it is left out. Replacing `RailView` replaces its "+ New" as well, so that is drawn here too.
import { Heading, IconButton, Stack } from "@earendil-works/elanor-react";
import type { KindName, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	AddThing,
	ErrorLine,
	Menu,
	MoreHorizIcon,
	NotAvailable,
	useMessages,
	useMessageText,
} from "@earendil-works/pi-roam/v1/web";
import type { CodingRailSection, RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { useMemo, useState } from "react";
import { Archive } from "./archive.tsx";
import { MoreButton } from "./fold.tsx";
import { LabelSheet } from "./label-sheet.tsx";
import { LaneView, LooseLane } from "./lane.tsx";
import styles from "./lanes.module.css";
import { useLastProject } from "./last-project.ts";
import { useMarksForMenus } from "./marks-held.ts";
import { messages } from "./messages.ts";
import { SnoozeSheet } from "./snooze-sheet.tsx";
import { useStart } from "./start.ts";
import { GlobalThings } from "./things.tsx";
import { useLanes } from "./use-lanes.ts";

/** The built-in sections the lanes stand for: a pin is in its lane, and all the tree lists is in one or under Global. */
const PINNED = "pi.coding.pinned-section";
const TREE = "pi.coding.places";

export function LanesRail({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const { root, sections } = model;
	const [first, ...others] = sections
		.filter(({ slot }) => slot === "header")
		.map(({ part, component: Section }) => <Section key={part} model={model} root={root} />);
	const body = sections.filter(({ slot, part }) => slot === "body" && part !== PINNED && part !== TREE);
	useMarksForMenus();
	return (
		<nav aria-label={t("rail")} className={styles.rail} data-coding-rail={root}>
			<Stack align="stretch" className={styles.actions} data-coding-rail-actions="" direction="row">
				{first}
				<New model={model} />
				{others}
			</Stack>
			<div className={styles.browse} data-coding-browse="">
				<Lanes model={model} />
				{body.map((section) => (
					<Body key={section.part} model={model} section={section} />
				))}
				<div className={styles.end}>
					<Archive root={root} />
					{model.thingsShown === "all" ? <GlobalThings model={model} /> : null}
				</div>
			</div>
			<SnoozeSheet />
			<LabelSheet />
		</nav>
	);
}

function Lanes({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const { lanes, loose, error, unavailable, ready, more, ...shared } = useLanes(model.root);
	if (unavailable) return <NotAvailable />;
	const none = lanes.length === 0 && loose.at === 0 && loose.snoozed.length + loose.settled.length === 0;
	return (
		<>
			<ErrorLine text={error} />
			<div className={styles.lanes} data-coding-places={model.root}>
				{lanes.map((lane) => (
					<LaneView {...shared} key={lane.place} lane={lane} model={model} />
				))}
			</div>
			{ready && none ? <p className={styles.note}>{t("empty")}</p> : null}
			<LooseLane {...shared} lane={loose} model={model} />
			{more === undefined ? null : <MoreButton more={more} />}
		</>
	);
}

/** A body section as the built-in rail draws it. */
function Body({ section, model }: { readonly section: CodingRailSection; readonly model: RailModel }) {
	const text = useMessageText();
	const { part, title, component: Section } = section;
	return (
		<section className={styles.section} data-coding-section={part}>
			{title === undefined ? null : (
				<Heading className={styles.sectionTitle} level={3} size={6}>
					{text(title)}
				</Heading>
			)}
			<Section model={model} root={model.root} />
		</section>
	);
}

/** What the add sheet opens on: the whole list, or one kind's form. */
type Adding = { readonly start?: { readonly kind: KindName } };

/**
 * "+": the start screen, at the project of the person's last session or else at the root; where neither makes
 * sessions, the add sheet. Its ⋯ makes a project or anything else.
 */
function New({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const { root } = model;
	const answer = model.source.useFacts(root);
	const facts = answer.kind === "ready" ? answer.value : undefined;
	const last = useLastProject(root);
	const lastAnswer = model.source.useFacts(last);
	const lastFacts = lastAnswer.kind === "ready" ? lastAnswer.value : undefined;
	const [adding, setAdding] = useState<Adding>();
	const start = useStart(root);
	const instead = useMemo(
		() => new Map<KindName, (place: WorkspaceId) => void>([[SessionWorkspace.name, start]]),
		[start],
	);
	if (!model.offersAny(facts)) return null;
	const startsAt = lastFacts?.makes.includes(SessionWorkspace.name)
		? last
		: facts?.makes.includes(SessionWorkspace.name)
			? root
			: undefined;
	return (
		<Stack align="center" className={styles.new} direction="row">
			<Menu.Root>
				<Menu.Trigger
					render={
						<IconButton
							aria-label={t("newMore")}
							className={styles.newMore}
							density="compact"
							hierarchy="tertiary"
						/>
					}
				>
					<MoreHorizIcon />
				</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner align="end" sideOffset={4}>
						<Menu.Popup>
							{facts?.makes.includes(Project.name) ? (
								<Menu.Item
									closeOnClick
									icon={<AddIcon />}
									onClick={() => setAdding({ start: { kind: Project.name } })}
								>
									{t("newProject")}
								</Menu.Item>
							) : null}
							<Menu.Item closeOnClick icon={<AddIcon />} onClick={() => setAdding({})}>
								{t("newAny")}
							</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			<IconButton
				aria-label={t("new")}
				data-coding-new=""
				density="compact"
				hierarchy="tertiary"
				onClick={() => (startsAt === undefined ? setAdding({}) : start(startsAt))}
			>
				<AddIcon />
			</IconButton>
			{adding === undefined ? null : (
				<AddThing
					{...adding}
					instead={instead}
					onAdded={() => setAdding(undefined)}
					onClose={() => setAdding(undefined)}
					opens
					workspace={root}
				/>
			)}
		</Stack>
	);
}
