import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";

const origin = "https://www.parthkhansali.tech";
const path = "/projects/duke-memory/";
const html = readFileSync(`out${path}index.html`, "utf8").replaceAll("<!-- -->", "");
const graphs = Array.from(html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/gs));
const app = graphs.flatMap(([, json]) => JSON.parse(json)["@graph"] ?? [])
  .find((node) => node["@type"] === "SoftwareApplication" && node.name === "Duke Memory");

assert.equal(app?.url, origin + path);
assert.ok(html.includes(`rel="canonical" href="${app.url}"`));
assert.ok(html.includes(`href="${app.installUrl}"`));
assert.ok(html.includes(`Version ${app.softwareVersion}`));
assert.ok(readFileSync("out/llms-full.txt", "utf8").includes(`Version ${app.softwareVersion} `));
assert.ok(html.includes(`property="og:image" content="${app.image}"`));
assert.ok(html.includes(`name="twitter:image" content="${app.image}"`));
const share = readFileSync(`out${new URL(app.image).pathname}`);
assert.equal(share.readUInt32BE(16), 1200);
assert.equal(share.readUInt32BE(20), 630);

assert.equal(app.screenshot.length, 4);
for (const url of [app.thumbnailUrl, ...app.screenshot]) {
  const asset = new URL(url);
  assert.equal(asset.origin, origin);
  assert.ok(html.includes(`src="${process.env.BASE_PATH || ""}${asset.pathname}"`), url);
  assert.equal(readFileSync(`out${asset.pathname}`).toString("ascii", 1, 4), "PNG", url);
}
console.log(`Verified Duke Memory ${app.softwareVersion} metadata, share card and app images.`);

const mac = app.workExample;
assert.equal(mac.name, "Duke Memory for Mac");
assert.equal(mac.url, origin + path + "#mac");
assert.ok(html.includes('id="mac"'));
assert.match(mac.operatingSystem, /macOS 13/);
assert.ok(mac.installUrl.endsWith('/releases/tag/mac-v' + mac.softwareVersion));
assert.ok(mac.downloadUrl.endsWith('/download/mac-v' + mac.softwareVersion + '/Duke-Memory-macOS.zip'));
assert.ok(html.includes(`href="${mac.installUrl}"`));
assert.ok(html.includes(`Mac ${mac.softwareVersion}`));
for (const file of ["llms.txt", "llms-full.txt"]) {
  assert.ok(readFileSync("out/" + file, "utf8").includes(mac.installUrl));
}
const preview = new URL(mac.screenshot);
assert.equal(preview.origin, origin);
assert.ok(html.includes(`src="${process.env.BASE_PATH || ""}${preview.pathname}"`));
assert.equal(readFileSync("out" + preview.pathname).readUInt32BE(16), 780);
console.log(`Verified Mac ${mac.softwareVersion} release, preview and structured data.`);
