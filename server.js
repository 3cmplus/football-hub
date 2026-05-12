require('dotenv').config();
const express = require('express');
const https   = require('https');
const path    = require('path');

const app    = express();
const PORT   = process.env.PORT || 3000;
const FD_KEY = process.env.FD_API_KEY || '';
const AF_KEY = process.env.AF_API_KEY || '';

/* ── In-memory cache ───────────────────────────────────── */
const cache = new Map();
function cacheGet(key, ttl) {
  const e = cache.get(key);
  return (e && Date.now() - e.ts < ttl) ? e.data : null;
}
function cacheSet(key, data) { cache.set(key, { data, ts: Date.now() }); }

/* ── HTTP GET helper ───────────────────────────────────── */
function get(hostname, path, headers) {
  return new Promise((resolve, reject) => {
    const req = https.get({ hostname, path, headers }, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => { try { resolve(JSON.parse(raw)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.setTimeout(8000, () => { req.destroy(); reject(new Error('API timeout')); });
  });
}

function fetchFD(endpoint) {
  if (!FD_KEY) return Promise.reject(new Error('football-data.org API key가 설정되지 않았습니다.'));
  return get('api.football-data.org', `/v4${endpoint}`, { 'X-Auth-Token': FD_KEY });
}

function fetchAF(endpoint) {
  if (!AF_KEY) return Promise.reject(new Error('api-football.com API key가 설정되지 않았습니다.'));
  return get('v3.football.api-sports.io', endpoint, { 'x-apisports-key': AF_KEY });
}

app.use(express.static(path.join(__dirname, 'public')));

/* ── EPL (football-data.org) ───────────────────────────── */
app.get('/api/epl/standings', async (req, res) => {
  const hit = cacheGet('epl_standings', 5 * 60 * 1000);
  if (hit) return res.json(hit);
  try {
    const data = await fetchFD('/competitions/PL/standings');
    cacheSet('epl_standings', data);
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/epl/matches', async (req, res) => {
  const status = req.query.status || 'SCHEDULED';
  const key = `epl_matches_${status}`;
  const hit = cacheGet(key, 60 * 1000);
  if (hit) return res.json(hit);
  try {
    const data = await fetchFD(`/competitions/PL/matches?status=${status}&limit=8`);
    cacheSet(key, data);
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/epl/scorers', async (req, res) => {
  const hit = cacheGet('epl_scorers', 10 * 60 * 1000);
  if (hit) return res.json(hit);
  try {
    const data = await fetchFD('/competitions/PL/scorers?limit=8');
    cacheSet('epl_scorers', data);
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

/* ── K리그 (api-football.com) ──────────────────────────── */
app.get('/api/kl/standings', async (req, res) => {
  const hit = cacheGet('kl_standings', 5 * 60 * 1000);
  if (hit) return res.json(hit);
  try {
    const year = new Date().getFullYear();
    const data = await fetchAF(`/standings?league=292&season=${year}`);
    cacheSet('kl_standings', data);
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/kl/matches', async (req, res) => {
  const hit = cacheGet('kl_matches', 60 * 1000);
  if (hit) return res.json(hit);
  try {
    const year = new Date().getFullYear();
    const from = new Date().toISOString().split('T')[0];
    const to   = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
    const data = await fetchAF(`/fixtures?league=292&season=${year}&from=${from}&to=${to}&status=NS`);
    cacheSet('kl_matches', data);
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => {
  console.log(`\n⚽  Football Hub`);
  console.log(`   → http://localhost:${PORT}\n`);
});
