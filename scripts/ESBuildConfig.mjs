import { execFile } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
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

const routeDiscoveryPlugin = {
	name: "route-discovery",
	setup(build) {
		build.onResolve({ filter: /^src\/interface\/routes\/\*$/ }, () => ({
			path: "route-registry",
			namespace: "route-registry"
		}));

		build.onLoad({ filter: /.*/, namespace: "route-registry" }, async () => {
			const routesDirectory = resolve(process.cwd(), "src/interface/routes");
			const routeTree = await scanRouteTree(routesDirectory);
			const routeFiles = routeTree.routeFiles.sort();

			if (routeFiles.length === 0) {
				throw new Error("No route pages found in src/interface/routes");
			}

			const routeImports = routeFiles.map((routeFile, index) => {
				const routePath = `./${relative(process.cwd(), routeFile).split(sep).join("/")}`;
				const registrationName = `registerRoute${index}`;

				return {
					statement: `import ${registrationName} from ${JSON.stringify(routePath)};`,
					registration: `\t${registrationName}()`
				};
			});

			return {
				contents: `${routeImports.map(({ statement }) => statement).join("\n")}\n\nexport default [\n${routeImports.map(({ registration }) => registration).join(",\n")}\n];`,
				loader: "tsx",
				resolveDir: process.cwd(),
				watchDirs: routeTree.routeDirectories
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
	assetNames: "assets/[name]-[hash]",
	outdir: "dist",
	plugins: [routeDiscoveryPlugin, ...(useReactCompiler ? [reactCompilerPlugin] : []), zipPlugin]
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
			host: "127.0.0.1",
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
	const { stdout } = await executeFile(process.execPath, ["./scripts/PackZIP.js"]);
	console.log(stdout.trim());
}

async function scanRouteTree(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const routeFiles = [];
	const routeDirectories = [directory];

	for (const entry of entries) {
		const entryPath = resolve(directory, entry.name);

		if (entry.isDirectory()) {
			const nestedRoutes = await scanRouteTree(entryPath);
			routeFiles.push(...nestedRoutes.routeFiles);
			routeDirectories.push(...nestedRoutes.routeDirectories);
		} else if (entry.isFile() && entry.name.endsWith(".tsx")) {
			routeFiles.push(entryPath);
		}
	}

	return { routeFiles, routeDirectories };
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
