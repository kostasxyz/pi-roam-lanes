// A place's other things, the ones with no view of their own (settings, tools, providers), while the sidebar's foot
// shows all things: Pi's under the Global label, a project's in its lane. One thing stands as its row, a kind's several
// behind a fold, the disabled ones behind one of their own, where they can be enabled again. What a project inherits is
// left out: it is under Global already.
import { thingsMessages, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ErrorLine, useMessages, VisibilityOffIcon } from "@earendil-works/pi-roam/v1/web";
import { type LevelThings, type RailModel, type RailRow, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { Fold } from "./fold.tsx";
import styles from "./lanes.module.css";
import { messages } from "./messages.ts";

type Ready = Extract<LevelThings, { readonly kind: "ready" }>;

export function GlobalThings({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(thingsMessages);
	const things = useThings(model, model.root, model.rootPath);
	if (things.kind === "ready" && things.here.length + things.hidden.length === 0) return null;
	return (
		<section aria-label={t("root")} className={styles.globals} data-lanes-globals="">
			<div className={styles.globalLabel}>{t("root")}</div>
			<Things model={model} place={model.root} things={things} />
		</section>
	);
}

/** A project's other things; `path`: Pi down to it. */
export function PlaceThings({
	model,
	place,
	path,
}: {
	readonly model: RailModel;
	readonly place: WorkspaceId;
	readonly path: readonly WorkspaceId[];
}) {
	return <Things model={model} place={place} things={useThings(model, place, path)} />;
}

function useThings(model: RailModel, place: WorkspaceId, path: readonly WorkspaceId[]): LevelThings {
	return model.things(place, path, model.source.useThings(place), model.source.useGrouping());
}

function Things({
	model,
	place,
	things,
}: {
	readonly model: RailModel;
	readonly place: WorkspaceId;
	readonly things: LevelThings;
}) {
	const { t } = useMessages(messages);
	if (things.kind === "loading") return null;
	if (things.kind === "failed") return <ErrorLine text={things.error} />;
	return (
		<div data-lanes-things={place}>
			{things.here.map((group) => (
				<Group group={group} key={group.group.key} model={model} place={place} />
			))}
			{things.hidden.length === 0 ? null : (
				<Fold
					count={things.hidden.length}
					Icon={VisibilityOffIcon}
					name={t("disabled")}
					slot={`${model.root} ${place} disabled`}
				>
					<Rows model={model} rows={things.hidden} />
				</Fold>
			)}
		</div>
	);
}

function Group({
	model,
	place,
	group: { group, rows },
}: {
	readonly model: RailModel;
	readonly place: WorkspaceId;
	readonly group: Ready["here"][number];
}) {
	if (rows.length === 1) return <Rows model={model} rows={rows} />;
	return (
		<Fold
			count={rows.length}
			Icon={group.icon}
			name={group.title}
			slot={`${model.root} ${place} things ${group.key}`}
		>
			<Rows model={model} rows={rows} />
		</Fold>
	);
}

function Rows({ model, rows }: { readonly model: RailModel; readonly rows: readonly RailRow[] }) {
	return (
		<ul className={styles.list}>
			{rows.map((row) => (
				<li key={row.kind === "thing" ? row.thing : row.workspace}>
					<RailRowView model={model} row={row} />
				</li>
			))}
		</ul>
	);
}
