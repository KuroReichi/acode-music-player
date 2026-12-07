import plugin from "../plugin.json";
import KuroMusicPlayer from "src/KuroMusicPlayer";
import sidebarIconClass from "src/SidebarIconClass";

if (window.acode) {
	const acodePlugin = new KuroMusicPlayer();
	acode.setPluginInit(plugin.id, async (baseUrl) => {
		const pluginBaseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
		acode.addIcon(sidebarIconClass, pluginBaseUrl + "icon.png");
		await acodePlugin.init();
	});
	acode.setPluginUnmount(plugin.id, () => {
		acodePlugin.destroy();
	});
}
