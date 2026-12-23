// (나중용) 로컬 LLM으로 각 방의 AI 답변을 늘린다. 게임은 방마다 답변 중 3개를 무작위로 쓴다.
//   $env:LLM_BASE_URL="http://localhost:1234/v1"   # LM Studio. 생략하면 Ollama
//   $env:LLM_MODEL="모델명"; npm run generate
import { readFileSync, writeFileSync } from 'node:fs'
import { ANSWER_MAX, cleanAnswer } from '../src/game.js'
import { PERSONAS } from '../src/personas.js'

const base = process.env.LLM_BASE_URL ?? 'http://localhost:11434/v1'
const model = process.env.LLM_MODEL
if (!model) {
  console.error('LLM_MODEL을 지정하세요.')
  process.exit(1)
}
const file = new URL('../data/rooms.json', import.meta.url)
const rooms = JSON.parse(readFileSync(file, 'utf8'))

for (const room of rooms) {
  for (const [style, p] of Object.entries(PERSONAS)) {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 1,
        messages: [
          { role: 'system', content: p.prompt },
          { role: 'user', content: `질문: ${JSON.stringify(room.questions)}\n\n같은 순서로 답변 3개만 담은 JSON 문자열 배열 하나만 출력해.` },
        ],
      }),
    })
    if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`)
    const text = (await res.json()).choices[0].message.content
    try {
      const answers = JSON.parse(text.slice(text.lastIndexOf('['), text.lastIndexOf(']') + 1)).map(cleanAnswer)
      if (answers.length !== 3 || answers.some((a) => !a || a.length > ANSWER_MAX)) throw new Error('개수 또는 길이가 맞지 않음')
      room.ai.push({ style, source: model, answers })
      writeFileSync(file, JSON.stringify(rooms, null, 2) + '\n')
      console.log(`OK   ${room.id}/${style}`)
    } catch (e) {
      console.log(`SKIP ${room.id}/${style}: ${e.message}`)
    }
  }
}
