const button = document.getElementById('count');
const output = document.getElementById('count-result');
button.addEventListener('click', () => {
  button.disabled = true;
  let worker;
  let timer;
  function finish(message) {
    clearTimeout(timer);
    worker?.terminate();
    output.textContent = message;
    button.disabled = false;
  }
  try {
    worker = new Worker(new URL('./example-worker.mjs', import.meta.url), { type: 'module' });
    timer = setTimeout(() => finish('The example timed out.'), 5000);
    worker.onmessage = ({ data }) => finish('Word count: ' + data.count);
    worker.onerror = () => finish('Could not run the example in this browser.');
    worker.postMessage({ text: document.getElementById('sample').value });
  } catch (error) {
    finish(error.message);
  }
});
