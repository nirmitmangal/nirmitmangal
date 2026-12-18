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
query($login: String!) {
  user(login: $login) {
    login
    name
    bio
    location
    avatarUrl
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
          pushedAt
          primaryLanguage { name color }
          repositoryTopics(first: 4) {
            nodes { topic { name } }
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        description
        url
        stargazerCount
        forkCount
        isArchived
        pushedAt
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
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 1) { totalCount }
            }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
            weekday
          }
        }
      }
    }
  }
}
`;

/**
 * Compute current and longest contribution streaks from a chronological list of days.
 */
export function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      totalContributions: 0,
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

  // Current streak: walk backwards from the latest day, allowing today to be 0 if yesterday > 0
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

/**
 * Normalize language byte counts into percentages totaling 100% via largest-remainder method.
 */
export function computeLanguagePercentages(byteMap, maxItems = 6) {
  const entries = Object.entries(byteMap)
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

  let remaining = 100 - exact.reduce((s, item) => s + item.floor, 0);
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

function parsePublicContributionsHtml(html) {
  const daysMap = new Map();
  // Match contribution calendar cells: data-date="YYYY-MM-DD" ... data-level="0..4"
  const cellRegex = /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"[^>]*>/g;
  let match;
  while ((match = cellRegex.exec(html)) !== null) {
    const [, date, levelStr] = match;
    const level = Number(levelStr);
    // Approximate count from level if tooltip isn't matched; tooltips override below
    const fallbackCount = level === 0 ? 0 : level === 1 ? 1 : level === 2 ? 3 : level === 3 ? 6 : 10;
    daysMap.set(date, { date, level, contributionCount: fallbackCount });
  }

  // Match tooltips like: >3 contributions on November 27.< or >No contributions on ...<
  const tooltipRegex = /for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  const idToDate = new Map();
  const idRegex = /id="([^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"/g;
  while ((match = idRegex.exec(html)) !== null) {
    idToDate.set(match[1], match[2]);
  }
  const idRegexAlt = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"/g;
  while ((match = idRegexAlt.exec(html)) !== null) {
    idToDate.set(match[2], match[1]);
  }

  while ((match = tooltipRegex.exec(html)) !== null) {
    const [, forId, text] = match;
    const date = idToDate.get(forId);
    if (!date || !daysMap.has(date)) continue;
    const numMatch = text.match(/(\d+)\s+contribution/i);
    const count = numMatch ? Number(numMatch[1]) : 0;
    daysMap.get(date).contributionCount = count;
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

async function fetchViaGraphQL(login, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'nirmitmangal-profile-generator',
    },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login } }),
  });

  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GraphQL error: ${json.errors[0].message}`);
  }
  return json.data.user;
}

