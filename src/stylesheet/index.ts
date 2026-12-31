import createEmotion from "@emotion/css/create-instance";
import plugin from "src/../plugin.json";

const emotion = createEmotion({
	key: plugin.id.replace(/[^a-z-]/g, "-")
});

export const { css, cx, injectGlobal, keyframes } = emotion;

export function cleanupStyles(): void {
	emotion.flush();
}
