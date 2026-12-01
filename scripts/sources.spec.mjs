import { readFileSync } from 'node:fs';
import { compareDownload, exitCode, filterDocuments, parseSources, sha256 } from './lib/sources.mjs';

const A = 'a'.repeat(64);
const B = 'b'.repeat(64);
const C = 'c'.repeat(64);
const D = 'd'.repeat(64);

const PROSE = `# Sources

Intro, with a [link that is not a document](https://example.org/page.aspx).

## Legislative Report

Draft dated October 13. The cover marks this copy as a draft. **2,885,869 bytes.** SHA-256
\`${A}\`.
[Legislative report draft PDF](https://example.org/report.pdf)

| Location | What it provides | Use |
| --- | --- | --- |
| Table E2, p. 18 | Projected population | [statewide](src/model/uhp-statewide.ts) |

## Revised Brief

Dated October 22. **986,291 bytes.** SHA-256
\`${B}\`, fetched November 22, 2026.
[October 22 Legislative Brief PDF](https://example.org/brief.pdf)
`;

const TABLE = `## Version check

The [meeting archive](https://example.org/archive.aspx) points to the same files.

| Document and version | Bytes | SHA-256 |
| --- | ---: | --- |
| [Executive Summary draft](https://example.org/summary.pdf) | 369,250 | \`${C}\` |
| [Brief, October 22 revision](https://example.org/brief.pdf) | 986,291 | \`${B}\` |
`;

