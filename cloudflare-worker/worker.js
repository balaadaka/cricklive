const API_HOST = 'cricbuzz-cricket.p.rapidapi.com';
const API_BASE = `https://${API_HOST}`;
const CACHE_SECONDS = 60;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${CACHE_SECONDS}`,
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      ...extraHeaders
    }
  });
}

async function rapidGet(path, env) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      'x-rapidapi-key': env.RAPIDAPI_KEY,
      'x-rapidapi-host': API_HOST
    }
  });
  if (response.status === 204) return null;
  if (!response.ok) {
    const error = new Error(`RapidAPI returned HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function findMatchInfos(value, output = []) {
  if (!value || typeof value !== 'object') return output;
  if (Array.isArray(value)) {
    for (const item of value) findMatchInfos(item, output);
    return output;
  }
  if (value.matchInfo && typeof value.matchInfo === 'object') {
    output.push({ info: value.matchInfo, score: value.matchScore || {} });
  }
  for (const [key, child] of Object.entries(value)) {
    if (key !== 'matchInfo' && key !== 'matchScore') findMatchInfos(child, output);
  }
  return output;
}

function countryFlag(name = '') {
  const n = name.toLowerCase();
  const flags = [
    ['india','🇮🇳'],['australia','🇦🇺'],['england','🏴'],['pakistan','🇵🇰'],
    ['new zealand','🇳🇿'],['south africa','🇿🇦'],['sri lanka','🇱🇰'],
    ['bangladesh','🇧🇩'],['west indies','🏝️'],['afghanistan','🇦🇫'],
    ['ireland','🇮🇪'],['zimbabwe','🇿🇼'],['nepal','🇳🇵'],['usa','🇺🇸'],
    ['united states','🇺🇸'],['netherlands','🇳🇱'],['scotland','🏴'],['uae','🇦🇪']
  ];
  return flags.find(([key]) => n.includes(key))?.[1] || '🏏';
}

function inningsScore(scoreBlock) {
  if (!scoreBlock || typeof scoreBlock !== 'object') return null;
  const innings = Object.values(scoreBlock).find(v => v && typeof v === 'object' && ('runs' in v || 'overs' in v));
  if (!innings) return null;
  return {
    score: Number.isFinite(Number(innings.runs)) ? Number(innings.runs) : null,
    wkts: Number.isFinite(Number(innings.wickets)) ? Number(innings.wickets) : null,
    overs: innings.overs == null ? null : String(innings.overs)
  };
}

function normalize(item, status) {
  const m = item.info || {};
  const score = item.score || {};
  const aName = m.team1?.teamName || m.team1?.teamSName || 'Team 1';
  const bName = m.team2?.teamName || m.team2?.teamSName || 'Team 2';
  const a = inningsScore(score.team1Score);
  const b = inningsScore(score.team2Score);
  const start = m.startDate ? new Date(Number(m.startDate)).toISOString() : null;
  const resultText = m.status || m.state || '';
  const match = {
    id: String(m.matchId || `${m.seriesId || 'series'}-${m.matchDesc || aName + bName}`),
    status,
    series: [m.seriesName, m.matchDesc].filter(Boolean).join(' · ') || 'Cricket match',
    teamA: { name: aName, short: m.team1?.teamSName || '', flag: countryFlag(aName), ...(a || {}) },
    teamB: { name: bName, short: m.team2?.teamSName || '', flag: countryFlag(bName), ...(b || {}) },
    startText: start ? new Date(start).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : (m.status || 'Schedule to be confirmed'),
    result: status === 'completed' ? resultText : undefined,
    seriesId: m.seriesId || null,
    matchId: m.matchId || null
  };
  if (status === 'live') {
    const current = b || a;
    if (current?.score != null && current.overs) {
      const [whole, fraction = '0'] = current.overs.split('.');
      const balls = Number(whole) * 6 + Number(fraction);
      if (balls > 0) match.crr = Number((current.score / (balls / 6)).toFixed(2));
    }
    match.commentary = resultText || 'Live match';
  }
  return match;
}

async function getMatches(env) {
  const groups = await Promise.all([
    rapidGet('/matches/v1/live', env),
    rapidGet('/matches/v1/upcoming', env),
    rapidGet('/matches/v1/recent', env)
  ]);
  const statuses = ['live', 'upcoming', 'completed'];
  const byId = new Map();
  groups.forEach((payload, i) => {
    for (const item of findMatchInfos(payload)) {
      const normalized = normalize(item, statuses[i]);
      byId.set(normalized.id, normalized);
    }
  });
  const matches = [...byId.values()];
  matches.sort((a, b) => {
    const rank = { live: 0, upcoming: 1, completed: 2 };
    return rank[a.status] - rank[b.status];
  });
  return matches;
}

async function getStandings(seriesId, env) {
  if (!/^\d+$/.test(seriesId || '')) return [];
  const data = await rapidGet(`/stats/v1/series/${seriesId}/points-table`, env);
  const tables = data?.pointsTable || data?.pointsTables || [];
  const table = Array.isArray(tables) ? tables[0] : tables;
  const rows = table?.pointsTable || table?.pointsTableEntries || table?.pointsTableRows || [];
  return rows.map(row => {
    const t = row.teamName || row.team?.teamName || row.team?.name || 'Team';
    return [t, Number(row.matchesPlayed ?? row.played ?? 0), Number(row.matchesWon ?? row.won ?? 0), Number(row.matchesLost ?? row.lost ?? 0), Number(row.noResult ?? row.noResults ?? 0), Number(row.points ?? 0), String(row.nrr ?? row.netRunRate ?? '—')];
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-allow-headers': 'Content-Type' } });
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
    if (!env.RAPIDAPI_KEY) return json({ error: 'Server is missing RAPIDAPI_KEY secret.' }, 500);

    const cacheKey = new Request(url.toString(), request);
    const cache = caches.default;
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    try {
      if (url.pathname === '/api/health') return json({ ok: true, provider: 'Cricbuzz Cricket via RapidAPI' });
      if (url.pathname === '/api/matches') {
        const matches = await getMatches(env);
        const standings = url.searchParams.get('seriesId')
          ? await getStandings(url.searchParams.get('seriesId'), env)
          : [];
        const response = json({ matches, standings, provider: 'Cricbuzz Cricket via RapidAPI', updatedAt: new Date().toISOString(), note: 'Points table is series-specific. Add ?seriesId=SERIES_ID to request one.' });
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
        return response;
      }
      if (url.pathname === '/api/standings') {
        const seriesId = url.searchParams.get('seriesId');
        if (!seriesId) return json({ error: 'Add a seriesId query parameter.' }, 400);
        const standings = await getStandings(seriesId, env);
        const response = json({ standings, seriesId });
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
        return response;
      }
      return json({ error: 'Not found', routes: ['/api/health', '/api/matches', '/api/standings?seriesId=SERIES_ID'] }, 404);
    } catch (error) {
      const status = error.status === 429 ? 429 : 502;
      return json({ error: error.message || 'Cricket provider request failed', hint: status === 429 ? 'RapidAPI quota or rate limit reached. Wait for quota reset or reduce refresh frequency.' : 'Check your RapidAPI subscription, key and provider response.' }, status);
    }
  }
};
