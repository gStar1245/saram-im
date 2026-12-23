import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ANSWER_MAX, NAMES, buildGame, checkAnswers, decodePuzzle, encodePuzzle, pickHideRoom, pickPuzzle } from '../src/game.js'
import { PERSONAS } from '../src/personas.js'

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'))
const rooms = read('rooms.json')
const humans = read('humans.json')
const puzzle = { room: rooms[0].id, answers: ['김밥 "참치"', '새벽 1시 ㅠㅠ 🥲', '+/=?&#<b>'] }

test('데이터: 방마다 질문 3개, AI 3명 이상, 답 길이 규칙을 지킨다', () => {
  assert.equal(new Set(rooms.map((r) => r.id)).size, rooms.length)
  for (const r of rooms) {
    assert.equal(r.questions.length, 3, r.id)
    assert.ok(r.ai.length >= 3, r.id)
    for (const a of r.ai) {
      assert.ok(PERSONAS[a.style], `${r.id}/${a.style}`)
      assert.equal(checkAnswers(a.answers), null, `${r.id}/${a.style}`)
    }
  }
})

test('데이터: 등록된 사람 답변이 모두 유효하다', () => {
  for (const h of humans) {
    assert.ok(rooms.some((r) => r.id === h.room), h.room)
    assert.equal(checkAnswers(h.answers), null, h.room)
  }
})

test('한 판은 항상 사람 1명 + AI 3명이고 이름이 겹치지 않는다', () => {
  for (let i = 0; i < 300; i++) {
    const g = buildGame(rooms, puzzle)
    assert.equal(g.members.filter((m) => m.kind === 'human').length, 1)
    assert.equal(g.members.filter((m) => m.kind === 'ai').length, 3)
    assert.equal(new Set(g.members.map((m) => m.name)).size, 4)
    assert.ok(g.members.every((m) => NAMES.includes(m.name)))
  }
})

test('각 질문에 넷이 한 번씩, 자기 답으로 답한다', () => {
  const g = buildGame(rooms, puzzle)
  g.rounds.forEach((round, i) => {
    assert.equal(round.replies.length, 4)
    for (const m of g.members) assert.equal(round.replies.find((r) => r.name === m.name).text, m.answers[i])
  })
})

test('사람의 자리와 답하는 순서가 한쪽으로 쏠리지 않는다', () => {
  const seat = [0, 0, 0, 0]
  const order = [0, 0, 0, 0]
  for (let i = 0; i < 4000; i++) {
    const g = buildGame(rooms, puzzle)
    const at = g.members.findIndex((m) => m.kind === 'human')
    seat[at]++
    order[g.rounds[0].replies.findIndex((r) => r.name === g.members[at].name)]++
  }
  for (const n of [...seat, ...order]) assert.ok(n > 850 && n < 1150, `${seat} / ${order}`)
})

test('링크: 한글, 이모지, 특수문자가 그대로 복원된다', () => {
  const code = encodePuzzle(puzzle)
  assert.match(code, /^p-[\w-]+$/)
  assert.deepEqual(decodePuzzle(`#${code}`, rooms), puzzle)
  assert.deepEqual(decodePuzzle(`https://example.com/x/#${code}`, rooms), puzzle)
})

test('링크: 최대 길이 답변도 2,000자 이내다', () => {
  const answers = Array(3).fill('가'.repeat(ANSWER_MAX))
  assert.ok(encodePuzzle({ room: rooms[0].id, answers }).length < 2000)
})

test('링크: 잘리거나 조작된 값은 거부한다', () => {
  const code = encodePuzzle(puzzle)
  const raw = (v) => 'p-' + Buffer.from(JSON.stringify(v)).toString('base64url')
  const bad = ['', '#', '#p-', '#p-%%%', code.slice(0, -8), raw(null), raw({}), raw(['없는방', 'a', 'b', 'c']),
    raw([rooms[0].id, 'a', 'b']), raw([rooms[0].id, 'a', 'b', 3]), raw([rooms[0].id, 'a', 'b', ' ']),
    raw([rooms[0].id, 'a', 'b', '가'.repeat(ANSWER_MAX + 1)]), raw([rooms[0].id, 'a', 'b', 'https://spam.example'])]
  for (const b of bad) assert.equal(decodePuzzle(b, rooms), null, b)
})

test('입력: 빈칸, 초과, 링크, 연락처를 막고 평범한 숫자는 통과시킨다', () => {
  for (const x of ['', '   ', '가'.repeat(ANSWER_MAX + 1), 'www.a.com', 'me@a.com', '010-1234-5678', '01012345678']) {
    assert.ok(checkAnswers(['a', 'b', x]), x)
  }
  assert.equal(checkAnswers(['새벽 2시', '3000원', '10분만']), null)
})

test('이미 본 방은 다시 고르지 않는다', () => {
  const pool = rooms.slice(0, 2).map((r) => ({ room: r.id, answers: ['a', 'b', 'c'] }))
  assert.equal(pickPuzzle(pool, [rooms[0].id]).room, rooms[1].id)
  assert.equal(pickPuzzle(pool, rooms.map((r) => r.id)), null)
  assert.equal(pickPuzzle([], []), null)
  assert.equal(pickHideRoom(rooms, rooms.slice(1).map((r) => r.id)).id, rooms[0].id)
  assert.ok(pickHideRoom(rooms, rooms.map((r) => r.id)))
})
