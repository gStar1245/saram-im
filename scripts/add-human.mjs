// 친구가 보낸 문제 링크를 '다음 단톡방' 목록(data/humans.json)에 추가한다. 내용을 보고 직접 넣는 것이 검수다.
//   npm run add-human -- "https://...#p-..."
import { readFileSync, writeFileSync } from 'node:fs'
import { decodePuzzle } from '../src/game.js'

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'))
const rooms = read('rooms.json')
const humans = read('humans.json')
const puzzle = decodePuzzle(process.argv[2] ?? '', rooms)

if (!puzzle) {
  console.error('링크를 읽을 수 없습니다. #p- 뒤까지 전체를 따옴표로 감싸 넣으세요.')
  process.exit(1)
}
const questions = rooms.find((r) => r.id === puzzle.room).questions
questions.forEach((q, i) => console.log(`${q}\n  → ${puzzle.answers[i]}`))
if (humans.some((h) => JSON.stringify(h) === JSON.stringify(puzzle))) {
  console.log('이미 들어 있습니다.')
} else {
  humans.push(puzzle)
  writeFileSync(new URL('../data/humans.json', import.meta.url), JSON.stringify(humans, null, 2) + '\n')
  console.log(`추가했습니다. 총 ${humans.length}개. 빼려면 data/humans.json에서 지우세요.`)
}
