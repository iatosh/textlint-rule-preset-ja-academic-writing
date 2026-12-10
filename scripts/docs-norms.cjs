// Write the table of 規範 into the README from norms/norms.yml.
// Run through `npm run docs:norms`, which builds first.
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { loadNorms, replaceNormsTable } = require("../dist/norms.js");

const path = join(__dirname, "..", "README.md");
writeFileSync(path, replaceNormsTable(readFileSync(path, "utf8"), loadNorms()));
