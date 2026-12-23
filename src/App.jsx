import { useEffect, useRef, useState } from 'react'
import rooms from '../data/rooms.json'
import humans from '../data/humans.json'
import { ANSWER_MAX, buildGame, checkAnswers, cleanAnswer, decodePuzzle, encodePuzzle, pickHideRoom, pickPuzzle } from './game.js'
import { PERSONAS } from './personas.js'
import { load, save } from './store.js'

const PREVIEW = import.meta.env.VITE_PREVIEW === '1' // Claude 체험판 전용
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const primary = 'w-full rounded-md bg-ink px-5 py-4 text-lg font-bold text-sheet'
const secondary = 'w-full rounded-md border border-ink px-5 py-3 font-semibold'
const COLORS = ['#1d5f55', '#8a4b12', '#3c4f9e', '#8a2f5c']

const puzzleUrl = (p) => `${import.meta.env.VITE_SHARE_BASE ?? location.href.split('#')[0]}#${encodePuzzle(p)}`

export default function App() {
  const [linked, setLinked] = useState(() => decodePuzzle(location.hash, rooms))
  const [badLink, setBadLink] = useState(() => location.hash.startsWith('#p-') && !linked)
  const [view, setView] = useState({ name: 'home' }) // home | chat | result | hide | made
  const [stats, setStats] = useState(load)

  const go = (next) => { setView(next); scrollTo(0, 0) }

  useEffect(() => {
    const onHash = () => {
      const p = decodePuzzle(location.hash, rooms)
      setLinked(p)
      setBadLink(location.hash.startsWith('#p-') && !p)
      go({ name: 'home' })
    }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  const see = (room, extra = {}) => setStats((s) => save({ ...s, ...extra, seen: [...new Set([...s.seen, room])] }))
  const play = (puzzle, own = false) => go({ name: 'chat', id: crypto.randomUUID(), own, game: buildGame(rooms, puzzle) })
  const hide = () => go({ name: 'hide', room: pickHideRoom(rooms, stats.seen) })
  const next = pickPuzzle(humans, stats.seen)

  function guess(picked) {
    const { game, own } = view
    const correct = game.members.find((m) => m.name === picked).kind === 'human'
    // 같은 방을 다시 했거나 내가 낸 문제면 전적에 넣지 않는다.
    const counts = !own && !stats.seen.includes(game.puzzle.room)
    see(game.puzzle.room, counts ? { plays: stats.plays + 1, wins: stats.wins + (correct ? 1 : 0) } : {})
    go({ name: 'result', game, own, picked, correct })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {view.name === 'home' && <Home linked={linked} badLink={badLink} next={next} stats={stats} onPlay={play} onHide={hide} />}
      {view.name === 'chat' && <Chat key={view.id} game={view.game} onGuess={guess} />}
      {view.name === 'result' && <Result {...view} stats={stats} next={next} onPlay={play} onHide={hide} />}
      {view.name === 'hide' && <Hide key={view.room.id} room={view.room} onBack={() => go({ name: 'home' })} onDone={(puzzle) => { see(puzzle.room); go({ name: 'made', puzzle }) }} />}
      {view.name === 'made' && <Made puzzle={view.puzzle} onTry={() => play(view.puzzle, true)} onHide={hide} />}
    </main>
  )
}

function Home({ linked, badLink, next, stats, onPlay, onHide }) {
  const puzzle = linked ?? next
  return (
    <>
      <div className="flex flex-1 flex-col justify-center py-10">
        <h1 className="text-7xl leading-none font-extrabold tracking-tight">사람임</h1>
        <p className="mt-6 text-xl leading-relaxed">
          {linked ? <>누가 이 단톡방에 숨어 있어요.<br />셋은 AI, 사람은 한 명.</> : <>직장인 단톡방에 넷이 있습니다.<br />셋은 AI, 사람은 한 명.</>}
        </p>
        {!puzzle && <p className="mt-3 text-soft">AI 셋 사이에 숨은 다음, 링크를 보내 친구가 찾게 해보세요.</p>}
        {badLink && <p role="alert" className="mt-5 rounded-md bg-seal px-4 py-3 text-sm font-semibold text-white">링크가 잘렸거나 잘못됐어요. 보낸 사람에게 전체 링크를 다시 받아주세요.</p>}
        {linked && stats.seen.includes(linked.room) && <p className="mt-5 text-soft">이미 본 단톡방이라 전적에는 들어가지 않아요.</p>}
        {stats.plays > 0 && <p className="mt-6 font-semibold text-pine">지금까지 {stats.plays}판 중 {stats.wins}번 찾았어요</p>}
        {PREVIEW && <p className="mt-6 border-t border-line pt-3 text-sm text-soft">미리보기입니다. 여기서 만든 링크는 GitHub에 배포한 뒤부터 열려요.</p>}
      </div>
      <div className="space-y-3">
        {puzzle && <button className={primary} onClick={() => onPlay(puzzle)}>사람 찾기</button>}
        <button className={puzzle ? secondary : primary} onClick={onHide}>단톡방에 숨기</button>
      </div>
    </>
  )
}

function Face({ name, members }) {
  const i = members.findIndex((m) => m.name === name)
  return <span aria-hidden="true" style={{ background: COLORS[i] }} className="grid size-9 shrink-0 place-items-center rounded-full font-bold text-white">{name[0]}</span>
}

function Bubble({ name, members, children }) {
  return (
    <div className="flex gap-2.5">
      <Face name={name} members={members} />
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-sm font-semibold text-soft">{name}</p>
        <p className="w-fit max-w-[95%] rounded-xl rounded-tl-sm bg-sheet px-4 py-2.5">{children}</p>
      </div>
    </div>
  )
}

const Mine = ({ children }) => <p className="mt-5 ml-auto w-fit max-w-[80%] rounded-xl rounded-tr-sm bg-pine px-4 py-2.5 text-white">{children}</p>

function Chat({ game, onGuess }) {
  const { members, rounds } = game
  const [asked, setAsked] = useState(0)
  const [log, setLog] = useState([])
  const [typing, setTyping] = useState(null)
  const [busy, setBusy] = useState(false)
  const alive = useRef(true)
  const end = useRef(null)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'end' }) }, [log, typing, busy])

  async function ask() {
    const { question, replies } = rounds[asked]
    setBusy(true)
    setAsked(asked + 1)
    setLog((l) => [...l, { question }])
    for (const r of replies) {
      setTyping(r.name)
      // 입력 속도가 단서가 되지 않도록 모두에게 같은 규칙의 지연을 준다.
      await sleep(500 + Math.min(r.text.length * 18, 700) + Math.random() * 400)
      if (!alive.current) return
      setLog((l) => [...l, r])
    }
    setTyping(null)
    setBusy(false)
  }

  const left = rounds.length - asked

  return (
    <>
      <header className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b-2 border-ink bg-paper px-5 py-3">
        <h1 className="text-lg font-extrabold">직장인 단톡방</h1>
        <p className="text-sm font-semibold text-soft">남은 질문 {left}</p>
      </header>
      <div className="flex-1 space-y-3 py-5" aria-live="polite">
        <p className="text-center text-sm text-soft">{members.map((m) => m.name).join(', ')}님이 들어왔습니다</p>
        {log.map((l, i) => l.question ? <Mine key={i}>{l.question}</Mine> : <Bubble key={i} name={l.name} members={members}>{l.text}</Bubble>)}
        {typing && <Bubble name={typing} members={members}><span className="dot text-soft">입력 중</span></Bubble>}
      </div>
      {!busy && left > 0 && (
        <button onClick={ask} className={`${primary} mb-5 text-left`}>
          <span className="block text-sm font-semibold opacity-75">{asked === 0 ? '첫 질문 던지기' : '다음 질문 던지기'}</span>{rounds[asked].question}
        </button>
      )}
      {!busy && asked > 0 && (
        <div className="border-t border-line pt-4">
          <p className="mb-3 font-bold">{left > 0 ? '벌써 찾았다면 지금 골라도 돼요' : '사람은 누구?'}</p>
          <div className="grid grid-cols-2 gap-3">
            {members.map((m) => (
              <button key={m.name} onClick={() => onGuess(m.name)} className="flex min-h-14 items-center gap-3 rounded-md border border-ink bg-sheet px-3 text-lg font-bold"><Face name={m.name} members={members} />{m.name}</button>
            ))}
          </div>
        </div>
      )}
      <div ref={end} />
    </>
  )
}

