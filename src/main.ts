import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import plugin from "../plugin.json";
import SidebarApp from "src/interface/SidebarApp";
import { cleanupStyles } from "@kuro/css";
import { css } from "@kuro/css";
import { audioAssetCache } from "src/media/AudioAssetCache";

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
						font: "12px/1.5 system-ui, sans-serif",
						minHeight: 0,
						minWidth: 0,
						overflow: "hidden"
					})
				);
				if (window.PointerEvent) {
					container.addEventListener("touchstart", stopHostSidebarSwipeForQueueDrag, {
						passive: true
					});
				}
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
		for (const [container, root] of sidebarRoots) {
			container.removeEventListener("touchstart", stopHostSidebarSwipeForQueueDrag);
			root.unmount();
		}
		audioAssetCache.clear();
		cleanupStyles();
		sidebarRoots.clear();
		sidebarApps.remove(plugin.id);
	});
}

function stopHostSidebarSwipeForQueueDrag(event: TouchEvent): void {
	const target = event.target;
	if (!(target instanceof Element) || !target.closest("[data-queue-drag-handle]")) return;
	event.stopPropagation();
}
