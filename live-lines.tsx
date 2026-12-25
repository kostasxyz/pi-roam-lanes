// What a working session does now: its main agent's step, and its subagents at work or failed. Mounted for working
// sessions only, so the others' agents aren't followed.
import { sessionOf } from "@earendil-works/pi-roam/v1";
import { ROOT_MAIN, type RunState, type SessionSummary } from "@earendil-works/pi-roam/v1/sessions";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { useSessionAgent } from "@earendil-works/pi-roam/v1/web/sessions";
import type { Row } from "./lanes.ts";
import { messages } from "./messages.ts";
import styles from "./session-row.module.css";

const READ = ["conversations", "subagents"] as const;
const SHOWN = 3;

export function LiveLines({ row, asks }: { readonly row: Row; readonly asks: boolean }) {
	const { t } = useMessages(messages);
	const step = useStep();
	const agent = useSessionAgent(sessionOf(row.row), READ);
	if (agent.kind !== "ready") return asks ? null : <p className={styles.detail}>{t("working")}</p>;
	const { conversations, subagents } = agent.held.data;
	// Cast: the things layer checks a session's summary against its kind's own, `SessionSummary`.
	const main = (row.summary as SessionSummary | null)?.main ?? ROOT_MAIN;
	const run = conversations.rows.find(({ conversation }) => conversation === main)?.run;
	const others = subagents.rows.filter(
		(each) => each.conversation !== main && (each.run.kind === "busy" || each.run.kind === "failed"),
	);
	return (
		<>
			{asks ? null : <p className={styles.detail}>{step(run)}</p>}
			{others.slice(0, SHOWN).map((each) => (
				<p
					className={styles.agent}
					data-status={each.run.kind === "failed" ? "failed" : "idle"}
					key={each.conversation}
				>
					<span className={styles.agentName}>{each.name}</span>
					<span className={styles.agentStep}>{step(each.run)}</span>
				</p>
			))}
			{others.length > SHOWN ? <p className={styles.agent}>{t("moreAgents", others.length - SHOWN)}</p> : null}
		</>
	);
}

/** A run's step in words. */
function useStep(): (run: RunState | undefined) => string {
	const { t } = useMessages(messages);
	return (run) => {
		if (run?.kind === "failed") return t("failed");
		const step = run?.kind === "busy" ? run.work?.step : undefined;
		if (step?.kind === "tools") return t("running", [...new Set(step.names)].join(", "));
		return t(step?.kind ?? "working");
	};
}
