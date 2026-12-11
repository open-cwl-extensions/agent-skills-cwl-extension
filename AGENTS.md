# Agent instructions

**Explain and design everything as simply as possible: could a five-year-old understand what it is, why it matters, and what to do next?**

- Use everyday words first. Introduce a technical term only when it helps, and explain it through a concrete example. Keep the tone respectful and not childish.
- Make the next action obvious; remove unnecessary options, explanations and steps. Keep technical precision in the specification, behind the simple introduction.
- Keep one source of truth in `spec/`; publish it to the website rather than maintaining a second specification.
- Reuse Agent Skills and CWL. Do not invent a parallel tool or workflow schema. Keep `metadata.cwl-tools` and the separate CWL Operation Bindings contract consistent across documentation, examples, builder and validator.
- Test generated CWL, examples and error cases. Never execute untrusted skill code just to validate it. Do not call a check full CWL validation unless it actually validates the complete standard and required extensions.
- For product examples, a Brick is a reusable tool and Buddy is the AI helper; keep those names straightforward and out of the technical format.

## Website design

The website is a compact developer reference, not a marketing landing page. Put the simplest explanation and next step on the home page; keep detailed examples, the interactive demo, and the formal specification on their own pages. Do not remove working functionality to make a page look simpler.

- Use a white background, near-black text, clearly recognizable links, and a consistent typographic hierarchy. Reserve the monospace face for code and file names. Do not apply Research Bricks product branding to this independent specification.
- Avoid decorative overlines, badges, gradients, shadows, generic feature-card grids, rounded containers around ordinary prose, oversized promotional headings, and repeated calls to action. Use borders where they separate related content or define controls.
- Write specific headings and short, plain explanations. Assume the reader is new to CWL and may be new to programming. Explain unfamiliar terms in everyday words before using them. Show what goes in and what comes out with a real example. Keep navigation consistent; give each page one clear job.
- Check keyboard focus, readable contrast, 44 px controls, narrow mobile layouts, horizontal scrolling inside code samples, and the complete example and builder interactions. Do not claim a visual or browser test that was not actually run.

Reference: [De-slop My Design — AI Design No-Nos](https://deslopmydesign.com/no-nos). These are project-specific design decisions informed by the reference, not a copy of its prompt.