function Result({ game, own, picked, correct, stats, next, onPlay, onHide }) {
  const { members, puzzle } = game
  const human = members.find((m) => m.kind === 'human')
  return (
    <>
      <section className="border-2 border-ink bg-sheet p-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl leading-tight font-extrabold">사람은<br />{human.name}</h1>
          <p className={`stamp mt-2 rounded border-4 px-4 py-1 text-3xl font-extrabold ${correct ? 'border-pine text-pine' : 'border-seal text-seal'}`}>{correct ? '사람임' : 'AI였음'}</p>
        </div>
        <ul className="mt-6 divide-y divide-line border-t border-line">
          {members.map((m) => (
            <li key={m.name} className="flex gap-3 py-4">
              <Face name={m.name} members={members} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{m.name}, {m.kind === 'human' ? '사람' : 'AI'}{m.name === picked && <span className="ml-2 text-seal">내가 고름</span>}</p>
                {m.kind === 'human'
                  ? <p className="text-sm text-soft">AI 셋 사이에 숨으려고 직접 쓴 답</p>
                  : (
                    <>
                      <p className="text-sm text-soft">{m.source}, '{PERSONAS[m.style].name}' 역할. {PERSONAS[m.style].reveal}</p>
                      <details className="mt-1 text-sm">
                        <summary className="cursor-pointer py-1 font-semibold">AI 역할 지시문</summary>
                        <p className="mt-1 leading-relaxed whitespace-pre-wrap text-soft">{PERSONAS[m.style].prompt}</p>
                      </details>
                    </>
                  )}
              </div>
            </li>
          ))}
        </ul>
        {!own && stats.plays > 0 && <p className="border-t border-line pt-4 font-semibold">지금까지 {stats.plays}판 중 {stats.wins}번 찾았어요</p>}
      </section>
      <div className="mt-auto space-y-3 pt-6">
        <button className={primary} onClick={onHide}>이번엔 내가 숨기</button>
        {next && <button className={secondary} onClick={() => onPlay(next)}>다음 단톡방</button>}
        <Share url={puzzleUrl(puzzle)} text={own ? '나 사람임. 이 단톡방에서 찾아봐' : correct ? '나는 찾았는데 너도 찾나 보자' : '나는 속았어. 너는 찾을 수 있어?'} label="이 문제 보내기" className={secondary} />
      </div>
    </>
  )
}

