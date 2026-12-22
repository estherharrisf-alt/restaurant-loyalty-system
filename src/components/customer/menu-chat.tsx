'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpIcon, ChevronLeftIcon } from '@/components/ui/icons'
import { ThemeToggle } from '@/components/ui/theme-toggle'

type Card = { name: string; subtitle: string; price: string; isStarter: boolean }
type Turn =
  | { id: number; role: 'user'; text: string }
  | {
      id: number
      role: 'assistant'
      text: string
      itemIds: string[]
      shown: number
      error?: boolean
    }

const CATEGORIES = [
  { label: 'Starters', question: 'What starters do you have?' },
  { label: 'Mains', question: 'What mains do you have?' },
  { label: 'Desserts', question: 'What desserts do you have?' },
  { label: 'Drinks', question: 'What drinks do you have?' },
]
const SUGGESTIONS = [
  'Is the chicken gluten-free?',
  'Something spicy and vegetarian?',
  'What do you recommend?',
  'What can I get for free?',
]

/** Renders **bold** dish names; everything else is plain text (no HTML from the server). */
function RichText({ text }: { text: string }) {
  return text.split(/(\*\*.+?\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <b key={i} className="font-semibold">
        {part.slice(2, -2)}
      </b>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function MenuChat({
  firstName,
  freeStarter,
  cards,
}: {
  firstName: string
  freeStarter: boolean
  cards: Record<string, Card>
}) {
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: 0,
      role: 'assistant',
      text: `Hi ${firstName}! I'm Bistro AI. Ask me anything about the menu: what's in a dish, what's spicy, prices or allergies.`,
      itemIds: [],
      shown: Number.MAX_SAFE_INTEGER,
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [category, setCategory] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const nextId = useRef(1)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'end',
    })
  }, [turns, busy])

  async function ask(question: string) {
    const text = question.trim()
    if (!text || busy) return
    const history = turns
      .filter((t) => t.id !== 0 && !(t.role === 'assistant' && t.error))
      .map((t) => ({ role: t.role, text: t.text }))
      .slice(-6)
    setTurns((prev) => [...prev, { id: nextId.current++, role: 'user', text }])
    setInput('')
    setBusy(true)

    let answer: { text: string; itemIds: string[]; error?: boolean }
    try {
      const res = await fetch('/api/ai/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, history }),
      })
      const data = await res.json()
      answer = res.ok
        ? { text: data.text, itemIds: data.itemIds ?? [] }
        : {
            text: data.error ?? 'Sorry, something went wrong. Please try again.',
            itemIds: [],
            error: true,
          }
    } catch {
      answer = {
        text: "Sorry, I couldn't reach the kitchen. Please try again.",
        itemIds: [],
        error: true,
      }
    }

    const id = nextId.current++
    const words = answer.text.split(' ')
    const instant = prefersReducedMotion()
    setTurns((prev) => [
      ...prev,
      { id, role: 'assistant', ...answer, shown: instant ? words.length : 0 },
    ])
    setBusy(false)
    setAnnouncement(answer.text.replace(/\*\*/g, ''))
    if (instant) return
    // Reveal word by word so every answer feels live, whichever engine wrote it.
    let shown = 0
    const timer = window.setInterval(() => {
      shown += 2
      setTurns((prev) =>
        prev.map((t) => (t.id === id && t.role === 'assistant' ? { ...t, shown } : t)),
      )
      if (shown >= words.length) window.clearInterval(timer)
    }, 35)
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setCategory(null)
    void ask(input)
  }

  const onlyGreeting = turns.length === 1

  return (
    <>
      <header className="flex items-center gap-2.5 px-1 pt-2">
        <Link
          href="/me"
          aria-label="Back to your reward"
          className="border-line text-ink hover:border-line-strong flex size-11 items-center justify-center rounded-xl border"
        >
          <ChevronLeftIcon size={18} />
        </Link>
        <div className="mr-auto flex flex-col">
          <h1 className="font-display text-lg font-bold">Sinkor Bistro</h1>
          <p className="text-accent-text text-xs font-semibold tracking-[0.06em]">AI MENU</p>
        </div>
        <ThemeToggle />
      </header>

      <div role="group" aria-label="Browse by course" className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => {
          const selected = category === c.label
          return (
            <button
              key={c.label}
              type="button"
              aria-pressed={selected}
              disabled={busy}
              onClick={() => {
                setCategory(c.label)
                void ask(c.question)
              }}
              className={`min-h-11 rounded-full px-3.5 text-[13px] transition-colors ${selected ? 'bg-chip text-ink' : 'border-line text-muted hover:text-ink hover:border-line-strong border'}`}
            >
              {c.label}
            </button>
          )
        })}
      </div>

      <section aria-label="Conversation" className="flex flex-1 flex-col gap-3">
        {turns.map((turn) =>
          turn.role === 'user' ? (
            <p
              key={turn.id}
              className="bg-ink text-bg max-w-[78%] self-end rounded-[18px_18px_4px_18px] px-3.5 py-2.5 text-sm leading-[1.45] break-words"
            >
              <span className="sr-only">You: </span>
              {turn.text}
            </p>
          ) : (
            <AssistantTurn key={turn.id} turn={turn} cards={cards} freeStarter={freeStarter} />
          ),
        )}

        {busy && (
          <div className="flex flex-col gap-1.5" aria-hidden="true">
            <span className="text-accent-text text-xs font-semibold">Bistro AI</span>
            <span className="border-line bg-surface flex w-16 items-center justify-center gap-1 rounded-[4px_18px_18px_18px] border px-3.5 py-4">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="bg-muted size-1.5 animate-bounce rounded-full"
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              ))}
            </span>
          </div>
        )}

        {onlyGreeting && !busy && (
          <div className="flex flex-col gap-2">
            <p className="text-muted text-xs">Try asking</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void ask(s)}
                  className="border-line bg-surface text-ink hover:border-line-strong min-h-11 rounded-full border px-3.5 text-left text-[13px]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </section>

      <p className="sr-only" aria-live="polite">
        {busy ? 'Bistro AI is typing' : announcement}
      </p>

      <form onSubmit={onSubmit} className="bg-bg sticky bottom-0 -mx-4 px-4 pt-2 pb-5">
        <div className="border-accent bg-surface flex items-center gap-2 rounded-2xl border py-1.5 pr-1.5 pl-3.5">
          <label htmlFor="ask" className="sr-only">
            Ask about the menu
          </label>
          <input
            id="ask"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the menu…"
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            className="text-ink h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={busy}
            className="bg-accent text-on-accent flex size-11 flex-none items-center justify-center rounded-xl transition-opacity disabled:opacity-50"
          >
            <ArrowUpIcon size={18} />
          </button>
        </div>
      </form>
    </>
  )
}