describe('reading SOURCES.md', () => {
  it('reads a document recorded in prose: size, hash, then the first link after the hash', () => {
    const { documents, errors } = parseSources(PROSE);
    expect(errors).toEqual([]);
    expect(documents).toEqual([
      { title: 'Legislative report draft PDF', url: 'https://example.org/report.pdf', bytes: 2885869, sha256: A, section: 'Legislative Report', line: 8, format: 'prose' },
      { title: 'October 22 Legislative Brief PDF', url: 'https://example.org/brief.pdf', bytes: 986291, sha256: B, section: 'Revised Brief', line: 18, format: 'prose' },
    ]);
  });

  it('reads a document recorded as a table row, and counts one recorded twice once', () => {
    const { documents, errors } = parseSources(`${PROSE}\n${TABLE}`);
    expect(errors).toEqual([]);
    expect(documents.map((d) => [d.title, d.bytes, d.sha256, d.format])).toEqual([
      ['Legislative report draft PDF', 2885869, A, 'prose'],
      ['October 22 Legislative Brief PDF', 986291, B, 'prose'],
      ['Executive Summary draft', 369250, C, 'table'],
    ]);
  });

  it('reads two prose documents in one section, and a size written after the hash', () => {
    const { documents, errors } = parseSources(`## Two\n\nFirst. **10 bytes.** SHA-256 \`${A}\`.\n[One](https://example.org/1.pdf)\n\nSecond. SHA-256 \`${B}\`, 2,000 bytes.\n[Two](https://example.org/2.csv)\n`);
    expect(errors).toEqual([]);
    expect(documents.map((d) => [d.url, d.bytes])).toEqual([['https://example.org/1.pdf', 10], ['https://example.org/2.csv', 2000]]);
  });

  it('fails on a section whose hash fits neither format, and still reads the others', () => {
    const planted = [
      `## Hash without backticks\n\nSize: 1,234 bytes\nSHA-256: ${D}\nURL: https://example.org/new.pdf\n`,
      `## No link\n\n**1,234 bytes.** SHA-256 \`${D}\`. The file is on the Board's site.\n`,
      `## Link in another paragraph\n\n**1,234 bytes.** SHA-256 \`${D}\`.\n\nSee [the archive](https://example.org/archive.aspx).\n`,
      `## No size\n\nSHA-256 \`${D}\`.\n[New PDF](https://example.org/new.pdf)\n`,
      `## Size in another paragraph\n\n1,234 bytes.\n\nSHA-256 \`${D}\`.\n[New PDF](https://example.org/new.pdf)\n`,
      `## Row with the columns moved\n\n| PDF | SHA-256 | Bytes |\n| --- | --- | ---: |\n| [New PDF](https://example.org/new.pdf) | \`${D}\` | 1,234 |\n`,
      `## Row with a relative link\n\n| PDF | Bytes | SHA-256 |\n| --- | ---: | --- |\n| [New PDF](docs/new.pdf) | 1,234 | \`${D}\` |\n`,
      `## Hash in a list\n\n- [New PDF](https://example.org/new.pdf), 1,234 bytes, \`${D}\`\n`,
    ];
    for (const section of planted) {
      const result = parseSources(`${PROSE}\n${section}`);
      expect(result.errors, section).toHaveLength(1);
      expect(result.errors[0], section).toContain(section.match(/^## (.+)$/m)[1]);
      expect(result.errors[0], section).toContain(D.slice(0, 8));
      expect(result.documents, section).toHaveLength(2);
    }
  });

  it('fails when one address is recorded with two different hashes', () => {
    const { errors } = parseSources(`${PROSE}\n${TABLE.replace(B, D)}`);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/"Version check", line 28: https:\/\/example\.org\/brief\.pdf is recorded with a different size or hash than in "Revised Brief" \(line 18\)/);
  });

  it('filters by title, address or section', () => {
    const { documents } = parseSources(`${PROSE}\n${TABLE}`);
    expect(filterDocuments(documents, 'BRIEF').map((d) => d.sha256)).toEqual([B]);
    expect(filterDocuments(documents, 'summary.pdf').map((d) => d.sha256)).toEqual([C]);
    expect(filterDocuments(documents, 'version check').map((d) => d.sha256)).toEqual([C]);
    expect(filterDocuments(documents, undefined)).toHaveLength(3);
    expect(filterDocuments(documents, 'no such thing')).toEqual([]);
  });

  it('reads the real SOURCES.md in full: every SHA-256 in it belongs to a document', () => {
    const text = readFileSync(new URL('../SOURCES.md', import.meta.url), 'utf8');
    const { documents, errors } = parseSources(text);
    expect(errors).toEqual([]);
    const inFile = new Set([...text.matchAll(/[0-9a-f]{64}/gi)].map((m) => m[0].toLowerCase()));
    expect(new Set(documents.map((d) => d.sha256))).toEqual(inFile);
    expect(documents.length).toBeGreaterThanOrEqual(13);
    for (const d of documents) expect(d.bytes).toBeGreaterThan(1000);
  });
});

describe('comparing a download with its record', () => {
  const bytes = new TextEncoder().encode('%PDF-1.7 the document');
  const document = { title: 'Report', url: 'https://example.org/report.pdf', bytes: bytes.length, sha256: sha256(bytes) };

  it('tells a match, a changed document and a page served in its place apart', () => {
    expect(compareDownload(document, { bytes, contentType: 'application/pdf' })).toEqual({ outcome: 'match', detail: '' });

    const revised = new TextEncoder().encode('%PDF-1.7 the document, revised');
    const changed = compareDownload(document, { bytes: revised, contentType: 'application/pdf' });
    expect(changed.outcome).toBe('changed');
    expect(changed.detail).toContain(`size ${revised.length} bytes, recorded ${bytes.length}`);
    expect(changed.detail).toContain(`SHA-256 ${sha256(revised)}, recorded ${document.sha256}`);

    // Same size, other bytes: still changed.
    const swapped = new TextEncoder().encode('%PDF-1.7 the documenT');
    expect(compareDownload(document, { bytes: swapped, contentType: 'application/pdf' }).detail).toMatch(/^SHA-256 /);

    // A block page or a "moved" page answered with 200 is not a changed document.
    const page = new TextEncoder().encode('<!DOCTYPE html><html><title>Access denied</title></html>');
    expect(compareDownload(document, { bytes: page, contentType: 'text/html; charset=utf-8' }).outcome).toBe('unreachable');
    expect(compareDownload(document, { bytes: page, contentType: 'application/octet-stream' }).outcome).toBe('unreachable');
    // Unless a web page is what was recorded.
    expect(compareDownload({ ...document, url: 'https://example.org/meetings.aspx' }, { bytes: page, contentType: 'text/html' }).outcome).toBe('changed');
  });

  it('gives each kind of finding its own exit status', () => {
    const r = (outcome) => ({ outcome });
    expect(exitCode([r('match'), r('match')])).toBe(0);
    expect(exitCode([r('match'), r('unreachable')])).toBe(2);
    expect(exitCode([r('match'), r('changed')])).toBe(1);
    expect(exitCode([r('unreachable'), r('changed')])).toBe(1);
  });
});
