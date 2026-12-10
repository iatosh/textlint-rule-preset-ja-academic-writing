// These packages ship no type declarations.
declare module "textlint-plugin-latex2e" {
	import type { TextlintPluginCreator } from "@textlint/types";

	const plugin: TextlintPluginCreator;
	export default plugin;
}
declare module "textlint-filter-rule-comments" {
	import type { TextlintFilterRuleModule } from "@textlint/types";

	const rule: TextlintFilterRuleModule;
	export default rule;
}
declare module "textlint-rule-sentence-length" {
	import type { TextlintRuleModule } from "@textlint/types";

	const rule: TextlintRuleModule<{ max?: number }>;
	export default rule;
}
