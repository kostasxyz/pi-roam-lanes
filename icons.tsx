// Icons Pi Roam has none for, drawn as its own are: the text's colour, the size of their box.
import type { ReactNode } from "react";

const icon = (paths: ReactNode) =>
	function Icon() {
		return (
			<svg
				aria-hidden="true"
				fill="none"
				height="1em"
				stroke="currentColor"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth="1.8"
				viewBox="0 0 24 24"
				width="1em"
			>
				{paths}
			</svg>
		);
	};

export const PullIcon = icon(
	<>
		<circle cx="6" cy="5.5" r="2.5" />
		<circle cx="18" cy="18.5" r="2.5" />
		<path d="M6 8v13M6 9c0 6 4 9.5 9.5 9.5" />
	</>,
);

export const ClockIcon = icon(
	<>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	</>,
);

export const FlagIcon = icon(<path d="M6 21V4h11l-2 4 2 4H6" />);

export const LabelIcon = icon(
	<>
		<path d="M4 4h8l8 8-8 8-8-8z" />
		<path d="M8.5 8.5h.01" />
	</>,
);
