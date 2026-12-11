declare module "textlint-rule-sentence-length" {
	import type { TextlintRuleModule } from "@textlint/types";

	const rule: TextlintRuleModule;
	export default rule;
}

declare module "textlint-rule-max-ten" {
	import type { TextlintRuleReporter } from "@textlint/types";

	const rule: TextlintRuleReporter;
	export default rule;
}
