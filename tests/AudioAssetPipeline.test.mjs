import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { flattenVisibleItems } from "../src/interface/components/LibraryTreeModel.ts";

async function readProjectSource(path) {
	return readFile(new URL("../" + path, import.meta.url), "utf8");
}

test("folder discovery does not stat or preload every audio file", async () => {
	const scanner = await readProjectSource("src/media/AudioScanner.ts");
	const library = await readProjectSource("src/database/MusicLibrary.ts");
	assert.doesNotMatch(scanner, /fileStatConcurrency|readFileFingerprint|\.stat\(\)/);
	assert.doesNotMatch(library, /scheduleLibraryPreload\(scanResult\.files\)/);
	assert.match(library, /buildLibraryTree\(url, scanResult\.directories, scanResult\.files\)/);
	assert.doesNotMatch(library, /countAudioFiles/);
});

test("Library tree preserves the original Acode file-tree structure", async () => {
	const source = await readProjectSource("src/interface/components/LibraryTree.tsx");
	assert.match(source, /isRootChild = false/);
	assert.match(source, /const indentGuideClass = css/);
	assert.match(source, /overflowY: "scroll"/);
	assert.ok(source.includes('".tile[data-root]":'));
	assert.ok(source.includes('"scroll folder-content file-tree"'));
	assert.ok(source.includes("items={item.children ?? []}"));
	assert.match(source, /clsx\(\s*"list collapsible"/);
	assert.ok(source.includes('className="tile light"'));
	assert.ok(source.includes("data-root"));
	assert.match(source, /onToggleFolder\(item\.url\)/);

	const route = await readProjectSource("src/interface/routes/MusicFolder.tsx");
	assert.match(route, /addFilesToQueue\(files\)/);
});

test("Library persistence uses IndexedDB and migrates the previous local storage value", async () => {
	const storage = await readProjectSource("src/database/MusicLibraryStorage.ts");
	const library = await readProjectSource("src/database/MusicLibrary.ts");
	const context = await readProjectSource("src/context/lib/MusicLibraryContext.ts");
	assert.match(storage, /indexedDB\.open/);
	assert.match(storage, /objectStore\(objectStoreName\)\.put/);
	assert.match(library, /readMusicLibrary\(\)/);
	assert.match(library, /legacyLibraryStorageKey/);
	assert.match(context, /musicLibrary\s*\.load\(\)/);
	assert.match(context, /publishLibraryItems\(items, libraryItemsRef, setLibraryItems\)/);
});

test("Queue preparation stores file references and creates Blob URLs only on playback", async () => {
	const source = await readProjectSource("src/media/AudioAssetCache.ts");
	const queueStart = source.indexOf("async prepareQueueAsset");
	const queueEnd = source.indexOf("async acquireQueueAsset", queueStart);
	const playbackStart = source.indexOf("async createPlaybackSource");
	const playbackEnd = source.indexOf("invalidateMetadataForFile", playbackStart);
	assert.ok(queueStart >= 0);
	assert.ok(queueEnd > queueStart);
	assert.ok(playbackStart > queueEnd);
	assert.ok(playbackEnd > playbackStart);

	const queueMethod = source.slice(queueStart, queueEnd);
	const playbackMethod = source.slice(playbackStart, playbackEnd);
	assert.doesNotMatch(queueMethod, /readAudioBytes|createAudioPlaybackSource|toInternalUrl/);
	assert.ok(playbackMethod.includes("await createAudioPlaybackSource"));
	assert.ok(playbackMethod.includes("acode.fsOperation(fileUrl).readFile()"));
	assert.doesNotMatch(source, /resolvePlaybackUrl|toInternalUrl/);
	assert.match(source, /generation !== this.#generation/);
	assert.match(source, /audioFileReads: this.#audioFileReads/);
	assert.match(source, /playbackEvictions: this.#playbackEvictions/);
	const helper = await readProjectSource("src/media/AudioPlaybackSource.ts");
	assert.ok(helper.includes("URL.createObjectURL"));
	assert.ok(helper.includes("URL.revokeObjectURL"));
});

test("concurrent folder requests share one scan and late listeners receive a snapshot", async () => {
	const source = await readProjectSource("src/media/AudioScanner.ts");
	const wrapperStart = source.indexOf("export default function scanAudioFolder");
	const internalStart = source.indexOf("async function scanAudioFolderInternal", wrapperStart);
	assert.ok(wrapperStart >= 0);
	assert.ok(internalStart > wrapperStart);

	const wrapper = source.slice(wrapperStart, internalStart);
	assert.ok(wrapper.includes("activeFolderScans.get(scanKey)"));
	assert.ok(wrapper.includes("return existingScan.promise"));
	assert.ok(wrapper.includes("activeFolderScans.set(scanKey, sharedScan)"));
	assert.ok(wrapper.includes("createScanProgressSnapshot(existingScan)"));
	assert.ok(wrapper.includes("queueScanProgressListener"));
});

test("expanding a folder preserves warm cache while explicit refresh invalidates it", async () => {
	const source = await readProjectSource("src/database/MusicLibrary.ts");
	const toggleStart = source.indexOf("async toggleFolder");
	const refreshStart = source.indexOf("async refreshFolder", toggleStart);
	assert.ok(toggleStart >= 0);
	assert.ok(refreshStart > toggleStart);

	const toggleMethod = source.slice(toggleStart, refreshStart);
	const refreshMethod = source.slice(refreshStart);

	assert.doesNotMatch(toggleMethod, /invalidateMetadataForFolder/);
	assert.match(refreshMethod, /invalidateMetadataForFolder/);
});

test("Floating Player uses compact artwork styling, paused waveform and sticky minimize mode", async () => {
	const source = await readProjectSource("src/interface/windows/FloatingPlayer.tsx");
	const styles = await readProjectSource("src/interface/windows/FloatingPlayerStyles.ts");
	assert.match(source, /useTracks\(\)/);
	assert.match(source, /tracks\.playPrevious/);
	assert.match(source, /tracks\.playNext/);
	assert.match(source, /tracks\.togglePlayback/);
	assert.match(source, /sessionStorage/);
	assert.match(source, /positionRef\.current/);
	assert.match(source, /acode\.require\("windowResize"\)/);
	assert.match(source, /windowResize\?\.on\("resize"/);
	assert.match(source, /windowResize\?\.off\("resize"/);
	assert.match(source, /import interact from "interactjs"/);
	assert.match(source, /interact\(element\)\.draggable/);
	assert.match(source, /interact\.modifiers\.restrictRect/);
	assert.match(source, /allowFrom:/);
	assert.match(source, /draggable\.unset\(\)/);
	assert.match(source, /start: \(\) => \{\s*setDragging\(true\);/);
	assert.match(source, /if \(minimized\) \{[\s\S]*bubblePositionRef\.current = nextBubble/);
	assert.match(source, /positionRef\.current = next;\s*setPosition\(next\);\s*\},/);
	assert.doesNotMatch(source, /window\.addEventListener\("pointermove"/);
	assert.match(styles, /filter: blur\(12px\) brightness\(0\.52\)/);
	assert.match(styles, /\[data-playing="false"\] rect/);
	assert.match(source, /MusicWave playing=\{tracks\.isPlaying\}/);
	assert.match(source, /data-playing=\{playing\}/);
	assert.match(source, /data-minimized=\{minimized\}/);
	assert.match(source, /aria-label="Minimize floating player"/);
	assert.match(source, /aria-label="Restore floating player"/);
	assert.match(source, /setMinimizedEdge\(/);
	assert.match(source, /writePosition\(positionRef\.current\)/);
	assert.match(styles, /floating-player-slime-minimize/);
	assert.match(styles, /floating-player-slime-restore/);
	assert.match(
		styles,
		/transform-origin: var\(--floating-player-transform-origin, left center\)/
	);
	assert.match(source, /"--floating-player-transform-origin":\s*minimizedEdge === "right"/);
	assert.match(source, /const bubbleLeft =\s*edge === "left"/);
	assert.match(source, /setMotionOffsetX\(bounds\.left - bubbleLeft\)/);
	assert.match(source, /const offsetX = bounds\.left - nextPosition\.x/);
	assert.match(styles, /--floating-player-offset-x/);
	assert.match(
		source,
		/const handleSelector = minimized \? `\.\$\{styles\.bubble\}` : `\.\$\{styles\.header\}`/
	);
	assert.match(source, /bubblePositionRef\.current\.x \+ event\.dx/);
	assert.match(source, /bubblePositionRef\.current\.y \+ event\.dy/);
	assert.match(source, /const dockedBubble =/);
	assert.match(source, /setPosition\(nextNormalPosition\)/);
	assert.match(source, /writePosition\(nextNormalPosition\)/);
	assert.match(source, /const edge: FloatingEdge/);
	assert.match(
		source,
		/ignoreFrom: minimized \? `button:not\(\.\$\{styles\.bubble\}\)` : "button"/
	);
	assert.match(styles, /touch-action: none !important;/);
	assert.match(styles, /cursor: grab !important;/);
	assert.match(styles, /0%\s*\{\s*translate:\s*var\(--floating-player-offset-x/);
	assert.match(styles, /100%\s*\{\s*translate:\s*0 0/);
	assert.match(styles, /background: transparent !important/);
	assert.match(styles, /brightness\(0\.52\)/);
	assert.match(styles, /background: rgba\(0, 0, 0, 0\.46\) !important/);
	assert.match(styles, /backdrop-filter: blur\(8px\) !important/);
	assert.match(source, /const bubbleLeft =\s*edge === "left"/);
	assert.match(source, /normalSize\.width - WINDOW_MARGIN/);
	assert.match(styles, /&\[data-minimized="true"\] \{\s*opacity: 1 !important/);
	assert.doesNotMatch(source, /page\.setActivePageIndex/);
	assert.doesNotMatch(source, /const maxX = Math\.max/);
	assert.doesNotMatch(source, /new Audio\(/);
});

test("Queue drag previews preserve queue-scoped styles without copying computed styles", async () => {
	const source = await readProjectSource("src/interface/components/QueueDrag.ts");
	assert.match(source, /element\.className = container\.className/);
	assert.match(source, /sourceRow\.cloneNode\(true\)/);
	assert.match(source, /pendingPointerY = event\.clientY/);
	assert.match(source, /requestAnimationFrame\(\(\) =>/);
	assert.match(source, /translate3d\(0, \$\{top - dragOriginTop\}px, 0\)/);
	assert.doesNotMatch(source, /copyComputedStyles|getComputedStyle\(source\)/);
});

test("flattenVisibleItems orders directories first and visits only expanded descendants", () => {
	const items = [
		{
			name: "z-track.mp3",
			type: "file",
			url: "file:///music/z-track.mp3"
		},
		{
			name: "Open",
			type: "folder",
			url: "file:///music/Open",
			isOpen: true,
			children: [
				{
					name: "track.mp3",
					type: "file",
					url: "file:///music/Open/track.mp3"
				},
				{
					name: "Nested",
					type: "folder",
					url: "file:///music/Open/Nested",
					isOpen: true,
					children: [
						{
							name: "inner.ogg",
							type: "file",
							url: "file:///music/Open/Nested/inner.ogg"
						}
					]
				}
			]
		},
		{
			name: "Closed",
			type: "folder",
			url: "file:///music/Closed",
			isOpen: false,
			children: [
				{
					name: "hidden.mp3",
					type: "file",
					url: "file:///music/Closed/hidden.mp3"
				}
			]
		}
	];

	const flattened = flattenVisibleItems(items);
	assert.deepEqual(
		flattened.map(({ item, depth }) => ({ name: item.name, depth })),
		[
			{ name: "Closed", depth: 0 },
			{ name: "Open", depth: 0 },
			{ name: "Nested", depth: 1 },
			{ name: "inner.ogg", depth: 2 },
			{ name: "track.mp3", depth: 1 },
			{ name: "z-track.mp3", depth: 0 }
		]
	);
	assert.equal(new Set(flattened.map(({ key }) => key)).size, flattened.length);
});

test("player footer and playback controls stay aligned and overflow safely", async () => {
	const footer = await readProjectSource("src/interface/layout/AppNav.tsx");
	const controls = await readProjectSource("src/interface/components/PlayerControls.tsx");
	const progress = await readProjectSource("src/interface/components/TrackProgress.tsx");
	assert.match(footer, /#sidebar > \.apps > \.user-icon-container/);
	assert.ok(footer.includes("getBoundingClientRect().height"));
	assert.ok(footer.includes("new ResizeObserver(updateHeight)"));
	assert.match(controls, /width: "100%"/);
	assert.match(controls, /minWidth: 0/);
	assert.match(controls, /overflowX: "auto"/);
	assert.match(controls, /overscrollBehaviorX: "contain"/);
	assert.match(controls, /flex: "0 0 28px"/);
	assert.match(progress, /width: "100%"/);
	assert.match(progress, /boxSizing: "border-box"/);
});

test("artwork double tap seeks relative to the tapped side using context preferences", async () => {
	const main = await readProjectSource("src/interface/routes/Main.tsx");
	const player = await readProjectSource("src/context/lib/AudioPlayer.ts");
	const preferences = await readProjectSource("src/context/lib/PlayerControls.ts");
	assert.match(main, /onClick={handleArtworkClick}/);
	assert.match(main, /onDoubleClick={handleArtworkDoubleClick}/);
	assert.match(main, /if \(!artworkSeekFeedbackRef\.current\) return/);
	assert.match(main, /if \(artworkSeekFeedbackRef\.current\) return/);
	assert.match(main, /event\.clientX - bounds\.left < bounds\.width \/ 2/);
	assert.match(main, /tracks\.seekBy\(direction \* tracks\.artworkSeekSeconds\)/);
	assert.match(player, /seekBy: \(offset: number\) => void/);
	assert.match(player, /audio\.currentTime \+ offset/);
	assert.match(preferences, /artworkSeekEnabled/);
	assert.match(preferences, /artworkSeekSeconds/);
	assert.match(preferences, /readNumberPreference\("artworkSeekSeconds", 10\)/);
	assert.match(preferences, /ARTWORK_SEEK_INTERVALS = \[3, 5, 10, 15\]/);
	assert.match(preferences, /Math\.abs\(candidate - value\) <= Math\.abs\(nearest - value\)/);
});

test("playback speed is applied through the shared audio engine and context", async () => {
	const audio = await readProjectSource("src/context/lib/AudioPlayer.ts");
	const context = await readProjectSource("src/context/lib/MusicTracks.ts");
	const preferences = await readProjectSource("src/context/lib/PlayerControls.ts");
	assert.match(audio, /playbackSpeed: number/);
	assert.match(
		audio,
		/audio\.playbackRate = playbackRateOverrideRef\.current \?\? playbackSpeed/
	);
	assert.match(audio, /setPlaybackRateOverride: \(rate: number \| null\) => void/);
	assert.match(audio, /audio\.playbackRate = nextRate \?\? playbackSpeed/);
	assert.match(context, /preferences\.playbackSpeed/);
	assert.match(preferences, /readPlaybackSpeedPreference\(\)/);
	assert.match(preferences, /setPlaybackSpeed/);
});

test("artwork hold temporarily boosts playback and restores the configured rate on release", async () => {
	const main = await readProjectSource("src/interface/routes/Main.tsx");
	const audio = await readProjectSource("src/context/lib/AudioPlayer.ts");
	const preferences = await readProjectSource("src/context/lib/PlayerControls.ts");
	assert.match(main, /artworkHoldBoostEnabled/);
	assert.match(main, /window\.setTimeout/);
	assert.match(main, /tracks\.artworkHoldDurationMs/);
	assert.match(main, /tracks\.setPlaybackRateOverride\(tracks\.artworkHoldPlaybackRate\)/);
	assert.match(main, /onPointerUp={cancelArtworkHold}/);
	assert.match(main, /onPointerCancel={cancelArtworkHold}/);
	assert.match(main, /onLostPointerCapture={cancelArtworkHold}/);
	assert.match(main, /tracks\.setPlaybackRateOverride\(null\)/);
	assert.match(main, /onDoubleClick={handleArtworkDoubleClick}/);
	assert.match(main, /!tracks\.isPlaying/);
	assert.match(main, /artworkBoostActive && tracks\.isPlaying &&/);
	assert.match(main, /artworkSeekFeedbackRef\.current = null/);
	assert.match(audio, /playbackRateOverrideRef\.current \?\? playbackSpeed/);
	assert.match(preferences, /artworkHoldBoostEnabled/);
	assert.match(preferences, /artworkHoldDurationMs/);
	assert.match(preferences, /artworkHoldPlaybackRate/);
	assert.match(
		preferences,
		/readBoundedNumberPreference\("artworkHoldDurationMs", 500, 500, 5000\)/
	);
});

test("artwork frame and image force square cover dimensions against Acode styles", async () => {
	const main = await readProjectSource("src/interface/routes/Main.tsx");
	assert.match(main, /aspect-ratio: 1 \/ 1 !important/);
	assert.match(main, /height: auto !important/);
	assert.match(main, /height: 100% !important/);
	assert.match(main, /object-fit: cover !important/);
	assert.match(main, /flex: 0 0 auto !important/);
});

test("App navigation footer follows the live Acode user icon container height", async () => {
	const source = await readProjectSource("src/interface/layout/AppNav.tsx");
	assert.match(source, /#sidebar > \.apps > \.user-icon-container/);
	assert.match(source, /getBoundingClientRect\(\)\.height/);
	assert.match(source, /new ResizeObserver\(updateHeight\)/);
	assert.match(
		source,
		/mutationObserver\.observe\(sidebar, \{ childList: true, subtree: true \}\)/
	);
	assert.ok(
		source.includes('flex: footerHeight === null ? "0 0 auto" : `0 0 ${footerHeight}px`')
	);
	assert.ok(source.includes('height: footerHeight === null ? "auto" : `${footerHeight}px`'));
	assert.match(source, /height: "100%"/);
	assert.ok(!source.includes("useState(60)"));
	assert.match(source, /resizeObserver\?\.disconnect\(\)/);
	assert.doesNotMatch(source, /flex: "0 0 60px"/);
	assert.doesNotMatch(source, /height: "60px"/);
});

test("artwork seek and hold gestures provide visible on-artwork feedback", async () => {
	const main = await readProjectSource("src/interface/routes/Main.tsx");
	assert.match(main, /artworkSeekFeedbackTimerRef/);
	assert.match(main, /setArtworkSeekFeedback\(feedback\)/);
	assert.match(main, /previous\?\.direction === visualDirection/);
	assert.match(main, /previous\.seconds \+ tracks\.artworkSeekSeconds/);
	assert.match(main, /artworkSeekFeedback\.direction === "backward"/);
	assert.match(main, /"fast_rewind"/);
	assert.match(main, /"fast_forward"/);
	assert.match(main, /artworkSeekFeedback\.seconds/);
	assert.match(main, /role="status"/);
	assert.match(main, /artworkBoostActive &&/);
	assert.match(main, /tracks\.artworkHoldPlaybackRate/);
	assert.match(main, /Speed boost/);
	assert.match(main, /setArtworkBoostActive\(true\)/);
	assert.match(main, /setArtworkBoostActive\(false\)/);
	assert.match(main, /@keyframes artwork-feedback-fade-in/);
	assert.match(main, /artwork-seek-feedback-fade/);
	assert.match(main, /artwork-seek-ripple/);
	assert.match(main, /pointer-events: none !important/);
});

test("responsive navigation keeps tab targets usable and scrolls when crowded", async () => {
	const source = await readProjectSource("src/interface/layout/AppNav.tsx");
	assert.match(source, /overflowX: "auto"/);
	assert.match(source, /overscrollBehaviorX: "contain"/);
	assert.match(source, /width: "max-content"/);
	assert.match(source, /minWidth: "100%"/);
	assert.match(source, /flex: "0 0 56px"/);
	assert.match(source, /scrollbarWidth: "none"/);
});

test("main player controls use compact icons and preserve usable scroll targets", async () => {
	const source = await readProjectSource("src/interface/components/PlayerControls.tsx");
	assert.match(source, /overflowX: "auto"/);
	assert.match(source, /flex: "0 0 28px"/);
	assert.match(source, /width: "16px !important"/);
	assert.match(source, /data-primary="true"/);
	assert.match(source, /flex: "0 0 32px"/);
	assert.match(source, /scrollbarWidth: "none"/);
});

test("Library header actions remain reachable on narrow sidebars", async () => {
	const source = await readProjectSource("src/interface/routes/MusicFolder.tsx");
	assert.match(source, /type LibraryActionsMode = "full" \| "icons" \| "menu"/);
	assert.match(source, /new ResizeObserver\(updateLayout\)/);
	assert.match(source, /availableActionsWidth/);
	assert.match(source, /fullActionsWidth <= availableActionsWidth/);
	assert.match(source, /iconActionsWidth <= availableActionsWidth/);
	assert.match(source, /actionsMode === "menu"/);
	assert.match(source, /flex: "1 1 112px"/);
	assert.match(source, /minWidth: "max-content"/);
	assert.match(source, /"> h2":/);
});

test("Main player and Queue keep independent bounded vertical scroll regions", async () => {
	const main = await readProjectSource("src/interface/routes/Main.tsx");
	const panel = await readProjectSource("src/interface/components/QueuePanel.tsx");
	const list = await readProjectSource("src/interface/components/QueueList.tsx");
	assert.match(main, /flex: "1 1 0% !important"/);
	assert.match(main, /minHeight: "0 !important"/);
	assert.match(main, /overflow: "hidden"/);
	assert.match(main, /flex: "0 1 auto"/);
	assert.match(main, /overflowY: "auto"/);
	assert.match(main, /overscrollBehavior: "contain"/);
	assert.match(panel, /flex: "1 1 0%"/);
	assert.match(panel, /minHeight: "160px"/);
	assert.match(panel, /overflow: "hidden"/);
	assert.match(list, /flex: "1 1 0%"/);
	assert.match(list, /minHeight: 0/);
	assert.match(list, /overflowY: "scroll"/);
	assert.match(main, /background: rgba\(0, 0, 0, 0\.34\) !important/);
	assert.match(main, /radial-gradient\(/);
	assert.match(main, /previous\?\.direction === visualDirection/);
	assert.match(main, /previous\.seconds \+ tracks\.artworkSeekSeconds/);
	assert.match(main, /Speed boost/);
});

test("asynchronous Library mutations rebase on the latest collection state", async () => {
	const library = await readProjectSource("src/database/MusicLibrary.ts");
	const context = await readProjectSource("src/context/lib/MusicLibraryContext.ts");
	assert.match(library, /getLatestItems: \(\) => LibraryItem\[\] = \(\) => items/);
	assert.match(library, /const latestItems = getLatestItems\(\)/);
	assert.match(library, /const latestFolder = this\.#findFolder\(latestItems, url\)/);
	assert.match(context, /folderMutationQueueRef/);
	assert.match(context, /runFolderMutation/);
	assert.match(context, /musicLibrary\.toggleFolder\(items, folderUrl, getLatestItems\)/);
	assert.match(context, /musicLibrary\.refreshFolder\(items, folderUrl, getLatestItems\)/);
	assert.match(context, /const latestItems = libraryItemsRef\.current/);
	assert.match(context, /item\.type === "file" && item\.url === selectedItem\.url/);
});

test("Settings exposes configurable playback options without queue mode toggles", async () => {
	const settings = await readProjectSource("src/interface/routes/Settings.tsx");
	const preferences = await readProjectSource("src/context/lib/PlayerControls.ts");
	assert.match(settings, /useTracks\(\)/);
	assert.doesNotMatch(settings, /tracks\.setShuffleState|tracks\.setRepeatState/);
	assert.doesNotMatch(settings, />Shuffle<|>Repeat one</);
	assert.match(settings, /tracks\.setPlaybackSpeed/);
	assert.match(settings, /tracks\.setArtworkSeekEnabled/);
	assert.match(settings, /tracks\.setArtworkSeekSeconds/);
	assert.match(settings, /tracks\.setArtworkHoldBoostEnabled/);
	assert.match(settings, /tracks\.setArtworkHoldDurationMs/);
	assert.match(settings, /tracks\.setArtworkHoldPlaybackRate/);
	assert.match(settings, /ARTWORK_SEEK_INTERVALS = \[3, 5, 10, 15\]/);
	assert.match(settings, /min=\{500\}[\s\S]*max=\{5000\}/);
	assert.match(settings, /options=\{PLAYBACK_SPEEDS\.map\(\(speed\)/);
	assert.match(settings, /acode\.select\(/);
	assert.match(settings, /options=\{ARTWORK_HOLD_RATES\.map\(\(rate\)/);
	assert.match(settings, /options=\{queueOrderingOptions\}/);
	assert.match(settings, /input\[type=range\]/);
	assert.match(settings, /width: "100% !important"/);
	assert.match(settings, /height: "20px !important"/);
	assert.match(settings, /margin: "0 !important"/);
	assert.match(settings, /padding: "0 !important"/);
	assert.match(settings, /"> \.setting-copy":/);
	assert.match(settings, /flex: "0 0 auto"/);
	assert.match(settings, /height: "20px !important"/);
	assert.match(settings, /className=\{styles\.breadcrumb\}/);
	for (const key of [
		"playbackSpeed",
		"artworkSeekEnabled",
		"artworkSeekSeconds",
		"artworkHoldBoostEnabled",
		"artworkHoldDurationMs",
		"artworkHoldPlaybackRate"
	]) {
		assert.ok(preferences.includes(`"${key}"`), `Expected persisted preference key: ${key}`);
	}
	assert.doesNotMatch(settings, /Coming soon/);
});

test("Queue tap protection blocks accidental switches while playing but permits explicit Play", async () => {
	const main = await readProjectSource("src/interface/routes/Main.tsx");
	const landscape = await readProjectSource("src/interface/routes/QueueMusic.tsx");
	const queueList = await readProjectSource("src/interface/components/QueueList.tsx");
	const preferences = await readProjectSource("src/context/lib/PlayerControls.ts");
	for (const source of [main, landscape]) {
		assert.match(
			source,
			/!explicit\s*&&\s*tracks\.isPlaying\s*&&\s*tracks\.preventQueueTrackSwitch/
		);
		assert.match(source, /tracks\.playTrack\(trackId\)/);
	}
	assert.match(queueList, /onSelectTrack\(track\.id, true\)/);
	assert.match(preferences, /preventQueueTrackSwitch/);
	assert.doesNotMatch(preferences, /playAudioWhenSelected:/);
});

test("Pause when muted is fully removed from player settings and lifecycle", async () => {
	const settings = await readProjectSource("src/interface/routes/Settings.tsx");
	const preferences = await readProjectSource("src/context/lib/PlayerControls.ts");
	const audio = await readProjectSource("src/context/lib/AudioPlayer.ts");
	const lifecycle = await readProjectSource("src/context/lib/AudioPlayerLifecycle.ts");
	assert.doesNotMatch(settings, /Pause when muted|pauseWhenMuted/);
	assert.doesNotMatch(preferences, /pauseWhenMuted:|setPauseWhenMuted|const \[pauseWhenMuted/);
	assert.doesNotMatch(audio, /pauseWhenMuted/);
	assert.doesNotMatch(lifecycle, /pauseWhenMuted|volumechange/);
});
