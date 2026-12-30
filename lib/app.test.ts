// The page drives the copy of Octet in public/app by name (components/live.tsx, scripts/pictures.mjs).
// After a refresh of public/app, this says which name is gone before a picture stands still on the site.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const app = readFileSync("public/app/index.html", "utf8");

test("the app still has every function and value the page uses", () => {
  const names = ["adapters", "edit", "go", "openSpeed", "pfApply", "pfOpen", "scan", "scanMenu", "segIndex", "showPage", "speedStart"];
  assert.deepEqual(names.filter(n => !new RegExp(`(?:function|const|let) ${n}\\b`).test(app)), []);
});

test("the app still has every element the page points at", () => {
  const marks = ['id="apply"', 'id="open-speed"', 'id="pf-list"', 'id="pf-sel"', 'id="scan-grid"', 'data-page="scan"', "name=\"theme\""];
  assert.deepEqual(marks.filter(m => !app.includes(m)), []);
});

test("the app still reads what the page saves for it, and says when it is ready", () => {
  const words = ["octet-lang", "octet-theme", "octet-profiles", "embed", "ready: true", "dataset.ip", "data?.lang"];
  assert.deepEqual(words.filter(w => !app.includes(w)), []);
});
