// A project's lane: its header, then its sessions on a line, the snoozed and settled ones behind folds. Folded, it
// keeps its monogram and name, with what needs the person still said.
//
// The header's name is Pi Roam's own `RailRowView` of the project, or of the session leading it, so opening, renaming,
// dragging and the right-click menu stay the coding app's; `lanes.module.css` hides that row's fold and end.
import { IconButton } from "@earendil-works/elanor-react";
import type { EpochMs } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { AddIcon, useLinks, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { TimeAgo } from "@earendil-works/pi-roam/v1/web/sessions";
import { useMemo } from "react";
import { Content, useContent } from "./content.tsx";
import { Fold, useFold } from "./fold.tsx";
import { filingOf, type Waiting } from "./grouping.ts";
import styles from "./lanes.module.css";
import { initial, type Lane, type Row, STATUSES, type Status, statusOf } from "./lanes.ts";
import { messages } from "./messages.ts";
import { wakeLabel } from "./presets.ts";
import { railRowOf } from "./rail-rows.ts";
import { SessionRow } from "./session-row.tsx";
import { language } from "./snooze-choices.ts";
import { useStart } from "./start.ts";
import { PlaceThings } from "./things.tsx";
import type { More } from "./use-lanes.ts";

export type LaneProps = {
	readonly model: RailModel;
	readonly lane: Lane;
	readonly waiting: Waiting;
	/** What each waiting session asks. */
	readonly words: ReadonlyMap<Row["row"], string>;
	readonly moreSettled: More | undefined;
};

export function LaneView(props: LaneProps) {
	const { t } = useMessages(messages);
	const { model, lane, waiting } = props;
	const { place, project, lead, top } = lane;
	const answer = model.source.useFacts(place);
	const facts = answer.kind === "ready" ? answer.value : undefined;
	// A project the address reached opens, so the session on show is in sight; one without any stays a bar.
	const holds = lane.rows.length + lane.snoozed.length + lane.settled.length > 0 || lead !== undefined;
	const reached = model.state.useOpening(place) === "path" && holds;
	const [open, setOpen] = useFold(`${model.root} ${place}`, lane.active || reached);
	const start = useStart(model.root);
	const name = project?.name ?? facts?.name ?? "";
	const title = lead ?? project;
	return (
		<section aria-label={name} className={styles.lane} data-lane={place} data-open={open ? "" : undefined}>
			<div className={styles.header} data-status={top}>
				<button
					aria-expanded={open}
					aria-label={t(open ? "fold" : "unfold", name)}
					className={styles.tile}
					onClick={() => setOpen(!open)}
					type="button"
				>
					<span aria-hidden className={styles.letter}>
						{initial(title?.name ?? name)}
					</span>
				</button>
				<div className={styles.heading}>
					{title === undefined ? <PlaceLink name={name} place={place} /> : <Title model={model} row={title} />}
					{lead === undefined || !open ? null : <PlaceLink name={`@${name}`} place={place} quiet />}
				</div>
				<div className={styles.ends}>
					{open || top === "idle" ? (
						<TimeAgo at={lane.at as EpochMs} className={styles.folded} />
					) : (
						<Pressing lane={lane} />
					)}
					{facts?.makes.includes(SessionWorkspace.name) ? (
						<IconButton
							aria-label={t("newIn", name)}
							className={styles.add}
							density="compact"
							hierarchy="tertiary"
							onClick={() => start(place)}
						>
							<AddIcon />
						</IconButton>
					) : null}
				</div>
				{open ? <Counts lane={lane} waiting={waiting} /> : null}
			</div>
			{open ? (
				<>
					<LaneContent {...props} />
					<Sessions {...props} />
				</>
			) : null}
		</section>
	);
}

/** A project's content, read while its lane is open. */
function LaneContent({ model, lane: { place, project } }: LaneProps) {
	const { root, rootPath } = model;
	const between = project === undefined || project.parent === root ? [] : [project.parent];
	const path = [...rootPath, ...between, place];
	return (
		<>
			<Content model={model} rows={useContent(model, place, path)} />
			{model.thingsShown === "all" ? <PlaceThings model={model} path={path} place={place} /> : null}
		</>
	);
}

/** The sessions in no project: a heading without a tile, and no line, as nothing holds them together. */
export function LooseLane(props: LaneProps) {
	const { t } = useMessages(messages);
	const { model, lane } = props;
	const answer = model.source.useFacts(model.root);
	const start = useStart(model.root);
	const content = useContent(model, model.root, model.rootPath);
	if (lane.rows.length + lane.snoozed.length + lane.settled.length + content.length === 0) return null;
	return (
		<section aria-label={t("sessions")} className={styles.loose} data-lane="loose">
			<div className={styles.looseHeader}>
				<span className={styles.name}>{t("sessions")}</span>
				{answer.kind === "ready" && answer.value.makes.includes(SessionWorkspace.name) ? (
					<IconButton
						aria-label={t("newLoose")}
						density="compact"
						hierarchy="tertiary"
						onClick={() => start(model.root)}
					>
						<AddIcon />
					</IconButton>
				) : null}
			</div>
			<Content model={model} rows={content} />
			<Sessions {...props} />
		</section>
	);
}

function Title({ model, row }: { readonly model: RailModel; readonly row: Row }) {
	const railRow = useMemo(() => railRowOf(row), [row]);
	return (
		<div className={styles.title} data-lane-title={row.row}>
			<RailRowView model={model} row={railRow} />
		</div>
	);
}

/** A place by its name alone: one no list gives a row of, or the project beside its lead. */
function PlaceLink({
	place,
	name,
	quiet,
}: {
	readonly place: Row["row"];
	readonly name: string;
	readonly quiet?: true;
}) {
	const links = useLinks();
	return (
		<a
			className={quiet ? styles.handle : styles.placeLink}
			href={links.href({ kind: "workspace", workspace: place })}
		>
			{name}
		</a>
	);
}

/** What the lane's sessions are at: the lead's own state first, then the others counted; nothing while all is idle. */
function Counts({ lane: { lead, counts }, waiting }: { readonly lane: Lane; readonly waiting: Waiting }) {
	const { t } = useMessages(messages);
	const counted = STATUSES.filter((status) => status !== "idle" && counts[status] > 0).map((status) =>
		t("count", counts[status], t(status)),
	);
	const leadStatus = lead === undefined ? undefined : statusOf(lead, waiting);
	const words = leadStatus === undefined || leadStatus === "idle" ? counted : [t(leadStatus), ...counted];
	if (words.length === 0) return null;
	return <span className={styles.state}>{words.join(" · ")}</span>;
}

/** A folded lane's end: its most pressing state. */
function Pressing({ lane: { top, counts, lead } }: { readonly lane: Lane }) {
	const { t } = useMessages(messages);
	// The lead counts too: folded, its own state shows nowhere else.
	const count = Math.max(counts[top], lead === undefined ? 0 : 1);
	return (
		<span className={styles.folded} data-pressing={top}>
			<span aria-hidden className={styles.dot} />
			{t("count", count, t(top satisfies Status))}
		</span>
	);
}

function Sessions({ model, lane, waiting, words, moreSettled }: LaneProps) {
	const { t } = useMessages(messages);
	const { rows, snoozed, settled, place } = lane;
	const list = (each: readonly Row[], filed?: "snoozed" | "settled") => (
		<ul className={styles.list}>
			{each.map((row) => (
				<SessionRow
					ask={words.get(row.row)}
					filed={filed}
					key={row.row}
					model={model}
					row={row}
					status={statusOf(row, waiting)}
				/>
			))}
		</ul>
	);
	const slot = `${model.root} ${place}`;
	const [next] = snoozed;
	const [latest] = settled;
	return (
		<div className={styles.sessions}>
			{list(rows)}
			{next === undefined ? null : (
				<Fold
					count={snoozed.length}
					end={<span>{wakeLabel(filingOf(next).until, Date.now(), language())}</span>}
					name={t("snoozed")}
					slot={`${slot} snoozed`}
				>
					{list(snoozed, "snoozed")}
				</Fold>
			)}
			{latest === undefined ? null : (
				<Fold
					count={settled.length}
					end={<TimeAgo at={filingOf(latest).at as EpochMs} />}
					more={moreSettled}
					name={t("settled")}
					slot={`${slot} settled`}
				>
					{list(settled, "settled")}
				</Fold>
			)}
		</div>
	);
}
