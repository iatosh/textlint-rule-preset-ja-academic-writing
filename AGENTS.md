# AGENTS.md

Instructions for agents developing this repository. Rules for issues, branches, commits, and releases are in [CONTRIBUTING.md](CONTRIBUTING.md); vocabulary is in [CONTEXT.md](CONTEXT.md). Add a rule here only after a real failure shows it is needed.

## Starting an issue

1. Read the issue and its parent. Check that every issue it is Blocked by is closed; if not, stop and say which.
2. Read the design references the issue links to. If you cannot open a design log page, work from the issue, CONTEXT.md, and the code and tests, and say in your report that you could not read it.
3. If the issue changes the design (architecture, tool choice, scope, anything expensive to reverse), present the design and get the user's agreement before writing code.
4. Work on branch `issue-<number>-<slug>` from `main`.

## While working

- Use the terms in CONTEXT.md, and none of the words it lists under _Avoid_.
- Stay inside the issue's Done when and Out of scope. Something else that needs fixing becomes a proposed new issue in your report, not a change.
- Run tools through the npm scripts in `package.json`.

## Finishing

1. Run `npm run check`, `npm run typecheck`, `npm run build`, and `npm test`.
2. Check every Done when item and report each one with its result.
3. Enforce a design change in code or a test where one can hold it. Update CONTEXT.md if vocabulary changed. The repository keeps no decision records: put the reason and the rejected alternatives in the pull request body, for the design log (https://app.notion.com/p/433cfe47387d81bebfc1cd0cae5a3204).
4. Before every commit, propose the message and let the user choose it. Add no trailers such as `Co-Authored-By`.
5. Open the pull request from the template, with `Closes #<number>` as the first line of the body.

## Never

- Commit secrets or `.env`.
- Commit text from the lab's writing Tips (論文Tips, 日本語Tips), students' example sentences, or messages and test cases copied from them. Write examples from scratch.
- Change anything on GitHub (create or rename a repository, push, open or merge a pull request, create or edit an issue, change labels or settings) without the user's explicit approval of that specific action.
