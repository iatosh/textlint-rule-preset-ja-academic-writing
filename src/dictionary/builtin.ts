import { join } from "node:path";
import { loadBuiltinDictionary } from "./schema";

export const builtinEntries = loadBuiltinDictionary(
	join(__dirname, "..", "..", "dict", "phrases.yml"),
);
