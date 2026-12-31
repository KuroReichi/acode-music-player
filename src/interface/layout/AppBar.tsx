import React from "react";
import { createPortal as Portal } from "react-dom";
import { useFloatingPlayer } from "src/context";
import { FloatingPlayer } from "src/interface/windows/FloatingPlayer";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";

export default function AppBar(): React.JSX.Element {
	const [floatingOpen, setFloatingOpen] = useFloatingPlayer();
	const [footerHeight, setFooterHeight] = React.useState<number | null>(null);

	React.useLayoutEffect(() => {
		let target: HTMLElement | null = null;
		let resizeObserver: ResizeObserver | null = null;

		const updateHeight = () => {
			if (!target) return;
			const height = target.getBoundingClientRect().height;
			if (height > 0) {
				setFooterHeight((current) =>
					current !== null && Math.abs(current - height) <= 0.01 ? current : height
				);
			}
		};

		const observeReference = () => {
			const nextTarget = document.querySelector<HTMLElement>(
				"#sidebar > .apps > .user-icon-container"
			);
			if (nextTarget === target) {
				updateHeight();
				return;
			}

			resizeObserver?.disconnect();
			target = nextTarget;
			if (!target) return;

			updateHeight();
			if (typeof ResizeObserver !== "undefined") {
				resizeObserver = new ResizeObserver(updateHeight);
				resizeObserver.observe(target);
			}
		};

		const sidebar = document.querySelector("#sidebar") ?? document.body;
		const mutationObserver = new MutationObserver(observeReference);
		mutationObserver.observe(sidebar, { childList: true, subtree: true });
		window.addEventListener("resize", observeReference);
		observeReference();

		return () => {
			mutationObserver.disconnect();
			resizeObserver?.disconnect();
			window.removeEventListener("resize", observeReference);
		};
	}, []);

	return (
		<>
			<header
				className={css({
					display: "flex",
					flexDirection: "row",
					maxHeight: footerHeight === null ? "61px" : `${footerHeight - 31}px`,
					flexWrap: "nowrap",
					justifyContent: "space-between",
					alignItems: "center",
					gap: "12px",
					padding: "8px",
					background: "var(--secondary-color)",
					borderBottom: "1.6px solid var(--border-color)",
					"& > div:first-of-type": {
						display: "flex",
						flex: "1 1 auto",
						flexDirection: "row",
						alignItems: "center",
						gap: "12px",
						minWidth: 0,
						"> svg": { flexShrink: 0, color: "var(--active-color)" },
						"> div": {
							display: "flex",
							flex: "1 1 auto",
							flexDirection: "column",
							minWidth: 0,
							"> span": {
								display: "block",
								width: "100%",
								overflow: "hidden",
								whiteSpace: "nowrap",
								textOverflow: "ellipsis"
							},
							"> span:first-of-type": { fontSize: "inherit" },
							"> span:last-of-type": {
								fontSize: "10.56px",
								color: "var(--text-color)",
								opacity: 0.6
							}
						}
					},
					"& > div:last-of-type": {
						display: "flex",
						flex: "0 0 auto",
						alignItems: "center",
						"> button": {
							display: "grid",
							placeItems: "center",
							width: "28px",
							height: "28px",
							padding: 0,
							background: "var(--button-background-color)",
							color: "var(--button-text-color)",
							border: "1px solid var(--border-color)",
							borderRadius: "6px"
						}
					}
				})}>
				<div>
					<Icon
						name="books_movies_and_music"
						size="20px"
					/>
					<div>
						<span>Music Player</span>
						<span>Your comfortable workspace.</span>
					</div>
				</div>
				<div>
					<button
						type="button"
						aria-label={floatingOpen ? "Close Floating Player" : "Open Floating Player"}
						aria-pressed={floatingOpen}
						onClick={() => setFloatingOpen((current) => !current)}>
						<Icon name="pip" />
					</button>
				</div>
			</header>
			{floatingOpen &&
				typeof document !== "undefined" &&
				Portal(
					<FloatingPlayer
						open
						onClose={() => setFloatingOpen(false)}
					/>,
					document.body
				)}
		</>
	);
}
