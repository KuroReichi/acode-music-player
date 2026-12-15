import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import plugin from "../plugin.json";
import SidebarApp from "src/interface/SidebarApp";
import { cleanupStyles } from "@kuro/css";
import { css } from "@kuro/css";

if (window.acode) {
	const sidebarApps = acode.require("sidebarapps") as Acode.SidebarApps;
	const sidebarRoots = new Map<HTMLElement, Root>();
	acode.setPluginInit(plugin.id, (baseUrl) => {
		const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
		acode.addIcon("kuro-music-sidebar", normalizedBaseUrl + "assets/sidebar-icon.svg", {
			monochrome: true
		});
		sidebarApps.add(
			"kuro-music-sidebar",
			plugin.id,
			plugin.name,
			(container) => {
				container.classList.add(
					css({
						display: "flex",
						flexDirection: "column",
						flex: "1 1 auto",
						height: "100%",
						maxHeight: "100%",
						minHeight: 0,
						minWidth: 0,
						overflow: "hidden"
					})
				);
				const existingRoot = sidebarRoots.get(container);
				const root = existingRoot ?? createRoot(container);
				if (!existingRoot) sidebarRoots.set(container, root);
				root.render(createElement(SidebarApp));
			},
			false,
			() => undefined
		);
	});
	acode.setPluginUnmount(plugin.id, () => {
		for (const root of sidebarRoots.values()) {
			root.unmount();
		}
		cleanupStyles();
		sidebarRoots.clear();
		sidebarApps.remove(plugin.id);
	});
}
