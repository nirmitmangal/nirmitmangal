import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectGitHubData,
  fetchAllGraphQLRepos,
  fetchAllRestRepos,
  selectFeaturedProjects,
} from '../profile/fetch.mjs';
import { renderMetrics } from '../scripts/build-readme.ts';
import { THEMES } from '../scripts/tokens.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function jsonResponse(body, status = 200, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k) => headers[k.toLowerCase()] ?? null },
    async json() {
      return body;
    },
    async text() {
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  };
}

test('fetchAllRestRepos paginates until a partial page is returned', async () => {
  const page1 = Array.from({ length: 100 }, (_, i) => ({ name: `repo-${i}` }));
  const page2 = [{ name: 'repo-100' }, { name: 'repo-101' }];
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    const pageParam = new URL(url).searchParams.get('page');
    return pageParam === '1' ? jsonResponse(page1) : jsonResponse(page2);
  };

  const repos = await fetchAllRestRepos('nirmitmangal', {}, mockFetch);
  assert.equal(repos.length, 102);
  assert.equal(calls.length, 2);
});

test('fetchAllGraphQLRepos paginates using pageInfo.endCursor', async () => {
  let callCount = 0;
  const mockFetch = async () => {
    callCount += 1;
    if (callCount === 1) {
      return jsonResponse({
        data: {
          user: {
            login: 'nirmitmangal',
            repositories: {
              totalCount: 2,
              pageInfo: { hasNextPage: true, endCursor: 'cursor-1' },
              nodes: [{ name: 'RepoA' }],
            },
          },
        },
      });
    }
    return jsonResponse({
      data: {
        user: {
          login: 'nirmitmangal',
          repositories: {
            totalCount: 2,
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [{ name: 'RepoB' }],
          },
        },
      },
    });
  };

  const { repoNodes } = await fetchAllGraphQLRepos('nirmitmangal', 'fake-token', mockFetch);
  assert.equal(repoNodes.length, 2);
  assert.deepEqual(repoNodes.map((r) => r.name), ['RepoA', 'RepoB']);
});

test('collectGitHubData handles empty repository responses without failing', async () => {
  const mockFetch = async (url) => {
    if (url.endsWith('/users/nirmitmangal')) {
      return jsonResponse({ login: 'nirmitmangal', followers: 0, following: 0, public_repos: 0 });
    }
    if (url.includes('/repos?')) {
      return jsonResponse([]);
    }
    return jsonResponse('', 404);
  };

  const data = await collectGitHubData('nirmitmangal', ['TRACEWRAITH'], null, mockFetch);
  assert.equal(data.repositories.length, 0);
  assert.equal(data.languages.length, 0);
  assert.equal(data.calendar.available, false);
});

test('new public repository is automatically discovered in repos and activity without altering featured list', async () => {
  const mockFetch = async (url) => {
    if (url.endsWith('/users/nirmitmangal')) {
      return jsonResponse({ login: 'nirmitmangal', followers: 1, following: 2, public_repos: 2 });
    }
    if (url.includes('/repos?')) {
      return jsonResponse([
        {
          name: 'new-systems-lab',
          description: 'Brand new systems project',
          html_url: 'https://github.com/nirmitmangal/new-systems-lab',
          stargazers_count: 1,
          forks_count: 0,
          fork: false,
          language: 'Rust',
          languages_url: 'https://api.github.com/repos/nirmitmangal/new-systems-lab/languages',
          topics: [],
        },
        {
          name: 'TRACEWRAITH',
          description: 'MCP Protocol Forensics',
          html_url: 'https://github.com/nirmitmangal/TRACEWRAITH',
          stargazers_count: 0,
          forks_count: 0,
          fork: false,
          language: 'TypeScript',
          languages_url: 'https://api.github.com/repos/nirmitmangal/TRACEWRAITH/languages',
          topics: [],
        },
      ]);
    }
    if (url.endsWith('/new-systems-lab/languages')) return jsonResponse({ Rust: 12000 });
    if (url.endsWith('/TRACEWRAITH/languages')) return jsonResponse({ TypeScript: 50000 });
    if (url.includes('/new-systems-lab/commits')) {
      return jsonResponse([
        {
          sha: 'abc1234def',
          html_url: 'https://github.com/nirmitmangal/new-systems-lab/commit/abc1234def',
          commit: { message: 'feat: initial kernel ring buffer', author: { date: '2026-12-21T10:00:00Z' } },
        },
      ]);
    }
    if (url.includes('/pulls') || url.includes('/releases') || url.includes('/commits')) {
      return jsonResponse([]);
    }
    return jsonResponse('', 404);
  };

  const data = await collectGitHubData('nirmitmangal', ['TRACEWRAITH'], null, mockFetch);
  assert.ok(data.repositories.some((r) => r.name === 'new-systems-lab'));
  assert.equal(data.recentActivity[0].repo, 'new-systems-lab');
  assert.equal(data.featuredProjects[0].name, 'TRACEWRAITH');

  const filtered = selectFeaturedProjects(
    [{ name: 'nirmitmangal' }, { name: 'TRACEWRAITH' }],
    [],
    ['TRACEWRAITH']
  );
  assert.ok(!filtered.some((r) => r.name === 'nirmitmangal'));
});

test('missing API fields stay null and render as em-dash rather than zero', () => {
  const svg = renderMetrics(THEMES.dark, {
    user: { publicRepos: undefined, followers: null, following: 3 },
    stats: { stars: null },
    languages: [],
  });
  assert.ok(svg.includes('>—<'));
});

test('API rate limit (403/429) and failed network requests throw descriptive errors', async () => {
  const rateLimitFetch = async () =>
    jsonResponse({ message: 'rate limit' }, 403, { 'x-ratelimit-remaining': '0' });
  await assert.rejects(
    () => collectGitHubData('nirmitmangal', [], null, rateLimitFetch),
    /rate limit/i
  );

  const networkFailFetch = async () => {
    throw new Error('ECONNRESET');
  };
  await assert.rejects(
    () => collectGitHubData('nirmitmangal', [], null, networkFailFetch),
    /ECONNRESET/
  );
});

test('update-profile.yml enforces minimal permissions, no-change guard, and loop prevention', async () => {
  const yml = await fs.readFile(
    path.join(ROOT_DIR, '.github', 'workflows', 'update-profile.yml'),
    'utf8'
  );
  assert.ok(yml.includes('cron:'));
  assert.ok(yml.includes('workflow_dispatch:'));
  assert.ok(yml.includes('repository_dispatch:'));
  assert.ok(yml.includes('contents: read'));
  assert.ok(yml.includes('contents: write'));
  assert.ok(yml.includes('git diff --staged --quiet'));
  assert.ok(yml.includes('[skip ci]'));
  assert.ok(yml.includes("github.actor != 'github-actions[bot]'"));
});

test('a curated profile keeps the configured order and excludes unrelated pins', () => {
  const names = ['TRACEWRAITH', 'ShipSignal', 'vowrivet'];
  const repos = ['other', ...names].reverse().map(name => ({ name }));
  const featured = selectFeaturedProjects(repos, ['other'], names);
  assert.deepEqual(featured.map(repo => repo.name), names);
});