function Hide({ room, onBack, onDone }) {
  const [answers, setAnswers] = useState(['', '', ''])
  const [error, setError] = useState('')
  const [samples] = useState(() => room.ai.slice(0, 3))

  function submit(e) {
    e.preventDefault()
    const problem = checkAnswers(answers)
    if (problem) return setError(problem)
    onDone({ room: room.id, answers: answers.map(cleanAnswer) })
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      <div>
        <button type="button" onClick={onBack} className="py-2 font-semibold underline underline-offset-4">처음으로</button>
        <h1 className="mt-3 text-3xl font-extrabold">AI 사이에 숨으세요</h1>
        <p className="mt-2 text-soft">AI 셋은 사람인 척하고 있어요. 튀지 않게 섞이면 이깁니다.</p>
      </div>
      {room.questions.map((q, i) => (
        <div key={q} className="space-y-3">
          <Mine>{q}</Mine>
          {samples.map((s) => <p key={s.style} className="w-fit max-w-[90%] rounded-xl rounded-tl-sm bg-sheet px-4 py-2.5">{s.answers[i]}</p>)}
          <label className="block">
            <span className="text-sm font-semibold">내 답</span>
            <input required maxLength={ANSWER_MAX} autoComplete="off" value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} className="mt-1 w-full rounded-md border-2 border-ink bg-sheet px-3 py-3 text-base" />
          </label>
        </div>
      ))}
      {error && <p role="alert" className="rounded-md bg-seal px-4 py-3 text-sm font-semibold text-white">{error}</p>}
      <div>
        <p className="mb-3 text-sm text-soft">답은 링크를 받은 사람 모두가 볼 수 있어요. 이름, 회사, 연락처는 적지 마세요.</p>
        <button className={primary}>숨기 완료</button>
      </div>
    </form>
  )
}

function Made({ puzzle, onTry, onHide }) {
  return (
    <>
      <div className="flex flex-1 flex-col justify-center py-10">
        <h1 className="text-4xl leading-tight font-extrabold">숨었어요.<br />이제 찾게 해보세요.</h1>
        <p className="mt-4 text-lg text-soft">링크를 받은 사람은 AI 셋과 당신이 섞인 단톡방을 보게 됩니다.</p>
        {PREVIEW && <p className="mt-6 border-t border-line pt-3 text-sm text-soft">미리보기라서 이 링크는 GitHub에 배포한 뒤부터 열려요. 지금은 아래 '내 문제 해보기'로 확인하세요.</p>}
      </div>
      <div className="space-y-3">
        <Share url={puzzleUrl(puzzle)} text="나 사람임. 이 단톡방에서 찾아봐" label="링크 보내기" className={primary} />
        <button className={secondary} onClick={onTry}>내 문제 해보기</button>
        <button className="w-full py-2 font-semibold underline underline-offset-4" onClick={onHide}>다른 단톡방에 숨기</button>
      </div>
    </>
  )
}

function Share({ url, text, label, className }) {
  const [state, setState] = useState('') // copied | manual

  async function share() {
    if (navigator.share && !PREVIEW) {
      try {
        return await navigator.share({ title: '사람임', text, url })
      } catch (e) {
        if (e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      setState('copied')
    } catch {
      setState('manual')
    }
  }

  return (
    <div>
      <button className={className} onClick={share}>{label}</button>
      <div role="status">
        {state === 'copied' && <p className="mt-2 text-center text-sm font-semibold text-pine">링크를 복사했어요. 카톡에 붙여넣으세요.</p>}
        {state === 'manual' && (
          <label className="mt-2 block text-sm text-soft">자동 복사가 막혀 있어요. 길게 눌러 복사하세요.
            <input readOnly value={url} onFocus={(e) => e.target.select()} className="mt-1 w-full rounded-md border border-line bg-sheet px-3 py-3 text-base text-ink" />
          </label>
        )}
      </div>
    </div>
  )
}
