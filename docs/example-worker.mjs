import { countWords } from './examples/text-tools/text.mjs';
self.onmessage = ({ data }) => self.postMessage(countWords(data));
