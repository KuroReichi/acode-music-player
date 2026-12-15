import React from "react";
import { css } from "@kuro/css";
import { usePage } from "src/context";

export default function AppContent(): React.JSX.Element {
	const { activePageIndex, registeredPages } = usePage();

	return (
		<main
			className={
				css({
					display: "flex",
					flexDirection: "column",
					flex: "1 1 0%",
					minHeight: 0,
					minWidth: 0,
					maxHeight: "100%",
					overflowX: "hidden",
					overflowY: "auto",
					overscrollBehavior: "contain",
					"& > *": { flex: "1 1 0%", minHeight: 0, minWidth: 0 }
				}) + " scroll"
			}>
			{registeredPages.map((page) => {
				const Page = page.component;
				const isActive = page.index === activePageIndex;

				return (
					<div
						key={page.index}
						hidden={!isActive}
						aria-hidden={!isActive}
						className={css({
							display: isActive ? "flex" : "none",
							flexDirection: "column",
							minHeight: 0,
							minWidth: 0,
							width: "100%",
							"& > *": {
								flex: "1 1 auto",
								minHeight: 0,
								minWidth: 0,
								width: "100%"
							}
						})}>
						<Page />
					</div>
				);
			})}
		</main>
	);
}
