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

// Count cards alone cannot catch a release missing from Skills or Resume.
const resume = readPage("resume/");
const skills = home.split('id="skills"')[1]?.split("</section>")[0] ?? "";
const workbench = home.split('id="workbench"')[1]?.split("</section>")[0] ?? "";
const leadership = home.split('id="leadership"')[1]?.split("</section>")[0] ?? "";
const base = process.env.BASE_PATH || "";
for (const fragment of ["contact", "leadership"]) {
  assert.ok(home.includes(`href="${base}/#${fragment}"`), fragment + " should link directly to the home directory");
  if (base) assert.ok(!home.includes(`href="${base}#${fragment}"`), "Avoid a Pages redirect for " + fragment);
}
for (const { name } of pages) {
  const url = base + "/projects/" + name + "/";
  assert.ok(workbench.includes(url) || workbench.includes("/notes/" + name + "-"), name + " missing from Workbench");
  for (const [surface, html] of [["Skills", skills], ["Resume", resume]]) {
    assert.ok(html.includes('href="' + url + '"'), name + " missing from " + surface);
  }
}
const outreach = "15+ schools and 5 colleges";
for (const page of [leadership, resume, ...["llms.txt", "llms-full.txt"].map((file) => readFileSync("out/" + file, "utf8"))]) {
  assert.ok(page.includes(outreach), "MUN outreach must match across the portfolio");
}
assert.ok(workbench.includes("Duke Memory") && workbench.includes("/notes/duke-memory-volume-jumps/"));
assert.ok(!resume.includes("updating soon") && resume.includes("Print"));
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const notes = readdirSync("out/notes", { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith("__"));
for (const { name } of notes) {
  const article = readPage("notes/" + name + "/");
  const source = pages.find((p) => article.includes('href="' + base + '/projects/' + p.name + '/"'));
  assert.ok(source, name + " needs a project link");
  assert.ok(readPage("projects/" + source.name + "/").includes('href="' + base + '/notes/' + name + '/"'), "Missing related article " + name);
  assert.ok(sitemap.includes("/notes/" + name + "/</loc>"), "Missing from sitemap " + name);
}
console.log("Verified skills, outreach, resume and bidirectional links for " + notes.length + " notes.");
