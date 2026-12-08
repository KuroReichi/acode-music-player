import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import plugin from "../plugin.json";
import SidebarApp from "src/interface/components/SidebarApp";

interface SidebarAppsApi {
	add(
		icon: string,
		id: string,
		title: string,
		initFunction: (container: HTMLElement) => void,
		prepend: boolean,
		onSelected: (container: HTMLElement) => void
	): void;
	remove(id: string): void;
}

if (window.acode) {
	const sidebarApps = acode.require("sidebarapps") as SidebarAppsApi;
	const sidebarRoots = new Map<HTMLElement, Root>();
	const stylesheetId = `${plugin.id}-styles`;
	acode.setPluginInit(plugin.id, (baseUrl) => {
		const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
		const stylesheetLink = document.createElement("link");
		stylesheetLink.id = stylesheetId;
		stylesheetLink.rel = "stylesheet";
		stylesheetLink.href = normalizedBaseUrl + "main.css";
		document.head.append(stylesheetLink);
		acode.addIcon("kuro-music-pkg", normalizedBaseUrl + "icon.png");
		sidebarApps.add(
			"kuro-music-pkg",
			plugin.id,
			plugin.name,
			(container) => {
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
		sidebarRoots.clear();
		sidebarApps.remove(plugin.id);
		document.getElementById(stylesheetId)?.remove();
	});
}
