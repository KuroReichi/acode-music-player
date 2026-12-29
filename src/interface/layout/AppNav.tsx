import React from "react";
import { css } from "@kuro/css";
import { usePage } from "src/context";
import Icon from "@kuro/icon";

export default function AppNav(): React.JSX.Element {
	const { activePageIndex, setActivePageIndex, pages } = usePage();

	return (
		<footer
			className={css({
				display: "flex",
				flex: "0 0 60px",
				height: "60px",
				minHeight: "60px",
				maxHeight: "60px",
				boxSizing: "border-box",
				flexDirection: "row",
				justifyContent: "space-around",
				alignItems: "center",
				background: "rgba(0, 0, 0, 0.225)",
				borderTopWidth: "1px",
				borderTopStyle: "solid",
				borderTopColor: "rgba(255, 255, 255, 0.08)"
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
						flex: "1 1 auto",
						height: "calc(36px + 24px)",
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
						size="1.5rem"
					/>
				</button>
			))}
		</footer>
	);
}
