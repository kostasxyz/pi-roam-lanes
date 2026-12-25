// "Label": the person's own word for a session, asked from its row's menu.
import { Button } from "@earendil-works/elanor-react";
import { MyMarks } from "@earendil-works/pi-roam/v1";
import { ErrorLine, RowSheet, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useId, useState } from "react";
import { ask, useAsking } from "./asking.ts";
import { LABEL_MAX } from "./contract.ts";
import { label } from "./filing.ts";
import { LabelIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import styles from "./snooze-sheet.module.css";

const NO_READ = [] as const;

export function LabelSheet() {
	const asking = useAsking();
	if (asking?.label === undefined) return null;
	return <Sheet key={asking.session} name={asking.name} now={asking.label} session={asking.session} />;
}

function Sheet({
	session,
	name,
	now,
}: {
	readonly session: Parameters<typeof label>[1];
	readonly name: string;
	readonly now: string;
}) {
	const { t } = useMessages(messages);
	const field = useId();
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(marks);
	const [words, setWords] = useState(now);
	const busy = marks === undefined || action.pending;
	const save = async (next: string, close: () => void) => {
		if (marks === undefined) return;
		const done = await action.run((ctx) => label((args, each) => marks.plain.set(args, each), session, next, ctx));
		if (done.kind === "done") close();
	};
	return (
		<RowSheet
			data={{ "data-lanes-label": session }}
			Icon={LabelIcon}
			line={t("labelLine")}
			onClose={() => ask(undefined)}
			title={name}
		>
			{({ close }) => (
				<form
					className={styles.own}
					onSubmit={(event) => {
						event.preventDefault();
						void save(words, close);
					}}
				>
					<label htmlFor={field}>{t("labelField")}</label>
					<input
						autoComplete="off"
						className={styles.field}
						id={field}
						maxLength={LABEL_MAX}
						onChange={(event) => setWords(event.currentTarget.value)}
						value={words}
					/>
					<div className={styles.buttons}>
						{now === "" ? null : (
							<Button disabled={busy} hierarchy="tertiary" onClick={() => void save("", close)} type="button">
								{t("remove")}
							</Button>
						)}
						<Button disabled={busy} type="submit">
							{t("save")}
						</Button>
					</div>
					<ErrorLine text={action.error ?? (hold.kind === "failed" ? hold.error : undefined)} />
				</form>
			)}
		</RowSheet>
	);
}