function AssistantTurn({
  turn,
  cards,
  freeStarter,
}: {
  turn: Extract<Turn, { role: 'assistant' }>
  cards: Record<string, Card>
  freeStarter: boolean
}) {
  const words = turn.text.split(' ')
  const done = turn.shown >= words.length
  const visible = done ? turn.text : words.slice(0, turn.shown).join(' ')
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-accent-text text-xs font-semibold">Bistro AI</span>
      <p
        className={`bg-surface max-w-[88%] rounded-[4px_18px_18px_18px] border px-3.5 py-3 text-sm leading-normal break-words ${turn.error ? 'border-bad' : 'border-line'}`}
      >
        <RichText text={visible} />
      </p>
      {done && turn.itemIds.length > 0 && (
        <ul className="flex flex-col gap-2">
          {turn.itemIds.map((id) => {
            const card = cards[id]
            if (!card) return null
            const free = freeStarter && card.isStarter
            return (
              <li
                key={id}
                className="border-line flex items-center gap-3 rounded-[14px] border px-3.5 py-3"
              >
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold">{card.name}</span>
                  <span className="text-muted text-xs">{card.subtitle}</span>
                </div>
                {free ? (
                  <span className="bg-accent text-on-accent rounded-full px-2.5 py-1 text-xs font-semibold">
                    FREE
                    <span className="sr-only"> with your welcome code (usually {card.price})</span>
                  </span>
                ) : (
                  <span className="text-sm font-semibold">{card.price}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
