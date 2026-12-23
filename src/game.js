// 화면과 무관한 게임 규칙. tests/game.test.js가 이 파일을 검증한다.
export const ANSWER_MAX = 60
export const NAMES = ['감자', '두부', '만두', '호빵', '단무지', '식혜', '누룽지', '어묵']

export function shuffle(list, rand = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 문제 = { room: 방 id, answers: 사람 답 3개 }
export function buildGame(rooms, puzzle, rand = Math.random) {
  const room = rooms.find((r) => r.id === puzzle.room)
  const names = shuffle(NAMES, rand)
  const members = shuffle([
    { kind: 'human', answers: puzzle.answers },
    ...shuffle(room.ai, rand).slice(0, 3).map((a) => ({ ...a, kind: 'ai' })),
  ], rand).map((m, i) => ({ ...m, name: names[i] }))
  return {
    puzzle,
    members,
    // 답하는 순서가 단서가 되지 않도록 질문마다 섞는다.
    rounds: room.questions.map((question, i) => ({
      question,
      replies: shuffle(members, rand).map((m) => ({ name: m.name, text: m.answers[i] })),
    })),
  }
}

export const cleanAnswer = (text) => String(text ?? '').trim().replace(/\s+/g, ' ')

export function checkAnswers(answers) {
  if (!Array.isArray(answers) || answers.length !== 3) return '답 3개를 모두 적어주세요.'
  if (answers.some((a) => typeof a !== 'string' || !cleanAnswer(a))) return '빈칸 없이 적어주세요.'
  if (answers.some((a) => cleanAnswer(a).length > ANSWER_MAX)) return `한 칸에 ${ANSWER_MAX}자까지 쓸 수 있어요.`
  if (answers.some((a) => /https?:|www\.|\S+@\S+\.\S|01\d[-.\s]?\d{3,4}[-.\s]?\d{4}/i.test(a))) return '링크, 이메일, 전화번호는 넣을 수 없어요.'
  return null
}

// 문제를 링크에 담는다. 서버가 없으므로 답이 링크 안에 들어간다. 암호화가 아니라 눈으로 바로 읽히지 않게만 한다.
export function encodePuzzle({ room, answers }) {
  const bytes = new TextEncoder().encode(JSON.stringify([room, ...answers.map(cleanAnswer)]))
  return 'p-' + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function decodePuzzle(text, rooms) {
  try {
    const code = /(?:^|#)p-([\w-]+)\s*$/.exec(text)[1]
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))))
    if (!Array.isArray(data)) return null
    const [room, ...answers] = data
    if (!rooms.some((r) => r.id === room) || checkAnswers(answers)) return null
    return { room, answers: answers.map(cleanAnswer) }
  } catch {
    return null
  }
}

// 이미 본 방은 AI 답이 드러났으므로 피한다. 다 봤으면 null.
export const pickPuzzle = (humans, seen, rand = Math.random) => shuffle(humans.filter((h) => !seen.includes(h.room)), rand)[0] ?? null

export function pickHideRoom(rooms, seen, rand = Math.random) {
  const fresh = rooms.filter((r) => !seen.includes(r.id))
  return shuffle(fresh.length ? fresh : rooms, rand)[0]
}
