// Reads the documents SOURCES.md records with an address, a byte size and a
// SHA-256, and compares a downloaded copy with that record.
//
// SOURCES.md records a document in one of two ways:
//
//   prose   **2,885,869 bytes.** SHA-256
//           `76d4…7f68`.
//           [Legislative report draft PDF](https://…)
//
//   a row   | [title](https://…) | 271,669 | `95a2…ea16` |
//
// In prose the size and the hash come first, in either order, and the link is
// the first one after the hash. Every 64-digit hash in the file must end up in
// a parsed document: one that does not is reported as an error, so a change of
// format cannot quietly drop a source from the check.
import { createHash } from 'node:crypto';

const HASH = /`([0-9a-f]{64})`/gi;
/** A SHA-256 however it is written, to account for every one in the file. */
const ANY_HASH = /(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])/gi;
const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
const BYTES = /\b(\d{1,3}(?:,\d{3})+|\d+)\s+bytes\b/gi;
const ROW = /^\|\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*\|\s*(\d{1,3}(?:,\d{3})+|\d+)\s*\|\s*`([0-9a-f]{64})`\s*\|\s*$/i;

const BLANK_LINE = /\n[ \t]*\n/;
const number = (text) => Number(text.replace(/,/g, ''));
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/** The file as its "## " sections, each with its heading and the line it starts on. */
function sections(markdown) {
  const parts = [];
  let current = { heading: '(before the first heading)', line: 1, lines: [] };
  markdown.split('\n').forEach((text, index) => {
    const heading = text.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      parts.push(current);
      current = { heading: heading[1], line: index + 1, lines: [] };
    } else {
      current.lines.push({ text, line: index + 1 });
    }
  });
  parts.push(current);
  return parts;
}

/**
 * Parses SOURCES.md. Returns `{ documents, errors }`.
 *
 * A document is `{ title, url, bytes, sha256, section, line, format }`. The
 * same address recorded twice with the same size and hash is one document; with
 * different ones it is an error. `errors` are sentences; any error means the
 * file must not be trusted to list every source.
 */
