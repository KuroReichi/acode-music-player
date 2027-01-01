import { css } from "@kuro/css";

const floatingPlayerWindowClass = css`
	position: fixed !important;
	z-index: 200 !important;
	font-size: 12px !important;
	line-height: 1.25 !important;
	display: flex !important;
	flex-direction: column !important;
	width: min(292px, calc(100vw - 24px)) !important;

	@media (orientation: landscape) {
		width: min(360px, calc(100vw - 24px)) !important;
	}
	min-height: 98px !important;
	padding: 8.8px !important;
	gap: 7.2px !important;
	box-sizing: border-box !important;
	overflow: hidden !important;
	isolation: isolate !important;
	border: 1px solid rgba(255, 255, 255, 0.13) !important;
	border-radius: 16px !important;
	background: transparent !important;
	color: #f5f7fb !important;
	box-shadow: 0 12px 34px rgba(0, 0, 0, 0.38) !important;
	backdrop-filter: blur(12px) !important;
	-webkit-backdrop-filter: blur(12px) !important;
	user-select: none !important;
	-webkit-user-select: none !important;
	transform-origin: var(--floating-player-transform-origin, left center) !important;

	&[data-dragging="true"] header,
	&[data-dragging="true"] .bubble {
		cursor: grabbing !important;
	}

	transition:
		width 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		height 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		min-height 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		padding 340ms ease,
		border-radius 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		box-shadow 260ms ease,
		transform 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15) !important;

	&[data-minimized="true"] {
		width: 54px !important;
		height: 54px !important;
		min-height: 54px !important;
		padding: 0 !important;
		gap: 0 !important;
		border-radius: 44% 56% 39% 61% / 58% 42% 58% 42% !important;
		box-shadow:
			inset 0 2px 4px rgba(255, 255, 255, 0.2),
			inset 0 -5px 10px rgba(0, 0, 0, 0.32),
			0 9px 24px rgba(0, 0, 0, 0.42) !important;
	}

	&[data-motion="minimize"] {
		animation: floating-player-slime-minimize 380ms cubic-bezier(0.2, 0.85, 0.25, 1.2) both;
	}

	&[data-motion="restore"] {
		animation: floating-player-slime-restore 420ms cubic-bezier(0.2, 0.85, 0.25, 1.2) both;
	}

	&[data-minimized="true"]::after {
		position: absolute;
		z-index: 2;
		top: 8px;
		left: 12px;
		width: 19px;
		height: 10px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.25);
		filter: blur(2px);
		pointer-events: none;
		content: "";
	}

	@keyframes floating-player-slime-minimize {
		0% {
			translate: var(--floating-player-offset-x, 0px) 0;
			transform: scale(1);
		}
		34% {
			transform: scale(0.82, 1.12);
		}
		63% {
			transform: scale(1.08, 0.9);
		}
		82% {
			transform: scale(0.96, 1.03);
		}
		100% {
			translate: 0 0;
			transform: scale(0.18, 0.72);
		}
	}

	@keyframes floating-player-slime-restore {
		0% {
			translate: var(--floating-player-offset-x, 0px) 0;
			transform: scale(0.18, 0.72);
		}
		36% {
			transform: scale(1.06, 0.94);
		}
		62% {
			transform: scale(0.98, 1.03);
		}
		82% {
			transform: scale(1.01, 0.99);
		}
		100% {
			translate: 0 0;
			transform: scale(1);
		}
	}
`;

const floatingPlayerBackdropClass = css`
	position: absolute !important;
	z-index: 0 !important;
	inset: -10px !important;
	overflow: hidden !important;
	pointer-events: none !important;

	& img {
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		object-fit: cover !important;
		filter: blur(12px) brightness(0.52) saturate(0.96) !important;
		transform: scale(1.12) !important;
		transition:
			filter 320ms ease,
			transform 420ms ease !important;
	}

	&[data-has-artwork="false"] {
		background:
			radial-gradient(circle at 20% 0%, rgba(65, 112, 190, 0.17), transparent 55%),
			linear-gradient(145deg, #202630, #101317) !important;
	}

	&[data-minimized="true"] img {
		filter: blur(0) brightness(0.78) saturate(0.9) !important;
		transform: scale(1) !important;
	}
`;

