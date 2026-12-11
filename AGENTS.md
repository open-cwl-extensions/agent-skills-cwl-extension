# Agent instructions

**Explain and design everything as simply as possible: could a five-year-old understand what it is, why it matters, and what to do next?**

- Use everyday words first. Assume the reader may be new to CWL and programming. Explain technical terms through concrete examples. Keep the tone respectful, not childish.
- Maintain one canonical document in `docs/index.md`: a short, plain-language introduction followed by the formal specification. Keep normative requirements technically precise.
- Reuse Agent Skills and CWL. Discovery is version-independent; follow the declared CWL version and distinguish discovery from validation and execution support. Do not invent a parallel tool or workflow schema. Keep `metadata.cwl-tools` and the separate CWL Operation Bindings contract consistent across the specification, examples and validator.
- Test examples, local discovery and errors. Never execute untrusted skill code just to validate it. Do not claim full CWL validation unless it actually validates the standard and required extensions.

## Website and scope

This repository publishes an independent technical specification, not a Research Bricks product website.

- Use the same GitHub Pages Jekyll Primer theme as [CWL Operation Bindings](https://github.com/open-cwl-extensions/cwl-operation-bindings). Prefer Markdown and the default theme rather than custom layouts or styles.
- Keep the page in two parts: a short introduction and the specification. Minimal code examples and links are useful; decorative images, illustrations, marketing sections and interactive product interfaces do not belong on this site.
- Keep reference examples and static validation close to the specification. Product-facing tools, interactive builders, onboarding and Research Bricks branding belong in Research Bricks. The previous interactive prototype is preserved on `prototype-interactive-tools`.
- Check headings, links, code examples and mobile readability. Do not claim browser or visual testing unless it was actually performed.

Design reference: [De-slop My Design](https://deslopmydesign.com/no-nos).
