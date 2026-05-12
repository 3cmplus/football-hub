'use strict';

// ── 하이라이트 영상 목록 (YouTube video ID만 교체하면 됨) ───
const HIGHLIGHTS = {
  epl: [
    {
      id: 'dQw4w9WgXcQ',  // ← 여기에 EPL 하이라이트 YouTube ID 입력
      title: '이번 주 베스트 골 모음',
      match: 'Premier League 2024/25',
      date: '2026.05.10'
    },
    {
      id: 'dQw4w9WgXcQ',
      title: '주목 경기 풀 하이라이트',
      match: 'Premier League 2024/25',
      date: '2026.05.07'
    },
    {
      id: 'dQw4w9WgXcQ',
      title: '이달의 세이브 TOP 5',
      match: 'Premier League 2024/25',
      date: '2026.05.04'
    }
  ],
  kl: [
    {
      id: 'dQw4w9WgXcQ',
      title: 'K리그 베스트 골',
      match: 'K리그1 2026',
      date: '2026.05.11'
    },
    {
      id: 'dQw4w9WgXcQ',
      title: '주말 경기 하이라이트 모음',
      match: 'K리그1 2026',
      date: '2026.05.08'
    },
    {
      id: 'dQw4w9WgXcQ',
      title: '슈퍼매치 풀 하이라이트',
      match: 'K리그1 2026',
      date: '2026.05.03'
    }
  ],
  wc: [
    {
      id: 'dQw4w9WgXcQ',
      title: '2022 월드컵 결승 하이라이트',
      match: '아르헨티나 vs 프랑스',
      date: '2022.12.18'
    },
    {
      id: 'dQw4w9WgXcQ',
      title: '2002 월드컵 한국 4강 신화',
      match: '한국 vs 독일',
      date: '2002.06.25'
    },
    {
      id: 'dQw4w9WgXcQ',
      title: '역대 월드컵 명장면 TOP 10',
      match: 'FIFA World Cup Classic',
      date: '2026.05.01'
    }
  ]
};

// ── 유틸 ──────────────────────────────────────────────────
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
}

function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

function loading(msg) {
  return `<div class="loading"><div class="spin"></div><span>${msg || '불러오는 중...'}</span></div>`;
}

function errHtml(msg) {
  return `<div class="err-card">⚠ ${esc(msg)}</div>`;
}

