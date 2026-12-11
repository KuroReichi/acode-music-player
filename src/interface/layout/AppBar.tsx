import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";

export default (): React.JSX.Element => {
	return (
		<header
			className={css({
				display: "flex",
				flexDirection: "row",
				flexWrap: "nowrap",
				justifyContent: "space-between",
				alignItems: "center",
				gap: "0.75rem",
				padding: "0.75rem",
				background: "var(--secondary-color)",
				borderBottom: "0.1rem solid var(--border-color)",

				"& > div:first-of-type": {
					display: "flex",
					flex: "1 1 auto",
					flexDirection: "row",
					flexWrap: "nowrap",
					justifyContent: "flex-start",
					alignItems: "center",
					gap: "0.75rem",
					minWidth: 0,

					"> svg": {
						flexShrink: 0,
						color: "var(--active-color)"
					},

					"> div": {
						display: "flex",
						flex: "1 1 auto",
						flexDirection: "column",
						justifyContent: "center",
						alignItems: "flex-start",
						minWidth: 0,

						"> span": {
							display: "block",
							width: "100%",
							overflow: "hidden",
							whiteSpace: "nowrap",
							textOverflow: "ellipsis",

							"&:first-of-type": {
								fontSize: "1rem"
							},

							"&:last-of-type": {
								fontSize: "0.88rem",
								color: "var(--text-color)",
								opacity: 0.6
							}
						}
					}
				},

				"& > div:last-of-type": {
					display: "flex",
					flex: "0 0 auto",
					flexDirection: "row",
					justifyContent: "center",
					alignItems: "center",

					"> button": {
						WebkitTapHighlightColor: "transparent",
						display: "flex",
						flexDirection: "row",
						flexWrap: "nowrap",
						justifyContent: "center",
						alignItems: "center",
						gap: "0.5rem",
						padding: "0.25rem 0.5rem",
						background: "var(--button-background-color)",
						color: "var(--button-text-color)",
						border: "0.1rem solid var(--border-color)",
						borderRadius: "0.5rem",
						transition:
							"background 0.1s ease-in-out, color 0.1s ease-in-out, transform 0.1s ease-in-out",

						"&:active": {
							background: "var(--button-active-color)",
							transform: "scale(0.98)"
						},

						"> span": {
							maxWidth: "90%",
							overflow: "hidden",
							whiteSpace: "nowrap",
							textOverflow: "ellipsis"
						}
					}
				}
			})}>
			<div>
				<Icon name="books_movies_and_music" />
				<div>
					<span>Music Player</span>
					<span>Your comfortable workspace. </span>
				</div>
			</div>

			<div>
				<button aria-label="Open Floating Player">
					<Icon name="pip" />
				</button>
			</div>
		</header>
	);
};