const floatingPlayerShadeClass = css`
	position: absolute !important;
	z-index: 1 !important;
	inset: 0 !important;
	background: linear-gradient(135deg, rgba(5, 8, 13, 0.34), rgba(7, 10, 15, 0.28)) !important;
	pointer-events: none !important;

	&[data-minimized="true"] {
		background: linear-gradient(145deg, rgba(4, 7, 12, 0.2), rgba(4, 7, 12, 0.42)) !important;
	}
`;

const floatingPlayerContentClass = css`
	position: relative !important;
	z-index: 2 !important;
	display: flex !important;
	width: 100% !important;
	flex-direction: column !important;
	gap: 7.2px !important;
	opacity: 1 !important;
	transform: scale(1) !important;
	transform-origin: center center !important;
	transition:
		opacity 150ms ease,
		transform 240ms ease,
		visibility 150ms ease !important;

	&[data-minimized="true"] {
		position: absolute !important;
		visibility: hidden !important;
		opacity: 0 !important;
		pointer-events: none !important;
		transform: scale(0.82) !important;
	}
`;

const floatingPlayerHeaderClass = css`
	display: flex !important;
	box-sizing: border-box !important;
	flex: 0 0 40px !important;
	width: calc(100% + 17.6px) !important;
	height: 40px !important;
	min-height: 40px !important;
	max-height: 40px !important;
	font-size: inherit !important;
	line-height: 16px !important;
	align-items: center !important;
	justify-content: space-between !important;
	gap: 8px !important;
	margin: -8.8px -8.8px 0 !important;
	padding: 5px 7px 5px 9px !important;
	border-bottom: 1px solid rgba(255, 255, 255, 0.09) !important;
	border-radius: 15.2px 15.2px 0 0 !important;
	background: rgba(0, 0, 0, 0.46) !important;
	cursor: grab !important;
	touch-action: none !important;
	backdrop-filter: blur(8px) !important;
	-webkit-backdrop-filter: blur(8px) !important;

	&:active {
		cursor: grabbing !important;
	}
`;

const floatingPlayerBrandClass = css`
	display: flex !important;
	min-width: 0 !important;
	align-items: center !important;
	gap: 8.64px !important;
	color: rgba(255, 255, 255, 0.96) !important;
	font-size: 9.36px !important;
	font-weight: 650 !important;
	letter-spacing: 0.4px !important;
`;

const floatingPlayerWaveClass = css`
	display: block !important;
	width: 24.64px !important;
	height: 17.44px !important;
	flex: 0 0 auto !important;
	overflow: visible !important;

	& rect {
		fill: currentColor !important;
		transform-box: fill-box !important;
		transform-origin: center !important;
		animation: floating-player-wave 720ms ease-in-out infinite alternate !important;
	}

	& rect:nth-child(1) {
		animation-delay: -0.14s !important;
	}
	& rect:nth-child(2) {
		animation-delay: -0.42s !important;
	}
	& rect:nth-child(3) {
		animation-delay: -0.27s !important;
	}
	& rect:nth-child(4) {
		animation-delay: -0.56s !important;
	}
	&[data-playing="false"] rect {
		animation-play-state: paused !important;
	}

	@keyframes floating-player-wave {
		from {
			transform: scaleY(0.35);
			opacity: 0.68;
		}
		to {
			transform: scaleY(1.1);
			opacity: 1;
		}
	}
`;

const floatingPlayerActionsClass = css`
	display: flex !important;
	flex: 0 0 auto !important;
	align-items: center !important;
	gap: 0.8px !important;
`;

const floatingPlayerButtonClass = css`
	position: relative !important;
	display: grid !important;
	width: 29.6px !important;
	height: 29.6px !important;
	flex: 0 0 auto !important;
	place-items: center !important;
	overflow: hidden !important;
	margin: 0 !important;
	padding: 0 !important;
	appearance: none !important;
	-webkit-appearance: none !important;
	border: 0 !important;
	border-radius: 50% !important;
	outline: none !important;
	background: transparent !important;
	color: rgba(255, 255, 255, 0.94) !important;
	box-shadow: none !important;
	font: inherit !important;
	line-height: 1 !important;
	cursor: pointer !important;
	-webkit-tap-highlight-color: transparent !important;

	&::before {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: rgba(255, 255, 255, 0.24);
		opacity: 0;
		transform: scale(0.18);
		pointer-events: none;
		content: "";
	}

	&:active::before {
		animation: floating-player-ripple 360ms ease-out;
	}

	&:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.08) !important;
	}

	&:focus-visible {
		outline: 2px solid rgba(135, 184, 255, 0.9) !important;
		outline-offset: -2px !important;
	}

	&:disabled {
		opacity: 0.35 !important;
		cursor: not-allowed !important;
	}

	& svg {
		position: relative !important;
		z-index: 1 !important;
		display: block !important;
		width: 16px !important;
		height: 16px !important;
		color: inherit !important;
		pointer-events: none !important;
	}

	@keyframes floating-player-ripple {
		0% {
			opacity: 0.3;
			transform: scale(0.18);
		}
		100% {
			opacity: 0;
			transform: scale(1.4);
		}
	}
`;

