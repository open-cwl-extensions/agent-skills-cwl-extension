export async function uppercaseFile({ document }) {
  return { result: new File([(await document.text()).toUpperCase()], document.name, { type: 'text/plain' }) };
}
