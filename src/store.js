// 이 브라우저에만 남는 기록: 본 방, 전적
const KEY = 'saram-im-v1'
const EMPTY = { seen: [], plays: 0, wins: 0 }

export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(d?.seen) && Number.isInteger(d.plays) && Number.isInteger(d.wins)) return d
  } catch { /* 저장소를 못 쓰면 새 기록으로 시작 */ }
  return EMPTY
}

export function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* 무시 */ }
  return data
}
