import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUTPUT_PATH = path.join(__dirname, 'data', 'github.json');

const LANGUAGE_COLORS = {
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  CSS: '#563D7C',
  HTML: '#E34C26',
  Shell: '#89E051',
  Java: '#B07219',
  'C++': '#F34B7D',
  C: '#555555',
  Go: '#00ADD8',
  Rust: '#DEA584',
};

const GRAPHQL_QUERY = `
query($login: String!, $after: String) {
  user(login: $login) {
    login
    name
    bio
    location
    followers { totalCount }
    following { totalCount }
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
          description
          url
          stargazerCount
          forkCount
          createdAt
          pushedAt
          updatedAt
          primaryLanguage { name color }
          repositoryTopics(first: 4) {
            nodes { topic { name } }
          }
        }
      }
    }
    repositories(
      first: 100
      after: $after
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        description
        url
        stargazerCount
        forkCount
        isArchived
        createdAt
        pushedAt
        updatedAt
        primaryLanguage { name color }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
        repositoryTopics(first: 4) {
          nodes { topic { name } }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
            color
            weekday
          }
        }
      }
    }
  }
}
`;

export function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      totalContributions: null,
      currentStreak: 0,
      longestStreak: 0,
      longestStreakStart: null,
      longestStreakEnd: null,
    };
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let totalContributions = 0;
  let longestStreak = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;

  for (const day of sorted) {
    const count = Number(day.contributionCount ?? 0);
    totalContributions += count;
    if (count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longestStreak) {
        longestStreak = run;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  let currentStreak = 0;
  let idx = sorted.length - 1;
  if (idx >= 0 && Number(sorted[idx].contributionCount ?? 0) === 0) {
    idx -= 1;
  }
  while (idx >= 0 && Number(sorted[idx].contributionCount ?? 0) > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  return {
    totalContributions,
    currentStreak,
    longestStreak,
    longestStreakStart: longestStart,
    longestStreakEnd: longestEnd,
  };
}

export function computeLanguagePercentages(byteMap, maxItems = 6) {
  const entries = Object.entries(byteMap || {})
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) return [];

  const totalBytes = entries.reduce((sum, [, b]) => sum + b, 0);
  const top = entries.slice(0, maxItems);
  const restBytes = entries.slice(maxItems).reduce((sum, [, b]) => sum + b, 0);
  if (restBytes > 0) {
    top.push(['Other', restBytes]);
  }

  const exact = top.map(([name, bytes]) => {
    const pct = (bytes / totalBytes) * 100;
    return {
      name,
      bytes,
      color: LANGUAGE_COLORS[name] || '#8B8B8B',
      floor: Math.floor(pct),
      remainder: pct - Math.floor(pct),
    };
  });

  const remaining = 100 - exact.reduce((s, item) => s + item.floor, 0);
  const byRemainder = [...exact].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remaining; i += 1) {
    byRemainder[i % byRemainder.length].floor += 1;
  }

  return exact
    .filter((item) => item.floor > 0)
    .map((item) => ({
      name: item.name,
      bytes: item.bytes,
      percent: item.floor,
      color: item.color,
    }));
}

