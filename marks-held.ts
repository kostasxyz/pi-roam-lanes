// The person's marks, held by the rail for its menu items too: an item runs outside React with no way to hold an
// object, and the rail is mounted whenever one of its rows' menus is open.
import { MyMarks, type SelectionRow, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect } from "react";
import type { SetMark } from "./filing.ts";

const NO_READ = [] as const;

let held: SetMark | undefined;

/** Holds the marks for `heldMarks` while the calling component is mounted. */
export function useMarksForMenus(): void {
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	useEffect(() => {
		if (marks === undefined) return;
		const set: SetMark = (args, ctx) => marks.plain.set(args, ctx);
		held = set;
		return () => {
			if (held === set) held = undefined;
		};
	}, [marks]);
}

export function heldMarks(): SetMark {
	if (held === undefined) throw new Error("lanes: the marks aren't held");
	return held;
}

/** What a menu item needs to know of the rail besides its own row: its root, and the lanes' leads. */
type RailFacts = {
	readonly root: WorkspaceId | undefined;
	readonly leads: readonly Pick<SelectionRow<WorkspaceId>, "row" | "parent">[];
};

const NO_RAIL: RailFacts = { root: undefined, leads: [] };
let rail = NO_RAIL;

/** Tells the menu items `root` and `leads` while the calling component is mounted. */
export function useRailForMenus(root: WorkspaceId, leads: RailFacts["leads"]): void {
	useEffect(() => {
		const facts = { root, leads };
		rail = facts;
		return () => {
			if (rail === facts) rail = NO_RAIL;
		};
	}, [root, leads]);
}

export const heldRail = (): RailFacts => rail;
