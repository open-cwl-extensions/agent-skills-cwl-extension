# Check your skill

From the repository root, with Node.js 22+:

```sh
npm ci
npm run validate -- /path/to/skill
```

The local checker accepts a folder or SKILL.md path. It checks the metadata, safely resolves the CWL file, discovers a single process or a packed graph, and statically checks the ECMAScriptModuleWorker declarations, module files and named exports using Node's module parser. It does not run code.

The discovery check requires a declared CWL version, but does not restrict it to v1.2. For versions other than v1.2, it reports discovery only and warns that version-specific validation and execution are not covered. The checker does not establish that an unfamiliar version or process class is valid CWL. Use the appropriate official CWL validator for the declared version.

For simplicity, the initial browser profile checks CWL v1.2, including the common CWL primitive types, arrays and unions, named ports, and the known worker binding. Other standard process classes or unsupported features are reported as not covered; they may still be valid CWL. It is a discovery/profile checker, not a complete CWL parser or type checker. External CWL imports/includes and full Schema Salad extension validation are not implemented. Dynamic imports and runtime behavior are not inspected. A passed check is not a security guarantee.

For the full base formats also use [skills-ref](https://agentskills.io/specification#validation) and [CWL reference tooling](https://www.commonwl.org/). A stock CWL validator may reject the experimental binding until it is given its extension schema. Do not remove the required binding merely to make validation pass. Full upstream integration is future work.
