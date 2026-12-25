// The start screen at a place. It has no public link: `~new/<place>` is the coding app's own address for it.
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useLinks } from "@earendil-works/pi-roam/v1/web";
import { useCallback } from "react";

export function useStart(root: WorkspaceId): (place: WorkspaceId) => void {
	const links = useLinks();
	return useCallback(
		(place) => links.open({ kind: "workspace", workspace: root }, { kind: "piece", piece: ["~new", place] }),
		[links, root],
	);
}
