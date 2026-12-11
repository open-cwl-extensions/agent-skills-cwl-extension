---
layout: default
title: Agent Skills CWL Extension
---

# Agent Skills CWL Extension

Extend Agent Skills with Common Workflow Language (CWL) so applications can find and run the code inside them, without needing an AI agent.

An [Agent Skill](https://agentskills.io/) is a folder with instructions that teach an AI agent how to do a task. It can also contain code. Normally, an AI agent works out how to use that code.

With this extension, you add a [CWL](https://www.commonwl.org/) file that tells a compatible application which code to run, what it needs and what it gives back. AI agents can still use the skill as before.

[Source repository and issues](https://github.com/open-cwl-extensions/agent-skills-cwl-extension) · [Examples](https://github.com/open-cwl-extensions/agent-skills-cwl-extension/tree/main/examples) · [CWL Operation Bindings](https://w3id.org/open-cwl-extensions/operation-bindings/)

## Specification

**Status: experimental draft 0.1.** This is an independent proposal built on [Agent Skills](https://agentskills.io/specification) and [Common Workflow Language (CWL) v1.2](https://www.commonwl.org/v1.2/). It is not part of either upstream standard.

This extension lets a skill make CWL processes discoverable by compatible applications. CWL defines the processes, their inputs and outputs, and how they connect. This document defines only how a skill exposes them.

### 1. Discovery

An Agent Skill MAY expose CWL processes by adding the optional string key `cwl-tools` to its SKILL.md YAML frontmatter metadata.

```yaml
---
name: text-tools
description: Count words in text.
metadata:
  cwl-tools: tools.cwl
---
```

The value MUST be a nonempty skill-root-relative path to a CWL v1.2 document (YAML or JSON). The recommended filename is `tools.cwl`. Other filenames are allowed. The value MUST NOT be an inline document, list, absolute path, remote URL, query or fragment. It and any required local resources MUST remain within the skill package after path and symlink resolution. The key is distinct from the Agent Skills `allowed-tools` field, which concerns tool permissions.

If the key is absent, the extension exposes no processes. A skill with or without this key remains a regular Agent Skill; its instructions are not replaced by the executable tools.

### 2. Exposed processes

The referenced document MUST declare `cwlVersion: v1.2` and be a valid CWL process document or packed CWL document under the applicable schemas.

- For a single top-level process, expose that process. Its CWL ID, if declared, identifies it; otherwise its document URI identifies it.
- For a packed document with `$graph`, expose each top-level process in the graph by its explicit unique CWL ID. Embedded processes inside workflow steps are not separately exposed. Use the CWL document URI and fragment to refer to an individual process.

This is a discovery rule, not a change to CWL's entrypoint selection. A standard CWL runner still follows its own fragment and `#main` rules when executing a packed document.

Valid CWL process classes include Operation, CommandLineTool, ExpressionTool and Workflow. A host MAY support a subset. It MUST NOT claim an unsupported process is executable. A host SHOULD retain the exact package version or digest, process URI and effective inputs in saved workflows or run records.

#### One tool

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

#### Several tools

```yaml
cwlVersion: v1.2
$namespaces:
  binding: "https://w3id.org/open-cwl-extensions/operation-bindings/#"
$graph:
  - class: Operation
    id: "#count-words"
    label: Count words
    doc: Count the words in a piece of text.
    requirements:
      binding:ECMAScriptModuleWorker:
        module: text.mjs
        export: countWords
    inputs:
      text: string
    outputs:
      count: int
  - class: Operation
    id: "#uppercase"
    label: Make text uppercase
    doc: Change letters to uppercase.
    requirements:
      binding:ECMAScriptModuleWorker:
        module: text.mjs
        export: uppercase
    inputs:
      text: string
    outputs:
      result: string
```

### 3. Execution

Use standard CWL for inputs, outputs, labels, defaults, types and workflows. A tool can receive text, numbers, booleans, files and arrays using standard CWL syntax. Do not add a separate settings schema or a new file datatype.

The extension does not define an execution engine. A CWL Operation specifies an interface; its implementation is chosen by an execution binding. The initial browser profile uses the independent [ECMAScriptModuleWorker binding](https://w3id.org/open-cwl-extensions/operation-bindings/):

```yaml
requirements:
  binding:ECMAScriptModuleWorker:
    module: text.mjs
    export: countWords
```

Its namespace must resolve to `https://w3id.org/open-cwl-extensions/operation-bindings/#`. This is the canonical W3ID namespace for the binding; its [registration](https://github.com/perma-id/w3id.org/pull/7492) has been submitted. The binding is still experimental. Earlier GitHub Pages namespace IRIs are not aliases and must be explicitly updated in older CWL documents. Follow the binding's own specification for module resolution, runtime mapping, file handling, and security. Unknown required execution extensions MUST prevent execution. An ordinary CWL runner may reject unfamiliar requirements; the binding needs explicit support.

Standard CWL File objects and native browser File objects are not identical; the runtime binding handles this mapping. CWL format identifiers are not automatically MIME wildcards. Do not introduce a custom MIME matching rule in the discovery extension.

### 4. Validation

Validate the underlying skill against Agent Skills and the referenced documents against CWL, including the schema for any required extension. Check the discovery key, local path safety, process identities, and applicable binding declarations. Do not evaluate untrusted implementation code during static validation.

The initial reference CLI is a local discovery and module-worker profile checker, not a complete CWL validator. It supports self-contained YAML/JSON process descriptions and the binding above, verifies local module paths and static named exports, and reports unsupported features separately. Full upstream validator integration, resolution of arbitrary CWL imports, workflow type checking, and execution conformance are not provided yet. See the [validator scope](https://github.com/open-cwl-extensions/agent-skills-cwl-extension/tree/main/validator).

### 5. Scope

This extension introduces one metadata key and a discovery convention. It does not redefine CWL, provide a new tool schema, require Research Bricks, or mandate a particular execution runtime. It does not define agent-driven tasks, user-interface layouts, MCP transport or model execution policies.

Use the [official Agent Skills specification](https://agentskills.io/specification), [CWL specification](https://www.commonwl.org/v1.2/), and [CWL Operation Bindings](https://w3id.org/open-cwl-extensions/operation-bindings/) for those respective contracts.
