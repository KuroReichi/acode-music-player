import { execFile } from "node:child_process";
import { promisify } from "node:util";
import * as esbuild from "esbuild";
import * as sass from "sass";

const executeFile = promisify(execFile);
const isServe = process.argv.includes("--serve");

const sassPlugin = {
	name: "sass",
	setup(build) {
		build.onLoad({ filter: /\.scss$/ }, (args) => {
			const result = sass.compile(args.path, { style: "compressed" });
			return { contents: "export default " + JSON.stringify(result.css) + ";", loader: "js" };
		});
	}
};

const zipPlugin = {
	name: "zip-plugin",
	setup(build) {
		build.onEnd(async () => {
			await packZip();
		});
	}
};

const buildConfig = {
	entryPoints: {
		main: "src/main.ts"
	},
	bundle: true,
	minify: true,
	platform: "browser",
	target: ["chrome90"],
	format: "iife",
	logLevel: "info",
	color: true,
	outdir: "dist",
	plugins: [sassPlugin, zipPlugin]
};

try {
	await runBuild();
} catch (error) {
	console.error("Build failed:", error);
	process.exitCode = 1;
}

async function runBuild() {
	if (isServe) {
		console.log("Starting development server...");

		const ctx = await esbuild.context(buildConfig);
		await ctx.watch();
		const { hosts, port } = await ctx.serve({
			servedir: ".",
			port: 3000
		});
		for (const url of serveUrls(hosts, port)) {
			console.log(`Development server: ${url}`);
		}
	} else {
		console.log("Building for production...");
		await esbuild.build(buildConfig);
		console.log("Production build complete.");
	}
}

async function packZip() {
	const { stdout } = await executeFile(process.execPath, ["./PackZip.js"]);
	console.log(stdout.trim());
}

function serveUrls(hosts, port) {
	const names = new Set(
		(hosts?.length ? hosts : ["127.0.0.1"]).flatMap((host) => {
			if (host === "0.0.0.0" || host === "::") return ["127.0.0.1"];
			return [host.includes(":") ? `[${host}]` : host];
		})
	);

	return [...names].map((host) => `http://${host}:${port}`);
}
