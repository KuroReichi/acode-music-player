import React from "react";
import { css } from "@kuro/css";
import { useOrientation, useMusicMedia } from "src/context";
import { Skeleton } from "components/Skeleton";
import { loremIpsum } from "lorem-ipsum";

import type { PageRegistration } from "src/types/PageDefinition";
import Icons from "src/interface/icons";
export default (): PageRegistration => {
	return {
		page: {
			index: 0,
			label: "Main",
			icon: <Icons.Main />,
			component: (): React.JSX.Element => {
				const [orientation] = useOrientation();
				const media = useMusicMedia();

				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							flex: "1 1 100%",
							minWidth: 0,
							minHeight: 0,
							overflowX: "hidden",
							overflowY: "scroll",
							overscrollBehavior: "contain",
							gap: "0.75rem",
							alignItems: "flex-start",
							boxSizing: "border-box",
							padding: "1rem",
							"> *": { width: "100%" }
						})}>
						<div
							className={css({
								aspectRatio: 1
							})}>
							<Skeleton
								slope={25}
								variant="rectangle"
							/>
						</div>
						<div
							className={css({
								display: "flex",
								flexDirection: "column",
								flexWrap: "nowrap",
								justifyContent: "center",
								color: "var(--primary-text-color)",
								"span": {
									display: "block",
									maxWidth: "80%",
									overflow: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis"
								},
								'[data-kuro="track-title"]': { fontSize: "1rem" },
								'[data-kuro="track-artist"]': {
									fontSize: "0.8rem",
									opacity: 0.7
								}
							})}>
							<span data-kuro="track-title">Untitled</span>
							<span data-kuro="track-artist">{loremIpsum({ "count": 2 })}</span>
						</div>
						<div
							className={css({
								display: "flex",
								flexDirection: "column",
								flexWrap: "nowrap",
								gap: "0.75rem",
								"input": {
									width: "100% !important",
									margin: "0 !important",
									padding: "0 !important",
									accentColor: "var(--active-color)",
									cursor: "pointer"
								}
							})}>
							<input type="range" />
							<div
								className={css({
									display: "flex",
									flexDirection: "row",
									flexWrap: "nowrap",
									"button": {
										WebkitAppearance: "none",
										appearance: "none",
										padding: "0.5rem",
										background: "none",
										border: "none",
										outline: "none",
										color: "var(--primary-text-color)",
										"svg": {
											width: "1.5rem"
										}
									}
								})}>
								<button aria-label="Test">
									<svg
										viewBox="0 0 20 20"
										xmlns="http://www.w3.org/2000/svg">
										<path
											fill="currentColor"
											d="M15 10.001c0 0.299-0.305 0.514-0.305 0.514l-8.561 5.303C5.51 16.227 5 15.924 5 15.149V4.852c0-0.777 0.51-1.078 1.135-0.67l8.561 5.305c-1e-3 0 0.304 0.215 0.304 0.514z"
										/>
									</svg>
								</button>
							</div>
						</div>
					</div>
				);
			}
		}
	};
};
