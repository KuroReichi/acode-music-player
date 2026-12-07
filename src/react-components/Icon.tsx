import type { ReactNode } from "react";
import type { IconName, IconProps } from "src/types/MusicPlayer";

const iconPaths: Record<IconName, ReactNode> = {
	music: (
		<>
			<path d="M9 18V5l12-2v13" />
			<circle
				cx="6"
				cy="18"
				r="3"
			/>
			<circle
				cx="18"
				cy="16"
				r="3"
			/>
		</>
	),
	play: (
		<path
			d="m8 5 12 7-12 7V5Z"
			fill="currentColor"
			stroke="none"
		/>
	),
	pause: (
		<>
			<path
				d="M8 5h3v14H8z"
				fill="currentColor"
				stroke="none"
			/>
			<path
				d="M15 5h3v14h-3z"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
	previous: (
		<>
			<path d="M6 5v14" />
			<path
				d="m19 5-10 7 10 7V5Z"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
	next: (
		<>
			<path d="M18 5v14" />
			<path
				d="m5 5 10 7-10 7V5Z"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
	popout: (
		<>
			<path d="M14 4h6v6" />
			<path d="m20 4-9 9" />
			<path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
		</>
	),
	close: (
		<>
			<path d="m6 6 12 12" />
			<path d="M18 6 6 18" />
		</>
	)
};

export default function Icon({ name, size = 18 }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true">
			{iconPaths[name]}
		</svg>
	);
}
