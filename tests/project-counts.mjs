import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";

function readPage(path) {
  return readFileSync(`out/${path}index.html`, "utf8").replaceAll("<!-- -->", "");
}

const home = readPage("");
const pages = readdirSync("out/projects", { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith("__"));
const total = pages.length;
assert.ok(total > 0, "No project pages exported");
assert.equal(home.match(/data-project-tile="true"/g)?.length, total, "Homepage project tiles");
const card = home.match(/class="stat-card__value">(?:<span>)?(\d+)(?:<\/span>)?<\/p>\s*<p class="stat-card__label">Projects built/);
assert.equal(Number(card?.[1]), total, "Projects built card must match exported project pages");
assert.equal(Number(home.match(/<h2>(\d+) builds,/)?.[1]), total, "Homepage builds heading");
assert.equal(Number(readPage("projects/").match(/Index: (\d+) projects/)?.[1]), total, "Work index");
for (const { name } of pages) {
  const detail = readPage(`projects/${name}/`);
  assert.equal(Number(detail.match(/(\d+) projects in total/)?.[1]), total, name);
}
console.log(`Verified project counts against ${total} exported project pages.`);
