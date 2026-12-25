// The sessions with a request the person can answer now, read again whenever their request inbox changes.
import { type RequestId, RequestInbox, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import type { Waiting } from "./grouping.ts";

/** The sessions waiting on the person: when each last asked, and what. */
export type Asked = { readonly waiting: Waiting; readonly words: ReadonlyMap<WorkspaceId, string> };

const NONE: Asked = { waiting: new Map(), words: new Map() };
const PAGE = 100;

export function useWaiting(): Asked {
	const hold = useHeld(RequestInbox, {}, ["revision"]);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const revision = held?.data.revision;
	const { overlap } = useAction(held);
	const [waiting, setWaiting] = useState(NONE);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new revision is what asks for a new read
	useEffect(() => {
		if (held === undefined) return;
		let current = true;
		void overlap(async (ctx) => {
			const sessions = new Map<WorkspaceId, number>();
			const words = new Map<WorkspaceId, string>();
			let after: RequestId | undefined;
			do {
				const page = await held.plain.actionablePage(
					{ limit: PAGE, ...(after === undefined ? {} : { after }) },
					ctx,
				);
				for (const { conversation, workspace, raisedAt, description } of page.rows) {
					const session = (conversation?.session ?? workspace) as WorkspaceId;
					if (raisedAt < (sessions.get(session) ?? 0)) continue;
					sessions.set(session, raisedAt);
					words.set(session, description);
				}
				after = page.next;
			} while (after !== undefined && current);
			return { waiting: sessions, words };
		}).then((read) => {
			if (current && read.kind === "done") setWaiting(read.value);
		});
		return () => {
			current = false;
		};
	}, [held, revision, overlap]);
	return waiting;
}
