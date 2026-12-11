import React from "react";
import { css } from "@kuro/css";
import type { PageRegistration } from "src/types/PageDefinition";
import Icon from "@kuro/icon";

export default (): PageRegistration => {
	return {
		page: {
			index: 2,
			label: "Settings",
			icon: "settings",
			component: () => {
				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							flex: "1 1 100%",
							minWidth: 0,
							minHeight: 0,
							color: "var(--primary-text-color)",
							overflowX: "hidden",
							overflowY: "scroll",
							overscrollBehavior: "contain",
							gap: "0.75rem",
							alignItems: "flex-start",
							boxSizing: "border-box",
							padding: "1rem",
							"> *": { width: "100%" }
						})}>
						<h2>
							<Icon name="settings" />
							Settings
						</h2>
					</div>
				);
			}
		}
	};
};
// test