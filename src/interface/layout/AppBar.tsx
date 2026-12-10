import React from "react";
import { css } from "@kuro/css";
import Icons from "src/interface/icons";

export default (): React.JSX.Element => {
	return (
		<header
			className={css({
				display: "flex",
				flexDirection: "row",
				justifyContent: "space-between",
				alignItems: "center",
				padding: "0.75rem",
				gap: "1rem",
				background: "var(--secondary-color)",
				borderBottom: "0.1rem solid var(--border-color)",
				overflow: "scroll",
				"> div": {
					display: "flex",
					flexDirection: "row",
					justifyContent: "center",
					alignItems: "center",
					gap: "0.5rem",
					"> div": {
						display: "flex",
						flexDirection: "column",
						justifyContent: "space-between",
						flexWrap: "nowrap",
						"span": {
							overflow: "hidden",
							whiteSpace: "nowrap",
							textOverflow: "ellipsis"
						},
						"> :last-child": {
							fontSize: "0.8rem",
							color: "var(--text-color)",
							opacity: 0.6
						}
					},
					"> button": {
						WebkitTapHighlightColor: "transparent",
						display: "flex",
						background: "var(--button-background-color)",
						flexDirection: "row",
						flexWrap: "nowrap",
						justifyContent: "center",
						alignItems: "center",
						gap: "0.5rem",
						color: "var(--button-text-color)",
						padding: "0.25rem 0.5rem",
						border: "0.1rem solid var(--border-color)",
						borderRadius: "0.5rem",
						transitionProperty: "background, color, scale",
						transitionDuration: "0.1s",
						transitionTimingFunction: "ease-in-out",
						"&:active": {
							background: "var(--button-active-color)",
							scale: 0.98
						},
						"span": {
							width: "90%",
							overflow: "hidden",
							whiteSpace: "nowrap",
							textOverflow: "ellipsis"
						}
					}
				}
			})}>
			<div>
				<Icons.Brand />
				<div>
					<span>Music Player</span>
					<span>Your comfortable workspace.</span>
				</div>
			</div>
			<div>
				<button aria-label="Open Floating Player">
					<Icons.FloatingPlayer />
				</button>
			</div>
		</header>
	);
};
