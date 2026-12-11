# Agent Skills CWL Extension

**Extend Agent Skills with Common Workflow Language (CWL) so applications can find and run the code inside them, without needing an AI agent.**

An [Agent Skill](https://agentskills.io/) is a folder with instructions that teach an AI agent how to do a task. It can also contain code.

Normally, an AI agent reads the instructions and works out how to use that code. But what if you want to use the same code in an application, without an AI agent? Today, there is no standard way for an application to find that code and know how to use it. You have to integrate it yourself.

This extension adds that missing information using [Common Workflow Language (CWL)](https://www.commonwl.org/). Add a CWL file that describes your code, its inputs and its outputs. Then point to it from the metadata in your SKILL.md:

```yaml
metadata:
  cwl-tools: tools.cwl
```

Compatible applications can discover and run the described processes. AI agents can still use the skill as before. Any valid CWL version and process class is allowed, including ordinary command-line tools. Execution depends on the CWL versions, process classes and extensions supported by the host. The browser binding examples use CWL v1.2.

## Specification

- [Published specification](https://w3id.org/open-cwl-extensions/agent-skills/)
- [Specification source](docs/index.md)
- [Complete examples](examples/)
- [CWL Operation Bindings](https://w3id.org/open-cwl-extensions/operation-bindings/)

The [W3ID registration](https://github.com/perma-id/w3id.org/pull/7492) is pending; the [GitHub Pages deployment](https://open-cwl-extensions.github.io/agent-skills-cwl-extension/) remains available in the meantime.

## Reference tools

The [validator](validator/) checks local discovery and supported browser module-worker declarations without executing skill code. It is not a full CWL validator. The [developer skill](skill-add-cwl-tools/) provides instructions for adding CWL to an existing skill.

From a checkout, with Node.js 22 or newer:

```sh
npm ci
npm test
npm run validate -- examples/text-tools examples/file-tools
```

The interactive builder and browser demo are preserved on the [prototype branch](https://github.com/open-cwl-extensions/agent-skills-cwl-extension/tree/prototype-interactive-tools) for possible reuse in Research Bricks. They are not part of this specification website.

## Status

Experimental independent proposal, originally developed by Research Bricks and now maintained under Open CWL Extensions. It is not an official Agent Skills or CWL standard.

See the [Agent Skills specification](https://agentskills.io/specification) and the [CWL specification](https://www.commonwl.org/) for the underlying standards.
