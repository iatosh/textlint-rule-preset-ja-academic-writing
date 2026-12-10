import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		// textlint-tester registers its cases through the global describe and it.
		globals: true,
	},
});