const floatingPlayerTrackClass = css`
	display: flex !important;
	min-width: 0 !important;
	align-items: center !important;
	gap: 7.2px !important;
`;

const floatingPlayerArtworkClass = css`
	display: grid !important;
	width: 38.4px !important;
	height: 38.4px !important;
	flex: 0 0 38.4px !important;
	place-items: center !important;
	overflow: hidden !important;
	border: 1px solid rgba(255, 255, 255, 0.12) !important;
	border-radius: 9.92px !important;
	background: rgba(78, 119, 184, 0.25) !important;

	& img {
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		object-fit: cover !important;
	}
`;

const floatingPlayerMetadataClass = css`
	display: flex !important;
	min-width: 0 !important;
	flex: 1 1 auto !important;
	flex-direction: column !important;
	gap: 2.56px !important;

	& span {
		display: block !important;
		width: 100% !important;
		overflow: hidden !important;
		white-space: nowrap !important;
		text-overflow: ellipsis !important;
	}

	& span:first-child {
		font-size: 8.76px !important;
		font-weight: 650 !important;
		color: rgba(255, 255, 255, 0.96) !important;
	}

	& span:last-child {
		font-size: 7.68px !important;
		color: rgba(255, 255, 255, 0.68) !important;
	}
`;

const floatingPlayerTransportClass = css`
	display: flex !important;
	flex: 0 0 auto !important;
	align-items: center !important;
	gap: 0 !important;
`;

const floatingPlayerProgressClass = css`
	display: block !important;
	width: 100% !important;
	height: 2px !important;
	flex: 0 0 2px !important;
	overflow: hidden !important;
	border-radius: 99px !important;
	background: rgba(255, 255, 255, 0.2) !important;

	& span {
		display: block !important;
		height: 100% !important;
		border-radius: inherit !important;
		background: var(--active-color) !important;
		box-shadow: 0 0 7px rgba(79, 146, 245, 0.46) !important;
		transition: width 120ms linear !important;
	}
`;

const floatingPlayerBubbleClass = css`
	position: absolute !important;
	z-index: 3 !important;
	inset: 0 !important;
	display: grid !important;
	width: 100% !important;
	height: 100% !important;
	place-items: center !important;
	margin: 0 !important;
	padding: 0 !important;
	appearance: none !important;
	-webkit-appearance: none !important;
	border: 0 !important;
	border-radius: inherit !important;
	background: transparent !important;
	color: #fff !important;
	opacity: 0 !important;
	transform: scale(0.52) !important;
	pointer-events: none !important;
	transition:
		opacity 180ms ease,
		transform 320ms cubic-bezier(0.2, 0.85, 0.25, 1.2) !important;
	-webkit-tap-highlight-color: transparent !important;
	cursor: grab !important;
	touch-action: none !important;
	user-select: none !important;
	-webkit-user-select: none !important;

	& svg {
		display: block !important;
		width: 23.2px !important;
		height: 17.6px !important;
		filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.65)) !important;
	}

	&[data-minimized="true"] {
		opacity: 1 !important;
		transform: scale(1) !important;
		pointer-events: auto !important;
	}

	&:focus-visible {
		outline: 2px solid #fff !important;
		outline-offset: -5px !important;
	}
`;

export default {
	window: floatingPlayerWindowClass,
	backdrop: floatingPlayerBackdropClass,
	shade: floatingPlayerShadeClass,
	content: floatingPlayerContentClass,
	header: floatingPlayerHeaderClass,
	brand: floatingPlayerBrandClass,
	wave: floatingPlayerWaveClass,
	actions: floatingPlayerActionsClass,
	button: floatingPlayerButtonClass,
	track: floatingPlayerTrackClass,
	artwork: floatingPlayerArtworkClass,
	metadata: floatingPlayerMetadataClass,
	transport: floatingPlayerTransportClass,
	progress: floatingPlayerProgressClass,
	bubble: floatingPlayerBubbleClass
};
