import { readFileSync } from 'node:fs';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

/** The lockfile's two statements of the project's own version, beside package.json's. */
export function lockfileVersions(lock) {
  return [lock.version, lock.packages?.['']?.version];
}

describe('the version in package-lock.json', () => {
  it('is the one in package.json, in both places the lockfile states it', () => {
    const { version, name } = json('package.json');
    const lock = json('package-lock.json');
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(lock.name).toBe(name);
    expect(lockfileVersions(lock)).toEqual([version, version]);
  });

  it('would be caught at the 0.0.0 the lockfile used to carry', () => {
    const { version } = json('package.json');
    const stale = { version: '0.0.0', packages: { '': { version: '0.0.0' } } };
    expect(lockfileVersions(stale)).not.toEqual([version, version]);
    // One of the two left behind is caught as well.
    expect(lockfileVersions({ version, packages: { '': { version: '0.0.0' } } })).not.toEqual([version, version]);
    expect(lockfileVersions({ version, packages: {} })).not.toEqual([version, version]);
  });
});
