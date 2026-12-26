import { build } from "esbuild";
// Only this build compiles SCSS. Vite's optional Sass integration requires 1.x.
import * as sass from "sass-standalone";
import { mkdir, rm, writeFile, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { readProject } from "./project-config.mjs";
import { execFileSync } from "node:child_process";
import { buildSocialAssets } from "./build-social-assets.mjs";

await rm("assets/build", { recursive: true, force: true });
await mkdir("assets/build", { recursive: true });
for (const [pkg, files] of Object.entries({
  "site-shell": [
    "share-icons.svg",
    "share-bar.css",
    "share-links-browser.js",
    "share-bar-browser.js",
  ],
  "admin-shell": ["appearance-browser.js", "appearance.css"],
})) {
  for (const file of files) {
    await copyFile(
      `shared/dust-wave-platform/packages/${pkg}/src/${file}`,
      `assets/build/${file}`,
    );
  }
}
const { site } = await readProject();
await buildSocialAssets();
await writeFile("_data/deployment.json", JSON.stringify(site));
const manifest = {};
const entries = ["booking", "manage", "admin", "privacy"].map(
  (name) => "web/" + name + ".ts",
);
const result = await build({
  entryPoints: entries,
  outdir: "assets/build",
  entryNames: "[name]-[hash]",
  bundle: true,
  splitting: true,
  chunkNames: "shared-[hash]",
  format: "esm",
  target: ["es2022"],
  minify: true,
  sourcemap: false,
  metafile: true,
});
for (const [file, info] of Object.entries(result.metafile.outputs)) {
  if (info.entryPoint)
    manifest[info.entryPoint.split("/").at(-1).replace(".ts", "")] = "/" + file;
}
try {
  const css = sass.compile("assets/scheduler.scss", {
    style: "compressed",
    loadPaths: ["shared/dust-wave-platform/packages/design-core/styles"],
  });
  const hash = createHash("sha256").update(css.css).digest("hex").slice(0, 12);
  manifest.css = `/assets/build/scheduler-${hash}.css`;
  await writeFile(manifest.css.slice(1), css.css);
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
await writeFile("_data/build.json", JSON.stringify(manifest));
await mkdir("work/audit", { recursive: true });
await writeFile("work/audit/bundle-meta.json", JSON.stringify(result.metafile));
execFileSync("bundle", ["exec", "jekyll", "build"], {
  stdio: "inherit",
  env: { ...process.env, JEKYLL_ENV: "production" },
});
