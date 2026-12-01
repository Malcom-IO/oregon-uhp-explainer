// Downloads each document SOURCES.md records with an address, a byte size and
// a SHA-256, and compares the copy with the record:
//
//   npm run sources:verify                 every document
//   npm run sources:verify -- brief        only those whose title, address or section has "brief"
//   npm run sources:verify -- --list       what would be checked, without the network
//
// It reports three things apart, because they call for different work:
//   matches      the bytes at the address are the bytes recorded;
//   changed      a document came back with another size or hash;
//   unreachable  no document came back (an error status, a timeout, or a web
//                page where the document used to be). The link may have moved
//                while the document is unchanged.
//
// Exit status: 0 when everything matches, 1 when a document changed, 2 when
// none changed but some could not be fetched, 3 when SOURCES.md could not be
// read in full (a hash that fits neither recorded format) or the arguments are
// wrong.
//
// It uses the network, so it is not part of "npm test" or of any workflow. The
// requests go one at a time, with a pause between them, and send nothing but a
// plain browser-style User-Agent (oregon.gov refuses some other clients).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareDownload, exitCode, filterDocuments, parseSources } from './lib/sources.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const TIMEOUT_MS = 90_000;
const PAUSE_MS = 1_000;

const args = process.argv.slice(2);
const flags = args.filter((arg) => arg.startsWith('--'));
const words = args.filter((arg) => !arg.startsWith('--'));
const unknown = flags.filter((flag) => flag !== '--list');
if (unknown.length || words.length > 1) {
  console.error(`Usage: node scripts/verify-sources.mjs [--list] [text to filter by]${unknown.length ? `\nUnknown option: ${unknown.join(', ')}` : ''}`);
  process.exit(3);
}

const { documents, errors } = parseSources(readFileSync(join(ROOT, 'SOURCES.md'), 'utf8'));
if (errors.length) {
  console.error('SOURCES.md could not be read in full, so nothing was checked:');
  for (const error of errors) console.error(`  ${error}`);
  console.error('Record each document as prose ("**N bytes.** SHA-256 `hash`." then its link) or as a table row ("| [title](url) | N | `hash` |"), or teach scripts/lib/sources.mjs the new format.');
  process.exit(3);
}
const chosen = filterDocuments(documents, words[0]);
if (!chosen.length) {
  console.error(words[0] ? `No recorded document matches "${words[0]}".` : 'SOURCES.md records no document with an address, a size and a SHA-256.');
  process.exit(3);
}

const describe = (d) => `${d.title}\n    ${d.url}\n    ${d.bytes.toLocaleString('en-US')} bytes, SHA-256 ${d.sha256} (SOURCES.md line ${d.line}, "${d.section}")`;

if (flags.includes('--list')) {
  console.log(`${chosen.length} of ${documents.length} recorded documents:`);
  for (const d of chosen) console.log(`  ${describe(d)}`);
  process.exit(0);
}

async function download(url) {
  const response = await fetch(url, {
    redirect: 'follow',
    headers: { 'user-agent': USER_AGENT, accept: '*/*' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    await response.body?.cancel();
    return { failed: `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}` };
  }
  return { bytes: new Uint8Array(await response.arrayBuffer()), contentType: response.headers.get('content-type') ?? '' };
}

const results = [];
for (const [index, document] of chosen.entries()) {
  if (index) await new Promise((done) => setTimeout(done, PAUSE_MS));
  let result;
  try {
    const got = await download(document.url);
    result = got.failed ? { outcome: 'unreachable', detail: got.failed } : compareDownload(document, got);
  } catch (error) {
    const cause = error.cause?.code ?? error.cause?.message;
    result = { outcome: 'unreachable', detail: error.name === 'TimeoutError' ? `no answer within ${TIMEOUT_MS / 1000} seconds` : `${error.message}${cause ? ` (${cause})` : ''}` };
  }
  results.push({ document, ...result });
  console.log(`${result.outcome.padEnd(11)} ${document.title}${result.detail ? `\n            ${result.detail}` : ''}`);
}

const of = (outcome) => results.filter((r) => r.outcome === outcome);
console.log(`\n${results.length} checked: ${of('match').length} match, ${of('changed').length} changed, ${of('unreachable').length} unreachable.`);
for (const [outcome, title] of [
  ['changed', 'Changed (the address now serves different bytes; compare the document before any figure moves):'],
  ['unreachable', 'Unreachable (no document came back; the link may have moved while the document is unchanged):'],
]) {
  if (!of(outcome).length) continue;
  console.log(`\n${title}`);
  for (const { document, detail } of of(outcome)) console.log(`  ${describe(document)}\n    ${detail}`);
}
process.exit(exitCode(results));
