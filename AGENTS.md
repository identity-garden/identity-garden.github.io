# Identity Garden content instructions

These instructions apply to the entire repository.

## Purpose

Build a practical digital identity knowledge site while making OAuth and
OpenID Connect fundamentals understandable to newcomers.

Let readers enter at the smallest layer that answers their question:

```text
concept
  -> complete flow
  -> runnable lab
  -> implementation investigation
```

A concept must remain useful without requiring the reader to finish a complete
flow first. A flow links to focused concepts instead of hiding their
explanations inside one long story. Add Labs and Investigations to navigation
only when useful public material exists.

## Public repository boundary

- Keep every file, commit, branch, issue, pull request, comment, release, and
  generated artifact understandable from this repository alone.
- Do not refer to non-public repositories, projects, issues, branches,
  documents, tools, roadmaps, or working processes.
- Do not add links that require private access.
- Do not include personal learning history, internal planning context,
  credentials, keys, tokens, real identity data, private hostnames, or
  confidential examples.
- GitHub author attribution is allowed and expected.
- Before committing, scan both source and generated output for non-public
  references and unintended outbound links.

## Content rules

- Optimize the entry point for understanding, not completeness.
- Preserve technical accuracy when simplifying.
- Distinguish standards, common practice, interpretation, experiment, and
  opinion.
- Support protocol and security claims with primary sources.
- Explain trust boundaries, limitations, and common misconceptions.
- Do not describe future content as a promise.

## Writing voice

- Use a regular hyphen when a dash is needed. Do not use an em dash.
- Avoid semicolons in prose. A full stop usually gives the sentence a lighter
  rhythm.
- Explain what a participant does, why it does it, and what happens otherwise.
- Use familiar English, short sentences, and simple grammar.
- Start with the distinction or situation the reader needs.
- Explain an idea in plain language before introducing specialist terms.
- Avoid academic, legalistic, marketing, and unnecessarily abstract language.

## Publication quality

- Link the first meaningful use of a reusable term to the glossary.
- Use semantic callouts sparingly and according to meaning.
- Use synthetic examples and reserved domains.
- Ensure diagrams and navigation work on narrow screens and without relying on
  colour alone.
- End substantive articles with primary sources and explain the role of each
  source.
- Run `pnpm build` before pushing a change.