async function fetchViaRestFallback(login) {
  const headers = { 'User-Agent': 'nirmitmangal-profile-generator' };
  const userRes = await fetch(`https://api.github.com/users/${login}`, { headers });
  if (!userRes.ok) {
    throw new Error(`GitHub REST user HTTP ${userRes.status}`);
  }
  const user = await userRes.json();

  const reposRes = await fetch(
    `https://api.github.com/users/${login}/repos?per_page=100&sort=updated`,
    { headers }
  );
  const reposRaw = reposRes.ok ? await reposRes.json() : [];
  const ownRepos = Array.isArray(reposRaw) ? reposRaw.filter((r) => !r.fork) : [];

  const langTotals = {};
  const enrichedRepos = [];
  for (const repo of ownRepos.slice(0, 15)) {
    let repoLangs = {};
    try {
      const lr = await fetch(repo.languages_url, { headers });
      if (lr.ok) repoLangs = await lr.json();
    } catch {
      // Ignore individual language fetch failure
    }
    for (const [lang, bytes] of Object.entries(repoLangs)) {
      langTotals[lang] = (langTotals[lang] || 0) + bytes;
    }
    enrichedRepos.push({
      name: repo.name,
      description: repo.description,
      url: repo.html_url,
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      pushedAt: repo.pushed_at,
      primaryLanguage: repo.language
        ? { name: repo.language, color: LANGUAGE_COLORS[repo.language] || '#8B8B8B' }
        : null,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : [],
      languages: repoLangs,
    });
  }

  let prsCount = null;
  let issuesCount = null;
  try {
    const prRes = await fetch(`https://api.github.com/search/issues?q=author:${login}+type:pr`, { headers });
    if (prRes.ok) prsCount = (await prRes.json()).total_count ?? null;
  } catch {
    // Ignore
  }
  try {
    const issRes = await fetch(`https://api.github.com/search/issues?q=author:${login}+type:issue`, { headers });
    if (issRes.ok) issuesCount = (await issRes.json()).total_count ?? null;
  } catch {
    // Ignore
  }

  let weeks = [];
  let sortedDays = [];
  let totalFromHeading = null;
  try {
    const contribRes = await fetch(`https://github.com/users/${login}/contributions`, { headers });
    if (contribRes.ok) {
      const html = await contribRes.text();
      const parsed = parsePublicContributionsHtml(html);
      weeks = parsed.weeks;
      sortedDays = parsed.sortedDays;
      totalFromHeading = parsed.totalFromHeading;
    }
  } catch {
    // Ignore
  }

  const streaks = computeStreaks(sortedDays);
  if (totalFromHeading !== null) {
    streaks.totalContributions = totalFromHeading;
  }

  const totalStars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  return {
    mode: 'rest-unauthenticated',
    isSample: sortedDays.length === 0 && ownRepos.length === 0,
    statsPartial: prsCount === null || issuesCount === null,
    user: {
      login: user.login,
      name: user.name,
      bio: user.bio,
      location: user.location,
      followers: user.followers ?? 0,
      following: user.following ?? 0,
      publicRepos: user.public_repos ?? ownRepos.length,
    },
    stats: {
      commits: totalFromHeading ?? streaks.totalContributions ?? 0,
      pullRequests: prsCount ?? 0,
      issues: issuesCount ?? 0,
      stars: totalStars,
      publicRepos: user.public_repos ?? ownRepos.length,
    },
    languages: computeLanguagePercentages(langTotals),
    calendar: {
      weeks,
      ...streaks,
    },
    repositories: enrichedRepos,
    pinnedNames: [],
  };
}

