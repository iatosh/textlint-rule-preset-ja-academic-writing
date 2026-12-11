const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const preset = require("../dist/index.js").default;
const { builtinEntries } = require("../dist/dictionary/builtin.js");
const { loadNorms } = require("../dist/norms.js");
const { replaceNormTables } = require("../dist/readme.js");

const path = join(__dirname, "..", "README.md");
writeFileSync(
	path,
	replaceNormTables(
		readFileSync(path, "utf8"),
		loadNorms(),
		builtinEntries,
		Object.keys(preset.rules),
	),
);
