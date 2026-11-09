import { describe, expect, it } from "vitest";
import preset from "../src/index";

describe("preset", () => {
	it("exports rules and rulesConfig", () => {
		expect(preset.rules).toBeTypeOf("object");
		expect(preset.rulesConfig).toBeTypeOf("object");
	});
});