export function parseSources(markdown) {
  const documents = [];
  const errors = [];
  // Every hash that became a document or an error; any other is reported in its section.
  const accounted = new Set();
  const fail = (hash, message) => {
    accounted.add(hash.toLowerCase());
    errors.push(message);
  };
  const add = (found) => {
    accounted.add(found.sha256);
    const earlier = documents.find((d) => d.url === found.url);
    if (!earlier) documents.push(found);
    else if (earlier.bytes !== found.bytes || earlier.sha256 !== found.sha256) {
      errors.push(`"${found.section}", line ${found.line}: ${found.url} is recorded with a different size or hash than in "${earlier.section}" (line ${earlier.line}).`);
    }
  };

  for (const section of sections(markdown)) {
    // Table rows first; what is left is prose.
    const prose = [];
    for (const { text, line } of section.lines) {
      const isRow = text.trimStart().startsWith('|');
      const inRow = isRow ? [...text.matchAll(HASH)].length : 0;
      if (!isRow) {
        prose.push({ text, line });
        continue;
      }
      if (!inRow) continue;
      const row = text.trim().match(ROW);
      if (!row || inRow !== 1) {
        const hash = text.match(/[0-9a-f]{64}/i)[0];
        fail(hash, `"${section.heading}", line ${line}: the table row with the SHA-256 \`${hash.slice(0, 8)}…\` is not "| [title](https://…) | bytes | \`hash\` |".`);
        continue;
      }
      add({ title: row[1], url: row[2], bytes: number(row[3]), sha256: row[4].toLowerCase(), section: section.heading, line, format: 'table' });
    }

    const text = prose.map((p) => p.text).join('\n');
    const lineAt = (index) => prose[lineOf(text, index) - 1].line;
    const found = [...text.matchAll(HASH)];
    found.forEach((match, i) => {
      const line = lineAt(match.index);
      // A document's size, hash and link share one paragraph: the link is looked for from
      // the hash to the next hash or blank line, the size from the previous document's link.
      const rest = text.slice(match.index, found[i + 1]?.index ?? text.length);
      const after = rest.split(BLANK_LINE)[0];
      const link = [...after.matchAll(LINK)][0];
      if (!link) {
        fail(match[1], `"${section.heading}", line ${line}: the SHA-256 \`${match[1].slice(0, 8)}…\` has no link to its document after it in the same paragraph.`);
        return;
      }
      const previous = found[i - 1];
      const previousLink = previous ? [...text.slice(previous.index, match.index).matchAll(LINK)][0] : undefined;
      const before = text.slice(0, match.index);
      const paragraph = before.length - before.split(BLANK_LINE).at(-1).length;
      const start = Math.max(paragraph, previous ? previous.index + (previousLink ? previousLink.index + previousLink[0].length : 0) : 0);
      const sizesBefore = [...text.slice(start, match.index).matchAll(BYTES)];
      const sizesAfter = [...after.slice(0, link.index).matchAll(BYTES)];
      const size = sizesBefore.at(-1) ?? sizesAfter[0];
      if (!size) {
        fail(match[1], `"${section.heading}", line ${line}: the SHA-256 \`${match[1].slice(0, 8)}…\` has no "N bytes" beside it in the same paragraph.`);
        return;
      }
      add({ title: link[1], url: link[2], bytes: number(size[1]), sha256: match[1].toLowerCase(), section: section.heading, line, format: 'prose' });
    });

    // Whatever the two formats did not claim: a hash written another way (no backticks, a
    // list, a new layout) is an error in its section, never a source quietly left out.
    for (const { text: lineText, line } of section.lines) {
      for (const [hash] of lineText.matchAll(ANY_HASH)) {
        if (accounted.has(hash.toLowerCase())) continue;
        fail(hash, `"${section.heading}", line ${line}: the SHA-256 \`${hash.slice(0, 8)}…\` is not recorded in a format this check reads, so no document could be read for it.`);
      }
    }
  }
  return { documents, errors };
}

/** Documents whose title, address or section contains the text, whatever its case. */
export function filterDocuments(documents, text) {
  if (!text) return documents;
  const needle = text.toLowerCase();
  return documents.filter((d) => [d.title, d.url, d.section].some((field) => field.toLowerCase().includes(needle)));
}

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/**
 * Compares a downloaded body with the record.
 *
 * A server that answers 200 with a web page where a PDF or a data file was
 * recorded (a block page, a "moved" page) has not sent the document: that is
 * 'unreachable', not 'changed'.
 */
export function compareDownload(document, { bytes, contentType = '' }) {
  const recordedAsPage = /\.(html?|aspx)([?#]|$)/i.test(document.url);
  const head = Buffer.from(bytes.subarray(0, 512)).toString('latin1').trimStart().toLowerCase();
  const looksLikePage = /text\/html/i.test(contentType) || head.startsWith('<!doctype html') || head.startsWith('<html');
  if (looksLikePage && !recordedAsPage) {
    return { outcome: 'unreachable', detail: `the server sent a web page (${contentType || 'no content type'}, ${bytes.length.toLocaleString('en-US')} bytes), not the document` };
  }
  const hash = sha256(bytes);
  if (hash === document.sha256 && bytes.length === document.bytes) return { outcome: 'match', detail: '' };
  const parts = [];
  if (bytes.length !== document.bytes) parts.push(`size ${bytes.length.toLocaleString('en-US')} bytes, recorded ${document.bytes.toLocaleString('en-US')}`);
  if (hash !== document.sha256) parts.push(`SHA-256 ${hash}, recorded ${document.sha256}`);
  return { outcome: 'changed', detail: parts.join('; ') };
}

/** 0 all match, 1 a document changed, 2 none changed but some could not be fetched. */
export function exitCode(results) {
  if (results.some((r) => r.outcome === 'changed')) return 1;
  if (results.some((r) => r.outcome === 'unreachable')) return 2;
  return 0;
}