function selectFeaturedProjects(repositories, pinnedNames, configFeatured) {
  const byName = new Map(repositories.map((r) => [r.name.toLowerCase(), r]));
  const selected = [];
  const seen = new Set();

  const pushRepo = (repo) => {
    if (!repo || seen.has(repo.name.toLowerCase())) return;
    seen.add(repo.name.toLowerCase());
    selected.push(repo);
  };

  for (const name of pinnedNames) {
    pushRepo(byName.get(name.toLowerCase()));
  }
  for (const name of configFeatured || []) {
    pushRepo(byName.get(name.toLowerCase()));
  }
  for (const repo of repositories) {
    if (selected.length >= 4) break;
    if (repo.name.toLowerCase() === 'first-repo') continue;
    pushRepo(repo);
  }
  for (const repo of repositories) {
    if (selected.length >= 4) break;
    pushRepo(repo);
  }

  return selected.slice(0, 4);
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

  let data;
  if (token) {
    try {
      const gqlUser = await fetchViaGraphQL(login, token);
      const repos = gqlUser.repositories.nodes.map((r) => {
        const langMap = {};
        for (const edge of r.languages?.edges || []) {
          langMap[edge.node.name] = edge.size;
        }
        return {
          name: r.name,
          description: r.description,
          url: r.url,
          stars: r.stargazerCount,
          forks: r.forkCount,
          pushedAt: r.pushedAt,
          primaryLanguage: r.primaryLanguage,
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

      const days = gqlUser.contributionsCollection.contributionCalendar.weeks.flatMap(
        (w) => w.contributionDays
      );
      const streaks = computeStreaks(days);
      streaks.totalContributions =
        gqlUser.contributionsCollection.contributionCalendar.totalContributions;

      const totalStars = repos.reduce((sum, r) => sum + r.stars, 0);
      const pinnedNames = (gqlUser.pinnedItems?.nodes || []).map((n) => n.name).filter(Boolean);

      data = {
        mode: 'graphql',
        isSample: false,
        statsPartial: false,
        user: {
          login: gqlUser.login,
          name: gqlUser.name,
          bio: gqlUser.bio,
          location: gqlUser.location,
          followers: gqlUser.followers.totalCount,
          following: gqlUser.following.totalCount,
          publicRepos: gqlUser.repositories.totalCount,
        },
        stats: {
          commits: gqlUser.contributionsCollection.totalCommitContributions,
          pullRequests: gqlUser.contributionsCollection.totalPullRequestContributions,
          issues: gqlUser.contributionsCollection.totalIssueContributions,
          stars: totalStars,
          publicRepos: gqlUser.repositories.totalCount,
        },
        languages: computeLanguagePercentages(langTotals),
        calendar: {
          weeks: gqlUser.contributionsCollection.contributionCalendar.weeks,
          ...streaks,
        },
        repositories: repos,
        pinnedNames,
      };
    } catch (err) {
      console.warn(`GraphQL fetch failed (${err.message}); falling back to REST API.`);
      data = await fetchViaRestFallback(login);
    }
  } else {
    try {
      data = await fetchViaRestFallback(login);
    } catch (err) {
      console.warn(`REST fetch failed (${err.message}); using safe sample placeholder.`);
      data = {
        mode: 'sample-fallback',
        isSample: true,
        statsPartial: true,
        user: {
          login,
          name: config.fullName,
          bio: config.role,
          location: config.location,
          followers: 0,
          following: 0,
          publicRepos: 0,
        },
        stats: { commits: 0, pullRequests: 0, issues: 0, stars: 0, publicRepos: 0 },
        languages: [],
        calendar: {
          weeks: [],
          totalContributions: 0,
          currentStreak: 0,
          longestStreak: 0,
          longestStreakStart: null,
          longestStreakEnd: null,
        },
        repositories: [],
        pinnedNames: [],
      };
    }
  }

  data.featuredProjects = selectFeaturedProjects(
    data.repositories,
    data.pinnedNames,
    config.featuredRepos
  );

  // Fetch up to 4 recent meaningful public commits from featured engineering repos
  const headers = { 'User-Agent': 'nirmitmangal-profile-generator' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const recentActivity = [];
  for (const repo of data.repositories.slice(0, 5)) {
    if (repo.name.toLowerCase() === login.toLowerCase() || repo.name.toLowerCase() === 'first-repo') {
      continue;
    }
    try {
      const cRes = await fetch(
        `https://api.github.com/repos/${login}/${repo.name}/commits?per_page=3`,
        { headers }
      );
      if (cRes.ok) {
        const commits = await cRes.json();
        for (const c of Array.isArray(commits) ? commits : []) {
          const msg = (c.commit?.message || '').split('\n')[0].trim();
          if (!msg || /^update readme/i.test(msg)) continue;
          recentActivity.push({
            kind: 'commit',
            repo: repo.name,
            sha: (c.sha || '').slice(0, 7),
            title: msg,
            date: (c.commit?.author?.date || '').slice(0, 10),
            url: c.html_url || `${repo.url}/commit/${c.sha}`,
          });
        }
      }
    } catch {
      // Ignore individual repo commit fetch failure
    }
  }
  recentActivity.sort((a, b) => b.date.localeCompare(a.date));
  data.recentActivity = recentActivity.slice(0, 4);
  data.fetchedAt = new Date().toISOString();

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
