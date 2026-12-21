// node tree/.github/scripts/verify-and-publish.mjs <assets dir>, from the release-npm workflow on a published Release.
// Checks every Release file against manifest.json, then that this run may publish every package (identity
// exchange), and only then publishes each tarball unchanged.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REGISTRY = 'https://registry.npmjs.org/';
const VERSION = '(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)';
const RELEASE_REF = new RegExp('^refs/tags/v(' + VERSION + ')$');
const SHA256 = /^[0-9a-f]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const REPOSITORY = /^[A-Za-z0-9_.-]+[/][A-Za-z0-9_.-]+$/;
const MANIFEST = 'manifest.json';
const NEWLINE = String.fromCharCode(10);
const TAB = String.fromCharCode(9);

const fail = (message) => {
  throw new Error(message);
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const escapedName = (name) => name.replace('/', '%2f');

// What npm pack names a package's tarball: @scope/name at 1.2.3 is scope-name-1.2.3.tgz.
const tarballName = (name, version) => name.replace(/^@/, '').replace('/', '-') + '-' + version + '.tgz';

const integrityOf = (bytes) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');

const list = (items) => (items.length === 0 ? 'none' : items.join(', '));

// The tree's public packages: each root workspace whose package.json publishes with public access.
export function treePackages(treeDir, version) {
  const root = readJson(path.join(treeDir, 'package.json'));
  if (!Array.isArray(root.workspaces) || root.workspaces.length === 0) fail('the tree lists no workspaces');
  const packages = [];
  for (const dir of root.workspaces) {
    if (typeof dir !== 'string' || dir.includes('*')) fail('a workspace is not a plain directory: ' + String(dir));
    const pkg = readJson(path.join(treeDir, dir, 'package.json'));
    if (pkg.private === true || !pkg.publishConfig || pkg.publishConfig.access !== 'public') continue;
    if (pkg.version !== version) fail(pkg.name + ' is at ' + pkg.version + ' in the tree, not the tag version ' + version);
    packages.push(pkg.name);
  }
  if (packages.length === 0) fail('the tree has no public package');
  return packages;
}

// Every check before a publish. Returns the tarballs to publish, in the tree's workspace order.
export function verifyAssets({ assetsDir, treeDir, version, git }) {
  const entries = fs.readdirSync(assetsDir, { withFileTypes: true });
  const notFiles = entries.filter((entry) => !entry.isFile()).map((entry) => entry.name);
  if (notFiles.length > 0) fail('the Release files include entries that are not files: ' + list(notFiles));
  const manifest = readJson(path.join(assetsDir, MANIFEST));
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.files) || manifest.files.length === 0) {
    fail(MANIFEST + ' is not a packs manifest');
  }
  const listed = new Map();
  for (const entry of manifest.files) {
    const ok =
      entry &&
      typeof entry.name === 'string' &&
      entry.version === version &&
      typeof entry.sha256 === 'string' &&
      SHA256.test(entry.sha256) &&
      entry.file === tarballName(entry.name, version);
    if (!ok) fail(MANIFEST + ' entry ' + JSON.stringify(entry) + ' names ' + String(entry && entry.name) + ' at ' + version + ' with another file or sha256');
    if (listed.has(entry.file)) fail(MANIFEST + ' lists ' + entry.file + ' twice');
    listed.set(entry.file, entry);
  }
  const present = entries.map((entry) => entry.name).filter((name) => name !== MANIFEST);
  const extra = present.filter((name) => !listed.has(name)).toSorted();
  const missing = [...listed.keys()].filter((name) => !present.includes(name)).toSorted();
  if (extra.length > 0 || missing.length > 0) {
    fail('the Release files do not match ' + MANIFEST + ': extra: ' + list(extra) + '; missing: ' + list(missing));
  }
  const treeSha = git(['-C', treeDir, 'rev-parse', 'HEAD^{tree}']);
  if (manifest.treeSha !== treeSha) fail(MANIFEST + ' is for tree ' + String(manifest.treeSha) + ', not the tagged tree ' + treeSha);
  const treeOrder = treePackages(treeDir, version);
  const expected = treeOrder.toSorted();
  const names = manifest.files.map((entry) => entry.name).toSorted();
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    fail('the ' + MANIFEST + ' packages are not the tree public packages: ' + list(names) + ' against ' + list(expected));
  }
  // In the tree's workspace order, never the Release manifest's own order.
  const byName = new Map(manifest.files.map((entry) => [entry.name, entry]));
  return treeOrder.map((name) => {
    const entry = byName.get(name);
    const file = path.join(assetsDir, entry.file);
    const bytes = fs.readFileSync(file);
    if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) {
      fail('sha256 of ' + entry.file + ' is not the one ' + MANIFEST + ' lists');
    }
    return { name: entry.name, version, file, integrity: integrityOf(bytes) };
  });
}

// The integrity npm holds for name@version, or undefined when that version is not there.
async function publishedIntegrity(fetch, name, version) {
  const response = await fetch(REGISTRY + escapedName(name), {
    headers: { accept: 'application/json', 'cache-control': 'no-cache' },
  });
  if (response.status === 404) return undefined;
  if (!response.ok) fail('reading ' + name + ' from the registry failed: HTTP ' + response.status);
  const packument = await response.json();
  const published = packument && packument.versions && packument.versions[version];
  if (!published) return undefined;
  const integrity = published.dist && published.dist.integrity;
  if (typeof integrity !== 'string') fail(name + '@' + version + ' is on npm with no integrity to compare');
  return integrity;
}

