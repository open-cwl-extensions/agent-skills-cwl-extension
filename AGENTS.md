# Agent instructions

**Explain and design everything as simply as possible: could a five-year-old understand what it is, why it matters, and what to do next?**

- Use everyday words first. Introduce a technical term only when it helps, and explain it through a concrete example. Keep the tone respectful and not childish.
- Make the next action obvious; remove unnecessary options, explanations and steps. Keep technical precision in the specification, behind the simple introduction.
- Keep one source of truth in `spec/`; publish it to the website rather than maintaining a second specification.
- Reuse Agent Skills and CWL. Do not invent a parallel tool or workflow schema. Keep `metadata.cwl-tools` and the separate CWL Operation Bindings contract consistent across documentation, examples, builder and validator.
- Test generated CWL, examples and error cases. Never execute untrusted skill code just to validate it. Do not call a check full CWL validation unless it actually validates the complete standard and required extensions.
- For product examples, a Brick is a reusable tool and Buddy is the AI helper; keep those names straightforward and out of the technical format.
