---
name: skill-add-cwl-tools
description: Create or extend an Agent Skill with executable tools described in Common Workflow Language (CWL). Use when making an existing function discoverable, converting a skill to use cwl-tools, generating a tools.cwl file, or validating and testing an Agent Skills CWL Extension package.
---

# Add executable tools to a skill

Turn a skill's useful code into tools that compatible apps can discover, run and connect. Keep the skill's original instructions. Reuse its code where possible; do not rewrite it unnecessarily.

## 1. Inspect the skill

Find SKILL.md and its code. Identify each useful, independently callable function. Determine what it needs and returns from the actual implementation. Do not invent supported formats or pretend code can run in a browser when it cannot.

If creating a skill, use a folder name and SKILL.md name that match. Keep its description short and concrete. Preserve existing metadata and instructions.

## 2. Describe the code in CWL

Use [CWL](https://www.commonwl.org/) rather than a new tool schema. Preserve an existing valid CWL version if the target host supports it. Choose the CWL version and process class appropriate to the existing code and host. A standard CommandLineTool, ExpressionTool or Workflow is fine; do not convert it to an Operation merely to use this discovery extension. The browser binding example below uses v1.2; later versions are suitable only when the necessary mechanisms and host support are compatible. Follow the [discovery specification](https://w3id.org/open-cwl-extensions/agent-skills/#specification).

Add the key to SKILL.md frontmatter under the existing metadata map:

```yaml
metadata:
  cwl-tools: tools.cwl
```

Place the referenced CWL document inside the skill. Use the following example for a named JavaScript module export:

```yaml
cwlVersion: v1.2
class: Operation
id: "#count-words"
label: Count words
doc: Count the words in a piece of text.

$namespaces:
  binding: "https://w3id.org/open-cwl-extensions/operation-bindings/#"

requirements:
  binding:ECMAScriptModuleWorker:
    module: text.mjs
    export: countWords

inputs:
  text: string

outputs:
  count: int
```

```javascript
export function countWords({ text }) {
  return { count: text.trim() ? text.trim().split(/\s+/).length : 0 };
}
```

Use the function's actual input and output names. For the ECMAScript module-worker binding, accept one object of named inputs and return an object of named outputs or a Promise of that object. Use native File for CWL File and arrays for CWL array types. Follow the [binding specification](https://w3id.org/open-cwl-extensions/operation-bindings/). WebAssembly may be used inside the module. Avoid Node-only APIs and DOM dependencies for this binding.

For several tools, put the processes under `$graph` in the same CWL document with explicit unique fragment IDs, keeping cwlVersion and $namespaces at the top. Use the [complete examples](https://github.com/open-cwl-extensions/agent-skills-cwl-extension/tree/main/examples). Standard CWL types include string, int, double, boolean, File, File[], string[] and optional types. Use CWL defaults where appropriate; do not create a separate settings declaration.

If the code is a CLI or a different runtime, describe it using an appropriate standard CWL process or supported binding. Clearly state that the first browser profile cannot run arbitrary Python, command-line tools or other runtimes.

## 3. Check and test

Use the repository's [validator](https://github.com/open-cwl-extensions/agent-skills-cwl-extension/tree/main/validator). If available, also use the official Agent Skills and CWL validation tools, with the appropriate CWL extension schema. The reference CLI is a profile checker, not full CWL conformance certification. It discovers documents declaring other versions, but its detailed browser binding checks currently cover v1.2 only.

From a checkout of the extension repository, with Node.js 22+:

```sh
npm ci
npm run validate -- /path/to/skill
```

Fix validation errors. Add and run representative functional tests for trusted code: normal values, empty values, files, and invalid input where relevant. Static validation must not execute arbitrary skill code. Do not claim browser compatibility unless it has actually been tested in the target environment.

## 4. Deliver

Keep the skill self-contained. Explain in plain words what each tool does, what it needs, what it returns, and whether it is supported by the target host. Report checks that passed, checks not run, and any remaining limitations. Link the final skill directory and CWL file.

Make it easy enough to understand without prior knowledge of CWL. Keep the format precise; keep explanations simple.
