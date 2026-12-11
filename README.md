# Agent Skills CWL Extension

**Extend Agent Skills with Common Workflow Language (CWL) so applications can find and run the code inside them, without needing an AI agent.**

An [Agent Skill](https://agentskills.io/) is a folder with instructions that teach an AI agent how to do a task. It can also contain code, for example a function that counts the words in a text.

Normally, an AI agent reads the instructions and works out how to use that code. But what if you want to use the same code in an application, without an AI agent? Today, there is no standard way for an application to find that code and know how to use it. You have to integrate it yourself.

This extension adds that missing information using [Common Workflow Language (CWL)](https://www.commonwl.org/), an open standard. A CWL file tells an application:

- Which piece of code to run.
- What the code needs, such as text or a file.
- What the code gives back, such as a number or a new file.

Add a CWL file to your skill and point to it from SKILL.md. Applications that support this extension can then run your code directly. AI agents can still use the skill as before.

[Start here](https://w3id.org/open-cwl-extensions/agent-skills/) · [Describe your code with the builder](https://w3id.org/open-cwl-extensions/agent-skills/builder.html) · [Use an AI to help](https://w3id.org/open-cwl-extensions/agent-skills/#with-ai)

The [W3ID registration](https://github.com/perma-id/w3id.org/pull/7492) is pending; the GitHub Pages deployment remains available in the meantime.

## A first tool in three small files

**SKILL.md** — tell an AI what your skill does, and point to its tools:

```yaml
---
name: text-tools
description: Count words in text.
metadata:
  cwl-tools: tools.cwl
---

Count words by splitting trimmed text on whitespace.
```

**text.mjs** — the code that does the work:

```javascript
export function countWords({ text }) {
  return { count: text.trim() ? text.trim().split(/\s+/).length : 0 };
}
```

**tools.cwl** — tell an app how to use the code:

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

In this example, the code takes a piece of text and returns a number. The independent [CWL Operation Bindings](https://github.com/open-cwl-extensions/cwl-operation-bindings) extension tells the application how to run the JavaScript function in a browser. The application must support that binding. Your code does not need a special library from this project.

## What's in this repository?

- [Specification](spec/specification.md): the rules that tell applications how to find CWL files in skills.
- [Examples](examples/): complete skills you can read and try.
- [Developer skill](skill-add-cwl-tools/SKILL.md): teach your AI how to add CWL to a skill.
- [Validator](validator/): check that applications can find your CWL file, code files and named exports, without running the code.
- [Website](docs/): plain-language guide and interactive CWL builder.

## Check your skill

From a checkout of this repository, with Node.js 22 or newer:

```sh
npm ci
npm run validate -- examples/text-tools
npm test
```

Replace the example path with your skill folder. The checker looks for the CWL file and checks that the referenced JavaScript files and named exports exist. It also checks some basic parts of the skill and CWL file. It does not validate the whole CWL or Agent Skills standard; see [what is checked](validator/README.md).

## Status

Experimental independent proposal, originally developed by Research Bricks and now maintained under Open CWL Extensions. It is not an official Agent Skills or CWL standard. The first target is CWL Operations with the ECMAScript module-worker binding; other CWL process types can be described but execution support depends on the host. A stable version, licensing and any upstream standardization remain future decisions.

Read the [Agent Skills specification](https://agentskills.io/specification), [CWL specification](https://www.commonwl.org/v1.2/), and [binding specification](https://w3id.org/open-cwl-extensions/operation-bindings/). The older JSON-format experiment is separate and is not the basis for this format.
