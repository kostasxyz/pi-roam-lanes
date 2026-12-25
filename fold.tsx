// A line folding what is below it, its chevron where a lane's dots stand, and More below a list with pages left.
import { Button } from "@earendil-works/elanor-react";
import { bool, nullable } from "@earendil-works/pi-roam/v1";
import { ChevronRightIcon, ErrorLine, useAction, useMessages, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import type { ComponentType, ReactNode } from "react";
import styles from "./lanes.module.css";
import { messages } from "./messages.ts";
import type { More } from "./use-lanes.ts";
import { lanesWeb } from "./web-plugin.ts";

/** The person's folds, kept on this device; `null`: as it starts. */
const Folds = lanesWeb.pageSlot<boolean | null>("fold", {
	initial: null,
	stored: { version: 1, schema: nullable(bool()) },
});

/** Whether fold `slot` is open (`starts` until the person decides), and its change. */
export function useFold(slot: string, starts: boolean): readonly [boolean, (open: boolean) => void] {
	const [chosen, choose] = usePageSlot(Folds, slot);
	return [chosen ?? starts, choose];
}

export function Fold({
	name,
	slot,
	count,
	end,
	more,
	Icon,
	children,
}: {
	readonly name: string;
	readonly slot: string;
	readonly count?: number;
	/** What its line ends with. */
	readonly end?: ReactNode;
	readonly more?: More | undefined;
	/** Its icon, for a fold among rows with icons: it reads as one of them, its count and chevron at its end. */
	readonly Icon?: ComponentType;
	readonly children: ReactNode;
}) {
	const [open, setOpen] = useFold(slot, false);
	const counted = count === undefined ? null : `${count}${more === undefined ? "" : "+"}`;
	const chevron = (
		<span aria-hidden className={styles.chevron}>
			<ChevronRightIcon />
		</span>
	);
	return (
		<div className={styles.fold} data-lanes-fold={slot.split(" ").at(-1)}>
			<Button
				aria-expanded={open}
				className={Icon === undefined ? styles.foldLine : `${styles.foldLine} ${styles.thingLine}`}
				hierarchy="tertiary"
				onClick={() => setOpen(!open)}
			>
				{Icon === undefined ? (
					chevron
				) : (
					<span aria-hidden className={styles.thingIcon}>
						<Icon />
					</span>
				)}
				<span className={styles.name}>
					{name}
					{count === undefined ? null : " "}
					{Icon === undefined ? counted : null}
				</span>
				{end}
				{Icon === undefined ? null : (
					<span className={styles.thingEnd}>
						{counted}
						{chevron}
					</span>
				)}
			</Button>
			{open ? Icon === undefined ? children : <div className={styles.nested}>{children}</div> : null}
			{open && more !== undefined ? <MoreButton more={more} /> : null}
		</div>
	);
}

export function MoreButton({ more }: { readonly more: More }) {
	const { t } = useMessages(messages);
	const action = useAction();
	return (
		<>
			<Button className={styles.more} hierarchy="tertiary" onClick={() => void action.run(more)}>
				{t("more")}
			</Button>
			<ErrorLine text={action.error} />
		</>
	);
}
