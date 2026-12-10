import React from "react";
import { css } from "@kuro/css";
import { usePage } from "src/context";

export default function AppContent(): React.JSX.Element {
	const { activePage } = usePage();
	const ActivePage = activePage.component;

	return (
		<main
			className={css({
				display: "flex",
				flexDirection: "column",
				flex: "1 1 auto"
			})}>
			<ActivePage />
		</main>
	);
}
