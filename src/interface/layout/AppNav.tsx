import React from "react";
import { css } from "@kuro/css";
import { usePage } from "src/context";
import Icon from "@kuro/icon";

export default function AppNav(): React.JSX.Element {
	const { activePageIndex, setActivePageIndex, pages } = usePage();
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
		<footer
			className={css({
				display: "flex",
				flex: footerHeight === null ? "0 0 auto" : `0 0 ${footerHeight}px`,
				height: footerHeight === null ? "auto" : `${footerHeight}px`,
				minHeight: footerHeight === null ? 0 : `${footerHeight}px`,
				maxHeight: footerHeight === null ? "61px" : `${footerHeight}px`,
				boxSizing: "border-box",
				flexDirection: "row",
				justifyContent: "flex-start",
				alignItems: "center",
				overflowX: "auto",
				overflowY: "hidden",
				overscrollBehaviorX: "contain",
				scrollbarWidth: "none",
				"&::-webkit-scrollbar": { display: "none" },
				background: "rgba(0, 0, 0, 0.225)",
				borderTopWidth: "1px",
				borderTopStyle: "solid",
				borderTopColor: "rgba(255, 255, 255, 0.08)"
			})}>
			<div
				className={css({
					display: "flex",
					flex: "0 0 auto",
					flexDirection: "row",
					alignItems: "stretch",
					justifyContent: "space-around",
					width: "max-content",
					minWidth: "100%",
					height: "100%",
					minHeight: 0
				})}>
				{pages.map((page) => (
					<button
						key={page.index}
						type="button"
						aria-label={page.label}
						aria-current={page.index === activePageIndex ? "page" : undefined}
						onClick={() => setActivePageIndex(page.index)}
						className={css({
							display: "flex",
							flex: "0 0 3.5rem",
							width: "3.5rem",
							minWidth: "3.5rem",
							height: "100%",
							maxHeight: "100%",
							minHeight: 0,
							boxSizing: "border-box",
							justifyContent: "center",
							alignItems: "center",
							border: "none",
							borderRadius: "0.5rem",
							background: "transparent",
							color:
								page.index === activePageIndex
									? "var(--active-color)"
									: "var(--text-color)"
						})}>
						<Icon
							name={page.icon}
							size="1.27rem"
						/>
					</button>
				))}
			</div>
		</footer>
	);
}
