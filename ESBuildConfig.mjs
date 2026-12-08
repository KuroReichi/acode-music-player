import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { promisify } from "node:util";
import * as esbuild from "esbuild";

const executeFile = promisify(execFile);
const isServe = process.argv.includes("--serve");
const useReactCompiler = process.env.ENABLE_REACT_COMPILER === "1";

const reactCompilerPlugin = {
	name: "react-compiler",
	setup(build) {
		build.onLoad({ filter: /\.tsx$/ }, async (args) => {
			const source = await readFile(args.path, "utf8");
			const { transformAsync } = await import("@babel/core");
			const result = await transformAsync(source, {
				filename: args.path,
				babelrc: false,
				configFile: false,
				plugins: ["babel-plugin-react-compiler"],
				presets: [["@babel/preset-typescript", { allExtensions: true, isTSX: true }]]
			});

			if (!result?.code) {
				throw new Error(`React Compiler failed to transform ${args.path}`);
			}

			return {
				contents: result.code,
				loader: "tsx",
				resolveDir: dirname(args.path),
				watchFiles: [args.path]
			};
		});
	}
};

const zipPlugin = {
	name: "zip-plugin",
	setup(build) {
		build.onEnd(async (result) => {
			if (result.errors.length) return;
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
	loader: { ".ttf": "file" },
	assetNames: "assets/[name]-[hash]",
	outdir: "dist",
	plugins: [...(useReactCompiler ? [reactCompilerPlugin] : []), zipPlugin]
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
