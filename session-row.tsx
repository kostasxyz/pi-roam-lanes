// A session on its lane's line: its dot and name, then its label, pull requests, state and time, then what it asks or
// does. Under a pointer Snooze and Settle take the time's place.
//
// The first line is Pi Roam's own `RailRowView`, so opening, renaming, dragging, the right-click menu and the focus
// after a move stay the coding app's; `session-row.module.css` stretches its link over the whole row and hides the
// end it draws (its time and, with a pointer, its ⋯).
import { Button } from "@earendil-works/elanor-react";
import { type Context, sessionOf } from "@earendil-works/pi-roam/v1";
import { ErrorLine, KeepIcon, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { reasonOf, TimeAgo } from "@earendil-works/pi-roam/v1/web/sessions";
import { type CSSProperties, memo, useMemo } from "react";
import { askAfterMenu } from "./asking.ts";
import { Label, Pinned } from "./contract.ts";
import { giveBack, settle, snooze } from "./filing.ts";
import { filingOf } from "./grouping.ts";
import { hue, type Row, type Status } from "./lanes.ts";
import { LiveLines } from "./live-lines.tsx";
import { heldMarks } from "./marks-held.ts";
import { messages } from "./messages.ts";
import { endOf, wakeLabel } from "./presets.ts";
import { PullLinks } from "./pull-links.tsx";
import { railRowOf } from "./rail-rows.ts";
import styles from "./session-row.module.css";
import { language } from "./snooze-choices.ts";
import { SnoozeMenu } from "./snooze-menu.tsx";

/** One row, made again only when what it shows changes. */
export const SessionRow = memo(function SessionRow({
	model,
	row,
	status,
	ask,
	filed,
}: {
	readonly model: RailModel;
	readonly row: Row;
	readonly status: Status;
	/** What it asks the person. */
	readonly ask: string | undefined;
	/** The fold it is behind, if any. */
	readonly filed: "snoozed" | "settled" | undefined;
}) {
	const { t } = useMessages(messages);
	const railRow = useMemo(() => railRowOf(row), [row]);
	const action = useAction();
	const run = (work: (ctx: Context) => Promise<void>) => void action.run(work);
	const label = row.marks[Label.name];
	// A failure's reason is a code or a line of words.
	const reason = status === "failed" ? reasonOf(row)?.replaceAll("_", " ") : undefined;
	return (
		<li>
			<div className={styles.row} data-lanes-row={row.row} data-status={status}>
				<span aria-hidden className={styles.dot} />
				<div className={styles.main}>
					<RailRowView model={model} row={railRow} />
				</div>
				<div className={styles.about}>
					{typeof label === "string" && label !== "" ? (
						<span className={styles.chip} style={{ "--chip-hue": hue(label) } as CSSProperties} title={label}>
							{label}
						</span>
					) : null}
					<PullLinks session={sessionOf(row.row)} />
					{status === "idle" ? null : <span className={styles.word}>{t(status)}</span>}
					<span className={styles.end}>
						{row.marks[Pinned.name] === true ? (
							<span aria-label={t("isPinned")} className={styles.pin} role="img" title={t("isPinned")}>
								<KeepIcon />
							</span>
						) : null}
						{filed === "snoozed" ? <Wakes row={row} /> : <TimeAgo at={row.touchedAt} />}
					</span>
					<span className={styles.quick}>
						<Quick busy={action.pending} filed={filed} row={row} run={run} />
					</span>
				</div>
				{ask !== undefined ? (
					<p className={styles.detail} title={ask}>
						{ask}
					</p>
				) : reason !== undefined ? (
					<p className={styles.detail} title={reason}>
						{reason}
					</p>
				) : null}
				{row.attention === "working" ? <LiveLines asks={ask !== undefined} row={row} /> : null}
			</div>
			<ErrorLine text={action.error} />
		</li>
	);
});

function Wakes({ row }: { readonly row: Row }) {
	const { t } = useMessages(messages);
	const at = wakeLabel(filingOf(row).until, Date.now(), language());
	return <span title={at === undefined ? t("wakesNever") : t("wakesAt", at)}>{at}</span>;
}

/** The buttons under a pointer: Snooze and Settle, or the way back from either. Settle waits for a run to end. */
function Quick({
	row,
	filed,
	busy,
	run,
}: {
	readonly row: Row;
	readonly filed: "snoozed" | "settled" | undefined;
	readonly busy: boolean;
	readonly run: (work: (ctx: Context) => Promise<void>) => void;
}) {
	const { t } = useMessages(messages);
	const session = row.row;
	const failed = row.attention === "failed";
	if (filed !== undefined)
		return (
			<Button
				className={styles.button}
				density="compact"
				disabled={busy}
				hierarchy="tertiary"
				onClick={() => run((ctx) => giveBack(heldMarks(), session, Date.now(), ctx))}
			>
				{t(filed === "snoozed" ? "wake" : "unsettle")}
			</Button>
		);
	return (
		<>
			<SnoozeMenu
				busy={busy}
				choose={(time) => run((ctx) => snooze(heldMarks(), session, failed, endOf(time, Date.now()), ctx))}
				className={styles.button}
				custom={() => askAfterMenu({ session, name: row.name, failed, custom: true })}
				name={row.name}
			/>
			{row.attention === "working" ? null : (
				<Button
					aria-label={t("settleNow", row.name)}
					className={styles.button}
					density="compact"
					disabled={busy}
					hierarchy="tertiary"
					onClick={() => run((ctx) => settle(heldMarks(), session, row, ctx))}
				>
					{t("settle")}
				</Button>
			)}
		</>
	);
}
