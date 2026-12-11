cwlVersion: v1.2
$namespaces:
  binding: "https://open-cwl-extensions.github.io/cwl-operation-bindings/#"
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
