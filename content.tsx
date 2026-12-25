// What a place holds besides sessions: its documents, boards and the like, those things with a view of their own that
// the rail's own tree shows on top of a level. The foot's things switch hides them here as there.
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type RailModel, type RailRow, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import styles from "./lanes.module.css";

const NONE: readonly RailRow[] = [];

/** The rows of `place`'s content; `path`: Pi down to it. */
export function useContent(model: RailModel, place: WorkspaceId, path: readonly WorkspaceId[]): readonly RailRow[] {
	const things = model.things(place, path, model.source.useThings(place), model.source.useGrouping());
	return model.thingsShown !== "none" && things.kind === "ready" ? things.content : NONE;
}

export function Content({ model, rows }: { readonly model: RailModel; readonly rows: readonly RailRow[] }) {
	if (rows.length === 0) return null;
	return (
		<ul className={styles.list} data-lanes-content="">
			{rows.map((row) => (
				<li key={row.kind === "thing" ? row.thing : row.workspace}>
					<RailRowView model={model} row={row} />
				</li>
			))}
		</ul>
	);
}
