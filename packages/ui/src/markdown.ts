/** Drop a leading `# title` heading that repeats the node title already shown in the header. */
export function stripDuplicateHeading(body: string, title: string): string {
  const newline = body.indexOf("\n");
  const first = (newline === -1 ? body : body.slice(0, newline)).trim();
  if (first !== `# ${title.trim()}`) return body;
  return body.slice(newline === -1 ? body.length : newline + 1).replace(/^\s*\n/, "");
}