export function parsePublicContributionsHtml(html) {
  const daysMap = new Map();
  const cellRegex = /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"[^>]*>/g;
  let match;
  while ((match = cellRegex.exec(html)) !== null) {
    const [, date, levelStr] = match;
    const level = Number(levelStr);
    const fallbackCount = level === 0 ? 0 : level === 1 ? 1 : level === 2 ? 3 : level === 3 ? 6 : 10;
    daysMap.set(date, { date, level, contributionCount: fallbackCount });
  }

  const idToDate = new Map();
  const idRegex = /id="([^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"/g;
  while ((match = idRegex.exec(html)) !== null) {
    idToDate.set(match[1], match[2]);
  }
  const idRegexAlt = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"/g;
  while ((match = idRegexAlt.exec(html)) !== null) {
    idToDate.set(match[2], match[1]);
  }

  const tooltipRegex = /for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  while ((match = tooltipRegex.exec(html)) !== null) {
    const [, forId, text] = match;
    const date = idToDate.get(forId);
    if (!date || !daysMap.has(date)) continue;
    const numMatch = text.match(/(\d+)\s+contribution/i);
    daysMap.get(date).contributionCount = numMatch ? Number(numMatch[1]) : 0;
  }

  const totalMatch = html.match(/([0-9,]+)\s+contributions\s+in\s+the\s+last\s+year/i);
  const totalFromHeading = totalMatch ? Number(totalMatch[1].replace(/,/g, '')) : null;

  const sortedDays = [...daysMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const weeks = [];
  let currentWeek = [];
  for (const day of sortedDays) {
    const dow = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (dow === 0 && currentWeek.length > 0) {
      weeks.push({ contributionDays: currentWeek });
      currentWeek = [];
    }
    currentWeek.push({ ...day, weekday: dow });
  }
  if (currentWeek.length > 0) {
    weeks.push({ contributionDays: currentWeek });
  }

  return { weeks, sortedDays, totalFromHeading };
}

async function fetchJsonChecked(url, options = {}, fetchImpl = fetch) {
  const res = await fetchImpl(url, options);
  if (res.status === 403 || res.status === 429) {
    const rem = res.headers?.get?.('x-ratelimit-remaining');
    if (rem === '0' || res.status === 429) {
      throw new Error(`GitHub API rate limit exceeded (${res.status})`);
    }
  }
  if (!res.ok) {
    throw new Error(`GitHub API HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

export async function fetchAllGraphQLRepos(login, token, fetchImpl = fetch) {
  let after = null;
  let hasNextPage = true;
  let userMeta = null;
  const allNodes = [];

  while (hasNextPage) {
    const json = await fetchJsonChecked(
      'https://api.github.com/graphql',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': 'nirmitmangal-profile-generator',
        },
        body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login, after } }),
      },
      fetchImpl
    );

    if (json.errors?.length) {
      throw new Error(`GraphQL error: ${json.errors[0].message}`);
    }
    const user = json.data?.user;
    if (!user) {
      throw new Error(`GraphQL user "${login}" not found`);
    }
    if (!userMeta) userMeta = user;
    const repoConn = user.repositories || {};
    allNodes.push(...(repoConn.nodes || []));
    hasNextPage = Boolean(repoConn.pageInfo?.hasNextPage);
    after = repoConn.pageInfo?.endCursor || null;
    if (!after) hasNextPage = false;
  }

  return { userMeta, repoNodes: allNodes };
}

export async function fetchAllRestRepos(login, headers, fetchImpl = fetch) {
  const allRepos = [];
  let page = 1;
  while (true) {
    const url = `https://api.github.com/users/${login}/repos?per_page=100&page=${page}&sort=updated`;
    const batch = await fetchJsonChecked(url, { headers }, fetchImpl);
    if (!Array.isArray(batch) || batch.length === 0) break;
    allRepos.push(...batch);
    if (batch.length < 100) break;
    page += 1;
  }
  return allRepos;
}

export async function fetchRepoActivity(login, repositories, headers, fetchImpl = fetch) {
  const events = [];
  const targets = repositories.filter((r) => r.name.toLowerCase() !== login.toLowerCase());

  for (const repo of targets.slice(0, 12)) {
    try {
      const commits = await fetchJsonChecked(
        `https://api.github.com/repos/${login}/${repo.name}/commits?per_page=3`,
        { headers },
        fetchImpl
      );
      for (const c of Array.isArray(commits) ? commits : []) {
        const msg = (c.commit?.message || '').split('\n')[0].trim();
        if (!msg || /^update readme/i.test(msg)) continue;
        events.push({
          kind: 'commit',
          repo: repo.name,
          sha: (c.sha || '').slice(0, 7),
          title: msg,
          date: (c.commit?.author?.date || '').slice(0, 10),
          url: c.html_url || `${repo.url}/commit/${c.sha}`,
        });
      }
    } catch {
      // Skip individual repo commit failure
    }

    try {
      const prs = await fetchJsonChecked(
        `https://api.github.com/repos/${login}/${repo.name}/pulls?state=closed&sort=updated&direction=desc&per_page=3`,
        { headers },
        fetchImpl
      );
      for (const pr of Array.isArray(prs) ? prs : []) {
        if (!pr.merged_at) continue;
        events.push({
          kind: 'pr',
          repo: repo.name,
          sha: `#${pr.number}`,
          title: pr.title,
          date: pr.merged_at.slice(0, 10),
          url: pr.html_url,
        });
      }
    } catch {
      // Skip individual PR fetch failure
    }

    try {
      const releases = await fetchJsonChecked(
        `https://api.github.com/repos/${login}/${repo.name}/releases?per_page=2`,
        { headers },
        fetchImpl
      );
      for (const rel of Array.isArray(releases) ? releases : []) {
        if (rel.draft) continue;
        events.push({
          kind: 'release',
          repo: repo.name,
          sha: rel.tag_name || 'release',
          title: rel.name || rel.tag_name || 'Release',
          date: (rel.published_at || rel.created_at || '').slice(0, 10),
          url: rel.html_url,
        });
      }
    } catch {
      // Skip individual release fetch failure
    }
  }

  events.sort((a, b) => b.date.localeCompare(a.date));
  return events.slice(0, 4);
}

export function selectFeaturedProjects(repositories, pinnedNames, configFeatured) {
  const byName = new Map(repositories.map((r) => [r.name.toLowerCase(), r]));
  const selected = [];
  const seen = new Set();

  const pushRepo = (repo) => {
    if (!repo || seen.has(repo.name.toLowerCase())) return;
    seen.add(repo.name.toLowerCase());
    selected.push(repo);
  };

  // Explicit selection stays in editorial order regardless of pins or pushes.
  if (configFeatured?.length) {
    for (const name of configFeatured) pushRepo(byName.get(name.toLowerCase()));
    return selected;
  }
  for (const name of pinnedNames || []) {
    pushRepo(byName.get(name.toLowerCase()));
  }
  for (const repo of repositories) {
    if (selected.length >= 4) break;
    if (repo.name.toLowerCase() === 'first-repo' || repo.name.toLowerCase() === 'nirmitmangal') continue;
    pushRepo(repo);
  }

  return selected.slice(0, 4);
}

export async function collectGitHubData(login, configFeatured = [], token = null, fetchImpl = fetch) {
  const headers = { 'User-Agent': 'nirmitmangal-profile-generator' };
  if (token) headers.Authorization = `Bearer ${token}`;

  if (token) {
    const { userMeta, repoNodes } = await fetchAllGraphQLRepos(login, token, fetchImpl);
    const repos = repoNodes.map((r) => {
      const langMap = {};
      for (const edge of r.languages?.edges || []) {
        if (edge?.node?.name) langMap[edge.node.name] = edge.size;
      }
      return {
        name: r.name,
        description: r.description ?? null,
        url: r.url,
        stars: r.stargazerCount ?? null,
        forks: r.forkCount ?? null,
        createdAt: r.createdAt ?? null,
        pushedAt: r.pushedAt ?? null,
        updatedAt: r.updatedAt ?? null,
        primaryLanguage: r.primaryLanguage ?? null,
        topics: (r.repositoryTopics?.nodes || []).map((t) => t.topic.name).slice(0, 3),
        languages: langMap,
      };
    });

    const langTotals = {};
    for (const r of repos) {
      for (const [lang, bytes] of Object.entries(r.languages)) {
        langTotals[lang] = (langTotals[lang] || 0) + bytes;
      }
    }

    const cal = userMeta.contributionsCollection?.contributionCalendar;
    const days = (cal?.weeks || []).flatMap((w) => w.contributionDays || []);
    const streaks = computeStreaks(days);
    if (typeof cal?.totalContributions === 'number') {
      streaks.totalContributions = cal.totalContributions;
    }

    const starsKnown = repos.every((r) => typeof r.stars === 'number');
    const totalStars = starsKnown ? repos.reduce((sum, r) => sum + r.stars, 0) : null;
    const pinnedNames = (userMeta.pinnedItems?.nodes || []).map((n) => n.name).filter(Boolean);
    const recentActivity = await fetchRepoActivity(login, repos, headers, fetchImpl);

    return {
      mode: 'graphql',
      isSample: false,
      user: {
        login: userMeta.login,
        name: userMeta.name ?? null,
        bio: userMeta.bio ?? null,
        location: userMeta.location ?? null,
        followers: userMeta.followers?.totalCount ?? null,
        following: userMeta.following?.totalCount ?? null,
        publicRepos: userMeta.repositories?.totalCount ?? repos.length,
      },
      stats: {
        commits: userMeta.contributionsCollection?.totalCommitContributions ?? null,
        pullRequests: userMeta.contributionsCollection?.totalPullRequestContributions ?? null,
        issues: userMeta.contributionsCollection?.totalIssueContributions ?? null,
        stars: totalStars,
        publicRepos: userMeta.repositories?.totalCount ?? repos.length,
      },
      languages: computeLanguagePercentages(langTotals),
      calendar: {
        available: days.length > 0,
        weeks: cal?.weeks || [],
        ...streaks,
      },
      repositories: repos,
      pinnedNames,
      featuredProjects: selectFeaturedProjects(repos, pinnedNames, configFeatured),
      recentActivity,
    };
  }

  // Unauthenticated REST + public contributions fallback
  const user = await fetchJsonChecked(`https://api.github.com/users/${login}`, { headers }, fetchImpl);
  const reposRaw = await fetchAllRestRepos(login, headers, fetchImpl);
  const ownRepos = reposRaw.filter((r) => !r.fork);

  const langTotals = {};
  const enrichedRepos = [];
  for (const repo of ownRepos) {
    let repoLangs = {};
    try {
      repoLangs = await fetchJsonChecked(repo.languages_url, { headers }, fetchImpl);
    } catch {
      // Ignore individual language fetch failure
    }
    for (const [lang, bytes] of Object.entries(repoLangs)) {
      langTotals[lang] = (langTotals[lang] || 0) + bytes;
    }
    enrichedRepos.push({
      name: repo.name,
      description: repo.description ?? null,
      url: repo.html_url,
      stars: typeof repo.stargazers_count === 'number' ? repo.stargazers_count : null,
      forks: typeof repo.forks_count === 'number' ? repo.forks_count : null,
      createdAt: repo.created_at ?? null,
      pushedAt: repo.pushed_at ?? null,
      updatedAt: repo.updated_at ?? null,
      primaryLanguage: repo.language
        ? { name: repo.language, color: LANGUAGE_COLORS[repo.language] || '#8B8B8B' }
        : null,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : [],
      languages: repoLangs,
    });
  }

  let weeks = [];
  let sortedDays = [];
  let totalFromHeading = null;
  try {
    const contribRes = await fetchImpl(`https://github.com/users/${login}/contributions`, { headers });
    if (contribRes.ok) {
      const html = await contribRes.text();
      const parsed = parsePublicContributionsHtml(html);
      weeks = parsed.weeks;
      sortedDays = parsed.sortedDays;
      totalFromHeading = parsed.totalFromHeading;
    }
  } catch {
    // Leave calendar unavailable on failure
  }

  const streaks = computeStreaks(sortedDays);
  if (typeof totalFromHeading === 'number') {
    streaks.totalContributions = totalFromHeading;
  }

  const starsKnown = enrichedRepos.every((r) => typeof r.stars === 'number');
  const totalStars = starsKnown ? enrichedRepos.reduce((sum, r) => sum + r.stars, 0) : null;
  const recentActivity = await fetchRepoActivity(login, enrichedRepos, headers, fetchImpl);

  return {
    mode: 'rest-unauthenticated',
    isSample: false,
    user: {
      login: user.login,
      name: user.name ?? null,
      bio: user.bio ?? null,
      location: user.location ?? null,
      followers: typeof user.followers === 'number' ? user.followers : null,
      following: typeof user.following === 'number' ? user.following : null,
      publicRepos: typeof user.public_repos === 'number' ? user.public_repos : ownRepos.length,
    },
    stats: {
      commits: typeof streaks.totalContributions === 'number' ? streaks.totalContributions : null,
      pullRequests: null,
      issues: null,
      stars: totalStars,
      publicRepos: typeof user.public_repos === 'number' ? user.public_repos : ownRepos.length,
    },
    languages: computeLanguagePercentages(langTotals),
    calendar: {
      available: sortedDays.length > 0,
      weeks,
      ...streaks,
    },
    repositories: enrichedRepos,
    pinnedNames: [],
    featuredProjects: selectFeaturedProjects(enrichedRepos, [], configFeatured),
    recentActivity,
  };
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  const token = process.env.PROFILE_GH_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || null;

  let data;
  try {
    data = await collectGitHubData(login, config.featuredRepos, token);
  } catch (err) {
    if (token) {
      console.warn(`GraphQL fetch failed (${err.message}); falling back to public REST API.`);
      try {
        data = await collectGitHubData(login, config.featuredRepos, null);
      } catch (restErr) {
        console.warn(`REST fetch failed (${restErr.message}); writing unavailable-data state.`);
        data = {
          mode: 'unavailable',
          isSample: false,
          user: { login, name: null, bio: null, location: null, followers: null, following: null, publicRepos: null },
          stats: { commits: null, pullRequests: null, issues: null, stars: null, publicRepos: null },
          languages: [],
          calendar: { available: false, weeks: [], totalContributions: null, currentStreak: 0, longestStreak: 0, longestStreakStart: null, longestStreakEnd: null },
          repositories: [],
          pinnedNames: [],
          featuredProjects: [],
          recentActivity: [],
        };
      }
    } else {
      console.warn(`REST fetch failed (${err.message}); writing unavailable-data state.`);
      data = {
        mode: 'unavailable',
        isSample: false,
        user: { login, name: null, bio: null, location: null, followers: null, following: null, publicRepos: null },
        stats: { commits: null, pullRequests: null, issues: null, stars: null, publicRepos: null },
        languages: [],
        calendar: { available: false, weeks: [], totalContributions: null, currentStreak: 0, longestStreak: 0, longestStreakStart: null, longestStreakEnd: null },
        repositories: [],
        pinnedNames: [],
        featuredProjects: [],
        recentActivity: [],
      };
    }
  }

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(
    `Fetched GitHub data (${data.mode}) -> ${path.relative(ROOT_DIR, OUTPUT_PATH)} | repos=${data.repositories.length}, totalContributions=${data.calendar.totalContributions}`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