async function apiFetch(url) {
  const res = await fetch(url);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

// ── 하이라이트 렌더 ────────────────────────────────────────
function renderHighlights(containerId, league) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const badgeClass = { epl: 'badge-epl', kl: 'badge-kl', wc: 'badge-wc' }[league];
  const badgeText  = { epl: 'EPL', kl: 'K리그', wc: 'WC' }[league];
  el.innerHTML = HIGHLIGHTS[league].map(v => `
    <div class="highlight-card">
      <div class="yt-wrap">
        <iframe src="https://www.youtube.com/embed/${esc(v.id)}?rel=0&modestbranding=1"
                title="${esc(v.title)}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                allowfullscreen loading="lazy"></iframe>
      </div>
      <div class="highlight-info">
        <p class="highlight-match">${esc(v.match)}</p>
        <p class="highlight-title">${esc(v.title)}</p>
        <div class="highlight-meta">
          <span class="highlight-date">${esc(v.date)}</span>
          <span class="highlight-badge ${badgeClass}">${badgeText}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ── EPL ───────────────────────────────────────────────────
async function loadEPL() {
  // 순위
  const sBody = document.getElementById('epl-standings-body');
  try {
    const data  = await apiFetch('/api/epl/standings');
    const table = data.standings?.[0]?.table || [];
    const championsZone = [1,2,3,4];
    const euroLeague    = [5,6];
    const relegation    = [18,19,20];

    sBody.innerHTML = table.slice(0, 12).map(row => {
      let dotColor = '';
      if (championsZone.includes(row.position)) dotColor = '#60a5fa';
      else if (euroLeague.includes(row.position)) dotColor = '#f59e0b';
      else if (relegation.includes(row.position)) dotColor = '#f87171';

      const trClass = row.position === 1 ? 'top1' : row.position <= 4 ? 'top4' : '';
      return `
        <tr class="${trClass}">
          <td class="pos">${row.position}</td>
          <td class="left">
            ${dotColor ? `<span class="rank-dot" style="background:${dotColor}"></span>` : '<span style="display:inline-block;width:18px"></span>'}
            <span style="color:var(--text);font-weight:600">${esc(row.team.shortName || row.team.name)}</span>
          </td>
          <td>${row.playedGames}</td>
          <td>${row.won}</td>
          <td>${row.draw}</td>
          <td>${row.lost}</td>
          <td class="pts">${row.points}</td>
          <td class="gd ${row.goalDifference > 0 ? 'pos' : row.goalDifference < 0 ? 'neg' : ''}">
            ${row.goalDifference > 0 ? '+' : ''}${row.goalDifference}
          </td>
        </tr>
      `;
    }).join('');
  } catch (e) {
    sBody.innerHTML = `<tr><td colspan="8">${errHtml(e.message)}</td></tr>`;
  }

  // 경기 일정
  const fList = document.getElementById('epl-fixtures-list');
  try {
    const data    = await apiFetch('/api/epl/matches?status=SCHEDULED');
    const matches = (data.matches || []).slice(0, 6);

    if (matches.length === 0) {
      fList.innerHTML = '<p class="no-data">예정된 경기가 없습니다.</p>';
    } else {
      // 다음 경기 날짜를 히어로에 표시
      const next = matches[0];
      const nextEl = document.getElementById('epl-next-match');
      if (nextEl && next) nextEl.textContent = fmtDate(next.utcDate);

      fList.innerHTML = matches.map(m => `
        <div class="fixture-row">
          <div class="fix-date">
            ${fmtDate(m.utcDate)}
            <span class="fix-time">${fmtTime(m.utcDate)}</span>
          </div>
          <div class="fix-teams">
            <span class="fix-home">${esc(m.homeTeam.shortName || m.homeTeam.name)}</span>
            <span class="fix-vs">vs</span>
            <span class="fix-away">${esc(m.awayTeam.shortName || m.awayTeam.name)}</span>
          </div>
        </div>
      `).join('');
    }
  } catch (e) {
    fList.innerHTML = errHtml(e.message);
  }

  // 득점 순위
  const scoreEl = document.getElementById('epl-scorers-list');
  try {
    const data    = await apiFetch('/api/epl/scorers');
    const scorers = data.scorers || [];
    scoreEl.innerHTML = scorers.map((s, i) => `
      <div class="scorer-row">
        <span class="scorer-rank">${i + 1}</span>
        <div>
          <div class="scorer-name">${esc(s.player.name)}</div>
          <div class="scorer-club">${esc(s.team.shortName || s.team.name)}</div>
        </div>
        <span class="scorer-goals">${s.goals}</span>
      </div>
    `).join('');
  } catch (e) {
    scoreEl.innerHTML = errHtml(e.message);
  }
}

// ── K리그 ──────────────────────────────────────────────────
async function loadKLeague() {
  // 순위
  const sBody = document.getElementById('kl-standings-body');
  try {
    const data = await apiFetch('/api/kl/standings');
    const rows = data.response?.[0]?.league?.standings?.[0] || [];
    sBody.innerHTML = rows.slice(0, 12).map(row => `
      <tr>
        <td class="pos">${row.rank}</td>
        <td class="left"><span style="color:var(--text);font-weight:600">${esc(row.team.name)}</span></td>
        <td>${row.all.played}</td>
        <td>${row.all.win}</td>
        <td>${row.all.draw}</td>
        <td>${row.all.lose}</td>
        <td class="pts">${row.points}</td>
        <td class="gd ${row.goalsDiff > 0 ? 'pos' : row.goalsDiff < 0 ? 'neg' : ''}">
          ${row.goalsDiff > 0 ? '+' : ''}${row.goalsDiff}
        </td>
      </tr>
    `).join('');
  } catch (e) {
    sBody.innerHTML = `<tr><td colspan="8">${errHtml(e.message)}</td></tr>`;
  }

  // 경기 일정
  const fList = document.getElementById('kl-fixtures-list');
  try {
    const data     = await apiFetch('/api/kl/matches');
    const fixtures = (data.response || []).slice(0, 6);

    if (fixtures.length === 0) {
      fList.innerHTML = '<p class="no-data">예정된 경기가 없습니다.</p>';
    } else {
      const nextEl = document.getElementById('kl-next-match');
      if (nextEl) nextEl.textContent = fmtDate(fixtures[0].fixture.date);

      fList.innerHTML = fixtures.map(f => `
        <div class="fixture-row">
          <div class="fix-date">
            ${fmtDate(f.fixture.date)}
            <span class="fix-time">${fmtTime(f.fixture.date)}</span>
          </div>
          <div class="fix-teams">
            <span class="fix-home">${esc(f.teams.home.name)}</span>
            <span class="fix-vs">vs</span>
            <span class="fix-away">${esc(f.teams.away.name)}</span>
          </div>
        </div>
      `).join('');
    }
  } catch (e) {
    fList.innerHTML = errHtml(e.message);
  }
}

// ── 월드컵 2026 조편성 데이터 ─────────────────────────────────
const WC_GROUPS = [
  { group: 'A', teams: [
    { name: '멕시코',           flag: '🇲🇽', host: true,  advance: true,
      players: ['산티아고 히메네스', '에드손 알바레스'] },
    { name: '대한민국',         flag: '🇰🇷', kor: true,   advance: true,
      players: ['손흥민', '김민재'] },
    { name: '체코',             flag: '🇨🇿',
      players: ['패트릭 쉬크', '토마시 수첵'] },
    { name: '남아프리카공화국', flag: '🇿🇦',
      players: ['퍼시 타우', '롱고 마시우'] }
  ]},
  { group: 'B', teams: [
    { name: '캐나다',           flag: '🇨🇦', host: true,  advance: true,
      players: ['알폰소 데이비스', '조나탄 다비드'] },
    { name: '스위스',           flag: '🇨🇭',              advance: true,
      players: ['그라니트 자카', '자르단 샤키리'] },
    { name: '보스니아헤르체고비나', flag: '🇧🇦',
      players: ['에딘 제코', '사샤 칼라이지치'] },
    { name: '카타르',           flag: '🇶🇦',
      players: ['아크람 아피프', '하산 알하이도스'] }
  ]},
  { group: 'C', teams: [
    { name: '브라질',           flag: '🇧🇷',              advance: true,
      players: ['비니시우스 주니오르', '엔드리크'] },
    { name: '모로코',           flag: '🇲🇦',              advance: true,
      players: ['아슈라프 하키미', '하킴 지예크'] },
    { name: '스코틀랜드',       flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
      players: ['앤디 로버트슨', '스콧 맥토미네이'] },
    { name: '아이티',           flag: '🇭🇹',
      players: ['다이런 포데스타', '카를린 시셀'] }
  ]},
  { group: 'D', teams: [
    { name: '미국',             flag: '🇺🇸', host: true,  advance: true,
      players: ['크리스티안 풀리식', '죠반니 레이나'] },
    { name: '튀르키예',         flag: '🇹🇷',              advance: true,
      players: ['아르다 귈레르', '하칸 찰하노을루'] },
    { name: '호주',             flag: '🇦🇺',
      players: ['미첼 듀크', '맷 라이언'] },
    { name: '파라과이',         flag: '🇵🇾',
      players: ['미겔 알미론', '훌리안 베네가스'] }
  ]},
  { group: 'E', teams: [
    { name: '독일',             flag: '🇩🇪',              advance: true,
      players: ['플로리안 비르츠', '자말 무시알라'] },
    { name: '에콰도르',         flag: '🇪🇨',              advance: true,
      players: ['모이세스 카이세도', '엔네르 발렌시아'] },
    { name: '코트디부아르',     flag: '🇨🇮',
      players: ['세바스티안 알레르', '프랑크 케시에'] },
    { name: '퀴라소',           flag: '🇨🇼',
      players: ['리아노 돔프레스', '쿠코 마르티나'] }
  ]},
  { group: 'F', teams: [
    { name: '네덜란드',         flag: '🇳🇱',              advance: true,
      players: ['버질 반 다이크', '자비 시몬스'] },
    { name: '일본',             flag: '🇯🇵',              advance: true,
      players: ['미토마 카오루', '쿠보 타케후사'] },
    { name: '스웨덴',           flag: '🇸🇪',
      players: ['알렉산더 이삭', '데얀 쿨루세프스키'] },
    { name: '튀니지',           flag: '🇹🇳',
      players: ['와흐비 크하즈리', '엘리에스 스흐리'] }
  ]},
  { group: 'G', teams: [
    { name: '벨기에',           flag: '🇧🇪',              advance: true,
      players: ['케빈 데 브라위너', '로멜루 루카쿠'] },
    { name: '이집트',           flag: '🇪🇬',              advance: true,
      players: ['모하메드 살라', '무스타파 모하메드'] },
    { name: '이란',             flag: '🇮🇷',
      players: ['메흐디 타레미', '사르다르 아즈문'] },
    { name: '뉴질랜드',         flag: '🇳🇿',
      players: ['크리스 우드', '라이언 토마스'] }
  ]},
  { group: 'H', teams: [
    { name: '스페인',           flag: '🇪🇸',              advance: true,
      players: ['라민 야말', '페드리'] },
    { name: '우루과이',         flag: '🇺🇾',              advance: true,
      players: ['페데리코 발베르데', '다르윈 누녜스'] },
    { name: '사우디아라비아',   flag: '🇸🇦',
      players: ['살렘 알 도사리', '살렘 알 파라지'] },
    { name: '카보베르데',       flag: '🇨🇻',
      players: ['라이언 멘데스', '조나스 마르팅'] }
  ]},
  { group: 'I', teams: [
    { name: '프랑스',           flag: '🇫🇷',              advance: true,
      players: ['킬리앙 음바페', '오렐리앙 추아메니'] },
    { name: '노르웨이',         flag: '🇳🇴',              advance: true,
      players: ['엘링 홀란', '마르틴 외데고르'] },
    { name: '세네갈',           flag: '🇸🇳',
      players: ['사디오 마네', '칼리두 쿨리발리'] },
    { name: '이라크',           flag: '🇮🇶',
      players: ['아이멘 후세인', '알리 아들리'] }
  ]},
  { group: 'J', teams: [
    { name: '아르헨티나',       flag: '🇦🇷',              advance: true,
      players: ['훌리안 알바레스', '엔조 페르난데스'] },
    { name: '알제리',           flag: '🇩🇿',              advance: true,
      players: ['리야드 마레즈', '사피르 타이데르'] },
    { name: '오스트리아',       flag: '🇦🇹',
      players: ['마르셀 자비처', '마르코 아르나우토비치'] },
    { name: '요르단',           flag: '🇯🇴',
      players: ['무사 알 타마리', '야잔 알나임래'] }
  ]},
  { group: 'K', teams: [
    { name: '포르투갈',         flag: '🇵🇹',              advance: true,
      players: ['브루누 페르난데스', '베르나르도 실바'] },
    { name: '콜롬비아',         flag: '🇨🇴',              advance: true,
      players: ['루이스 디아스', '하메스 로드리게스'] },
    { name: '콩고DR',           flag: '🇨🇩',
      players: ['세드리크 바카음부', '아르투르 마수아쿠'] },
    { name: '우즈베키스탄',     flag: '🇺🇿',
      players: ['엘도르 쇼무로도프', '자스르 야크쇼보예프'] }
  ]},
  { group: 'L', teams: [
    { name: '잉글랜드',         flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',              advance: true,
      players: ['주드 벨링엄', '해리 케인'] },
    { name: '크로아티아',       flag: '🇭🇷',              advance: true,
      players: ['루카 모드리치', '마테오 코바치치'] },
    { name: '가나',             flag: '🇬🇭',
      players: ['무하마드 쿠두스', '토마스 파티'] },
    { name: '파나마',           flag: '🇵🇦',
      players: ['에드가 바르세나스', '롤란도 블랙번'] }
  ]}
];

// ── 월드컵 2026 주요 경기 일정 (KST 기준) ───────────────────
const WC_SCHEDULE = [
  // 조별리그 - 대한민국 경기
  {
    kstDate: '2026-06-12', kstTime: '12:00', group: 'A',
    home: { name: '대한민국', flag: '🇰🇷' },
    away: { name: '체코',     flag: '🇨🇿' },
    venue: '에스타디오 아크론, 과달라하라', isKor: true
  },
  {
    kstDate: '2026-06-19', kstTime: '11:00', group: 'A',
    home: { name: '멕시코',   flag: '🇲🇽' },
    away: { name: '대한민국', flag: '🇰🇷' },
    venue: '에스타디오 아크론, 과달라하라', isKor: true
  },
  {
    kstDate: '2026-06-25', kstTime: '11:00', group: 'A',
    home: { name: '남아공',   flag: '🇿🇦' },
    away: { name: '대한민국', flag: '🇰🇷' },
    venue: '에스타디오 BBVA, 몬테레이', isKor: true
  },
  // 개막전
  {
    kstDate: '2026-06-12', kstTime: '09:00', group: 'A',
    home: { name: '멕시코',   flag: '🇲🇽' },
    away: { name: '남아공',   flag: '🇿🇦' },
    venue: '아스테카 스타디움, 멕시코시티', isKor: false
  },
  // 주요 경기
  {
    kstDate: '2026-06-13', kstTime: '09:00', group: 'L',
    home: { name: '잉글랜드', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
    away: { name: '크로아티아', flag: '🇭🇷' },
    venue: '메트라이프 스타디움, 뉴저지', isKor: false
  },
  {
    kstDate: '2026-06-14', kstTime: '06:00', group: 'J',
    home: { name: '아르헨티나', flag: '🇦🇷' },
    away: { name: '오스트리아', flag: '🇦🇹' },
    venue: '아틀란타, 조지아', isKor: false
  },
  {
    kstDate: '2026-06-15', kstTime: '06:00', group: 'I',
    home: { name: '프랑스',   flag: '🇫🇷' },
    away: { name: '세네갈',   flag: '🇸🇳' },
    venue: '소파이 스타디움, LA', isKor: false
  },
  {
    kstDate: '2026-06-16', kstTime: '06:00', group: 'C',
    home: { name: '브라질',   flag: '🇧🇷' },
    away: { name: '스코틀랜드', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
    venue: '로즈볼, LA', isKor: false
  },
  {
    kstDate: '2026-06-17', kstTime: '06:00', group: 'K',
    home: { name: '포르투갈', flag: '🇵🇹' },
    away: { name: '콜롬비아', flag: '🇨🇴' },
    venue: '하드록 스타디움, 마이애미', isKor: false
  },
  {
    kstDate: '2026-06-18', kstTime: '06:00', group: 'H',
    home: { name: '스페인',   flag: '🇪🇸' },
    away: { name: '우루과이', flag: '🇺🇾' },
    venue: '카우보이 스타디움, 달라스', isKor: false
  },
  {
    kstDate: '2026-06-22', kstTime: '06:00', group: 'E',
    home: { name: '독일',     flag: '🇩🇪' },
    away: { name: '코트디부아르', flag: '🇨🇮' },
    venue: '루카스오일 스타디움, 인디애나폴리스', isKor: false
  },
  {
    kstDate: '2026-06-23', kstTime: '06:00', group: 'F',
    home: { name: '네덜란드', flag: '🇳🇱' },
    away: { name: '일본',     flag: '🇯🇵' },
    venue: '시애틀', isKor: false
  }
];

// ── 조편성 렌더 ───────────────────────────────────────────
function renderWCGroups() {
  const el = document.getElementById('wc-groups-grid');
  if (!el) return;
  el.innerHTML = WC_GROUPS.map(g => {
    const advCount = g.teams.filter(t => t.advance).length;
    return `
    <div class="group-card">
      <div class="group-head">
        <span class="group-id">Group ${g.group}</span>
        <span style="font-size:10px;color:var(--text-mute);font-weight:600">16강 예상 ${advCount}팀</span>
      </div>
      <div class="group-teams">
        ${g.teams.map((t, i) => {
          const rowCls = [
            t.advance ? 'is-adv' : '',
            t.kor     ? 'is-kor' : '',
            t.host    ? 'is-host': ''
          ].filter(Boolean).join(' ');
          const showLine = !t.advance && i > 0 && g.teams[i-1].advance;
          const playersHtml = t.players && t.players.length
            ? `<span class="t-players">⭐ ${t.players.map(esc).join(' · ')}</span>`
            : '';
          return `
            ${showLine ? '<div style="height:1px;background:rgba(52,211,153,.2);margin:0 14px"></div>' : ''}
            <div class="group-team-row${rowCls ? ' ' + rowCls : ''}">
              ${t.advance ? '<div class="adv-dot"></div>' : '<div style="width:8px;flex-shrink:0"></div>'}
              <span class="t-flag">${t.flag}</span>
              <div class="t-info">
                <span class="t-name">${esc(t.name)}</span>
                ${playersHtml}
              </div>
              ${t.advance ? '<span class="t-tag tag-adv">16강↑</span>' : ''}
              ${t.host    ? '<span class="t-tag tag-host">개최국</span>' : ''}
              ${t.kor     ? '<span class="t-tag tag-kor">KOR</span>'    : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
  }).join('');
}

// ── 일정 렌더 ─────────────────────────────────────────────
function renderWCSchedule(filter) {
  const el = document.getElementById('wc-schedule');
  if (!el) return;

  const list = filter === 'kor'
    ? WC_SCHEDULE.filter(m => m.isKor)
    : WC_SCHEDULE;

  if (list.length === 0) {
    el.innerHTML = '<div class="no-sched">표시할 경기가 없습니다.</div>';
    return;
  }

  const sorted = [...list].sort((a, b) =>
    (a.kstDate + a.kstTime).localeCompare(b.kstDate + b.kstTime)
  );

  const byDate = {};
  sorted.forEach(m => {
    if (!byDate[m.kstDate]) byDate[m.kstDate] = [];
    byDate[m.kstDate].push(m);
  });

  el.innerHTML = Object.entries(byDate).map(([date, matches]) => {
    const d = new Date(date + 'T00:00:00+09:00');
    const dateStr    = d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
    const weekdayStr = d.toLocaleDateString('ko-KR', { weekday: 'long' });
    return `
      <div class="sched-day-block">
        <div class="sched-day-head">
          <span class="sched-date">${dateStr}</span>
          <span class="sched-weekday">${weekdayStr}</span>
          <div class="sched-line"></div>
        </div>
        ${matches.map(m => `
          <div class="match-row${m.isKor ? ' is-kor' : ''}">
            <div class="match-time-col">
              <div class="match-kst">${m.kstTime}</div>
              <div class="match-kst-note">한국시간</div>
            </div>
            <div class="match-teams-col">
              <div class="match-team">
                <span class="m-flag">${m.home.flag}</span>
                ${esc(m.home.name)}
              </div>
              <span class="m-vs">vs</span>
              <div class="match-team away">
                <span class="m-flag">${m.away.flag}</span>
                ${esc(m.away.name)}
              </div>
            </div>
            <div class="match-meta-col">
              <div class="match-grp-badge">Group ${m.group}</div>
              <div class="match-venue">${esc(m.venue)}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }).join('');
}

// ── 월드컵 2026 카운트다운 ──────────────────────────────────
function startCountdown() {
  const target = new Date('2026-06-11T19:00:00-06:00'); // 멕시코시티 개막전
  const blocks = document.querySelectorAll('#wc-countdown .cd-block .cd-num');

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      document.getElementById('wc-countdown').innerHTML = '<span class="wc-live">🏆 월드컵 진행 중!</span>';
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const vals = [d, String(h).padStart(2,'0'), String(m).padStart(2,'0'), String(s).padStart(2,'0')];
    blocks.forEach((el, i) => { el.textContent = vals[i]; });
  }
  tick();
  setInterval(tick, 1000);
}

// ── 탭 전환 ───────────────────────────────────────────────
function initTabs() {
  const tabs     = document.querySelectorAll('.tab');
  const contents = document.querySelectorAll('.tab-content');
  const loaded   = new Set(['epl']);

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');

      if (!loaded.has(tab.dataset.tab)) {
        loaded.add(tab.dataset.tab);
        if (tab.dataset.tab === 'kl') loadKLeague();
      }
    });
  });
}

// ── 초기화 ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  loadEPL();
  startCountdown();
  renderHighlights('epl-highlights', 'epl');
  renderHighlights('kl-highlights',  'kl');
  renderHighlights('wc-highlights',  'wc');
  renderWCGroups();
  renderWCSchedule('all');

  // 일정 필터 버튼
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderWCSchedule(btn.dataset.filter);
    });
  });
});
