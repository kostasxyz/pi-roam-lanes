// The archived sessions and projects below the root, behind a fold and read while it is open. One can't be opened: a press restores
// it first. Plain text where its place gives no Move.
import { Button } from "@earendil-works/elanor-react";
import type { ArchivedRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	ArchiveIcon,
	ErrorLine,
	NotAvailable,
	useAction,
	useArchived,
	useLinks,
	useMessages,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { TimeAgo } from "@earendil-works/pi-roam/v1/web/sessions";
import { Fold, MoreButton } from "./fold.tsx";
import styles from "./lanes.module.css";
import { messages } from "./messages.ts";
import { moreOf, SCREEN } from "./use-lanes.ts";

const NO_READ = [] as const;

export function Archive({ root }: { readonly root: WorkspaceId }) {
	const { t } = useMessages(messages);
	return (
		<Fold Icon={ArchiveIcon} name={t("archived")} slot={`${root} archive`}>
			<Archived root={root} />
		</Fold>
	);
}

function Archived({ root }: { readonly root: WorkspaceId }) {
	const { t } = useMessages(messages);
	const list = useArchived(root, SCREEN);
	if (list.kind === "loading") return null;
	if (list.kind === "unavailable") return <NotAvailable />;
	if (list.kind === "failed") return <ErrorLine text={list.error} />;
	const { rows } = list;
	const more = moreOf(list);
	return (
		<>
			{rows.length === 0 && more === undefined ? <p className={styles.note}>{t("archivedEmpty")}</p> : null}
			<ul className={styles.list}>
				{rows.map((row) => (
					<ArchivedSession key={row.workspace} row={row} />
				))}
			</ul>
			{more === undefined ? null : <MoreButton more={more} />}
		</>
	);
}

function ArchivedSession({ row }: { readonly row: ArchivedRow }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const place = useWorkspace(row.parent, NO_READ);
	const held = place.kind === "ready" ? place.held : undefined;
	const action = useAction(held);
	const move = held?.can.move;
	const line = (
		<>
			<span className={styles.name}>{row.name}</span>
			<TimeAgo at={row.archivedAt} />
		</>
	);
	return (
		<li data-lanes-archived={row.workspace}>
			{move === undefined ? (
				<span className={styles.archived}>{line}</span>
			) : (
				<Button
					aria-label={t("restore", row.name)}
					className={styles.archived}
					hierarchy="tertiary"
					onClick={() =>
						void action.run(async (ctx) => {
							await move.archiveWorkspace({ workspace: row.workspace, archived: false }, ctx);
							links.open({ kind: "workspace", workspace: row.workspace });
						})
					}
					pending={action.pending}
				>
					{line}
				</Button>
			)}
			<ErrorLine text={action.error} />
		</li>
	);
}
