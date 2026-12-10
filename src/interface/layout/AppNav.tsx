import React from "react";
import { css } from "@kuro/css";
import { usePage } from "src/context";

export default function AppNav(): React.JSX.Element {
	const { activePageIndex, setActivePageIndex, pages } = usePage();

	return (
		<footer
			className={css({
				display: "flex",
				flexDirection: "row",
				justifyContent: "space-around",
				alignItems: "center",
				gap: "1rem",
				padding: "1.45rem",
				background: "var(--secondary-color)",
				borderTop: "0.1rem solid var(--border-color)"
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
						justifyContent: "center",
						alignItems: "center",
						padding: "0.375rem",
						border: "none",
						borderRadius: "0.5rem",
						background: "transparent",
						color:
							page.index === activePageIndex
								? "var(--active-color)"
								: "var(--text-color)"
					})}>
					{page.icon}
				</button>
			))}
		</footer>
	);
}
