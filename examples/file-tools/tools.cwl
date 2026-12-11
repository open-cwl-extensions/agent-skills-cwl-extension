cwlVersion: v1.2
class: Operation
id: "#uppercase-file"
label: Make a text file uppercase
doc: Read a plain text file and return a new uppercase text file.
$namespaces:
  binding: "https://w3id.org/open-cwl-extensions/operation-bindings/#"
requirements:
  binding:ECMAScriptModuleWorker:
    module: text.mjs
    export: uppercaseFile
inputs:
  document:
    type: File
    label: Text file
outputs:
  result:
    type: File
    label: Updated text file
