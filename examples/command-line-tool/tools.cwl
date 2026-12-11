cwlVersion: v1.0
class: CommandLineTool
baseCommand: echo
inputs:
  message:
    type: string
    inputBinding:
      position: 1
stdout: output.txt
outputs:
  result:
    type: File
    outputBinding:
      glob: output.txt