export async function publish({ tarballs, fetch, runNpm, log }) {
  for (const tarball of tarballs) {
    const id = tarball.name + '@' + tarball.version;
    const published = await publishedIntegrity(fetch, tarball.name, tarball.version);
    if (published === tarball.integrity) {
      log(id + " is on npm with this tarball's integrity: done");
      continue;
    }
    if (published !== undefined) {
      fail(id + ' is on npm with another integrity (' + published + ') than this tarball (' + tarball.integrity + '): stopped, nothing more published');
    }
    log('publishing ' + id);
    const args = ['publish', tarball.file, '--access', 'public', '--tag', 'latest', '--provenance', '--registry', REGISTRY];
    const status = runNpm(args);
    if (status !== 0) fail('npm publish of ' + id + ' failed (exit ' + status + ', npm says why above); a rerun counts what is published as done');
    log('published ' + id);
  }
}

// A fresh GitHub ID token for npm, as npm itself asks for one per publish; masked in the run's log before any use.
async function identityToken({ env, fetch, log }) {
  if (!env.ACTIONS_ID_TOKEN_REQUEST_URL || !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN) {
    fail('no identity token to request: the job needs id-token: write');
  }
  const tokenUrl = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  tokenUrl.searchParams.append('audience', 'npm:' + new URL(REGISTRY).hostname);
  const response = await fetch(tokenUrl.href, {
    headers: { accept: 'application/json', authorization: 'Bearer ' + env.ACTIONS_ID_TOKEN_REQUEST_TOKEN },
  });
  let id;
  try {
    id = response.ok ? await response.json() : undefined;
  } catch {
    id = undefined;
  }
  if (!id || typeof id.value !== 'string' || id.value === '') fail('GitHub gave no identity token (HTTP ' + response.status + ')');
  log('::add-mask::' + id.value);
  return id.value;
}

// Exchanges this run's identity for a publish token per package (each token dropped unused), and fails naming every
// package refused, so no package publishes unless every package may.
export async function checkRights({ packages, env, fetch, log }) {
  const refused = [];
  for (const name of packages) {
    const idToken = await identityToken({ env, fetch, log });
    const url = new URL('/-/npm/v1/oidc/token/exchange/package/' + escapedName(name), REGISTRY).href;
    const response = await fetch(url, {
      method: 'POST',
      headers: { accept: 'application/json', authorization: 'Bearer ' + idToken },
    });
    let body;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    // The token itself is dropped here, never logged or kept.
    if (response.ok && body && typeof body.token === 'string' && body.token !== '') {
      log('may publish ' + name);
      continue;
    }
    const message = body && typeof body.message === 'string' ? ' ' + body.message.slice(0, 300) : '';
    log('may not publish ' + name + ': HTTP ' + response.status + message);
    refused.push(name);
  }
  if (refused.length > 0) {
    fail('may not publish ' + refused.length + ' of ' + packages.length + ' packages: ' + list(refused) + '; nothing was published by this run');
  }
}

export async function main(argv, { env, treeDir, fetch, git, runNpm, log }) {
  const [assets] = argv;
  const event = env.GITHUB_EVENT_NAME;
  const ref = env.GITHUB_REF || '';
  if (event === 'release') {
    const tag = RELEASE_REF.exec(ref);
    if (!tag) fail('a release publishes only from a tag v<x.y.z>, not ' + JSON.stringify(ref));
    if (!assets) fail('no Release files directory given');
    const tarballs = verifyAssets({ assetsDir: path.resolve(assets), treeDir, version: tag[1], git });
    const repository = env.GITHUB_REPOSITORY || '';
    if (!REPOSITORY.test(repository)) fail('GITHUB_REPOSITORY is not owner/name: ' + JSON.stringify(repository));
    // ls-remote matches a pattern against the end of each ref name (refs/heads/x/refs/heads/main too), so take
    // only the one line whose ref is exactly main.
    const output = git(['ls-remote', '--heads', 'https://github.com/' + repository + '.git', 'refs/heads/main']);
    const mains = output
      .split(NEWLINE)
      .map((line) => line.split(TAB))
      .filter((fields) => fields.length === 2 && fields[1] === 'refs/heads/main');
    if (mains.length !== 1 || !COMMIT.test(mains[0][0])) fail('public main has no tip to read');
    const tip = mains[0][0];
    if (tip !== env.GITHUB_SHA) fail('the tagged commit ' + String(env.GITHUB_SHA) + ' is not the tip of public main (' + tip + '): latest stays where it is');
    await checkRights({ packages: tarballs.map((tarball) => tarball.name), env, fetch, log });
    await publish({ tarballs, fetch, runNpm, log });
    log('all ' + tarballs.length + ' packages are on npm at ' + tag[1]);
    return;
  }
  fail('unknown event ' + JSON.stringify(event) + ': expected release');
}

const git = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

// npm without any token or identity token from the environment: its credential comes from the run's own
// trusted-publishing exchange alone.
const runNpm = (args) => {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(node_auth_token|npm_token|npm_id_token)$|^npm_config_.*_auth/i.test(key)),
  );
  const result = spawnSync('npm', args, { stdio: 'inherit', env });
  return result.status === null ? 1 : result.status;
};

// Run only as the entry point, compared by real path: a path through a symlink must not skip the run and exit 0.
const realPath = (file) => {
  try {
    return fs.realpathSync(file);
  } catch {
    return undefined;
  }
};
const self = realPath(fileURLToPath(import.meta.url));
if (process.argv[1] && realPath(process.argv[1]) === self) {
  main(process.argv.slice(2), {
    env: process.env,
    treeDir: path.resolve(path.dirname(self), '..', '..'),
    fetch: globalThis.fetch,
    git,
    runNpm,
    log: (line) => console.log(line),
  }).catch((error) => {
    console.error('verify-and-publish: ' + (error instanceof Error ? error.message : String(error)));
    process.exitCode = 1;
  });
}
