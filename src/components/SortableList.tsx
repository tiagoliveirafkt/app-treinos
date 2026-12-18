import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { dropIndex, moveItem, shiftFor } from '../domain/reorder.ts'

/** Tempo segurando o dedo parado até o item "soltar" da lista e poder ser arrastado. */
const LONG_PRESS_MS = 400
/** Se o dedo andar mais que isso antes do toque longo, é rolagem: cancela. */
const MOVE_TOLERANCE_PX = 8
/** Faixa perto das bordas da área rolável que puxa a rolagem durante o arraste. */
const EDGE_PX = 64
const SCROLL_SPEED_PX = 10

interface Drag {
  key: string
  from: number
  to: number
  startY: number
  clientY: number
  startScroll: number
  dy: number
  size: number
  centers: number[]
}

interface Press {
  x: number
  y: number
  index: number
  pointerId: number
  timer: number
}

/**
 * Lista reordenável com toque longo: segure um item ~0,4 s, ele levanta (vibra) e
 * acompanha o dedo; ao soltar, `onReorder` recebe a chave e a nova posição.
 * Toque rápido continua funcionando normalmente (abre o link do item), e arrastar
 * sem segurar rola a tela.
 */
export function SortableList<T>({
  items,
  getKey,
  onReorder,
  renderItem,
  className = '',
  itemClassName = '',
}: {
  items: T[]
  getKey: (item: T) => string
  onReorder: (key: string, toIndex: number) => unknown
  renderItem: (item: T, state: { dragging: boolean }) => ReactNode
  className?: string
  itemClassName?: string
}) {
  const listRef = useRef<HTMLOListElement>(null)
  const press = useRef<Press | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const scroller = useRef<HTMLElement | null>(null)
  const frame = useRef(0)
  const swallowClick = useRef(false)
  const [drag, setDrag] = useState<Drag | null>(null)
  // Ordem nova mostrada logo ao soltar, até o banco devolver a lista atualizada.
  const [optimistic, setOptimistic] = useState<{ base: T[]; keys: string[] } | null>(null)

  const shown =
    optimistic && optimistic.base === items
      ? optimistic.keys.map((k) => items.find((i) => getKey(i) === k)!).filter(Boolean)
      : items

  // Valores atuais para os ouvintes de ponteiro, que são registrados uma vez só.
  const shownRef = useRef(shown)
  const itemsRef = useRef(items)
  const keyOf = useRef(getKey)
  const onReorderRef = useRef(onReorder)
  const startPress = useRef<(e: ReactPointerEvent) => void>(() => {})
  useEffect(() => {
    shownRef.current = shown
    itemsRef.current = items
    keyOf.current = getKey
    onReorderRef.current = onReorder
  })

  useEffect(() => {
    const update = (clientY: number) => {
      const d = dragRef.current
      if (!d) return
      const scrollDelta = (scroller.current?.scrollTop ?? 0) - d.startScroll
      const dy = clientY - d.startY + scrollDelta
      const next = { ...d, clientY, dy, to: dropIndex(d.centers, d.from, d.centers[d.from] + dy) }
      dragRef.current = next
      setDrag(next)
    }

    const autoScroll = () => {
      const d = dragRef.current
      const el = scroller.current
      if (!d || !el) return
      const rect = el.getBoundingClientRect()
      const delta = d.clientY < rect.top + EDGE_PX ? -SCROLL_SPEED_PX : d.clientY > rect.bottom - EDGE_PX ? SCROLL_SPEED_PX : 0
      if (delta !== 0) {
        const before = el.scrollTop
        el.scrollTop += delta
        if (el.scrollTop !== before) update(d.clientY)
      }
      frame.current = requestAnimationFrame(autoScroll)
    }

    const begin = () => {
      const p = press.current
      const list = listRef.current
      if (!p || !list) return
      const rects = Array.from(list.children).map((c) => c.getBoundingClientRect())
      const r = rects[p.index]
      if (!r) return
      const gap = rects.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 0
      scroller.current = list.closest('main')
      const d: Drag = {
        key: getKeyAt(p.index),
        from: p.index,
        to: p.index,
        startY: p.y,
        clientY: p.y,
        startScroll: scroller.current?.scrollTop ?? 0,
        dy: 0,
        size: r.height + gap,
        centers: rects.map((rc) => rc.top + rc.height / 2),
      }
      dragRef.current = d
      setDrag(d)
      swallowClick.current = true
      navigator.vibrate?.(20)
      frame.current = requestAnimationFrame(autoScroll)
    }

    const getKeyAt = (index: number) => {
      const item = shownRef.current[index]
      return item === undefined ? '' : keyOf.current(item)
    }

    const cancelPress = () => {
      if (press.current) clearTimeout(press.current.timer)
      press.current = null
    }

    const finish = (commit: boolean) => {
      cancelPress()
      cancelAnimationFrame(frame.current)
      const d = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (!d || !commit || d.to === d.from) return
      const keys = moveItem(
        shownRef.current.map((i) => keyOf.current(i)),
        d.from,
        d.to,
      )
      setOptimistic({ base: itemsRef.current, keys })
      void onReorderRef.current(d.key, d.to)
    }

    const onMove = (e: PointerEvent) => {
      const p = press.current
      if (dragRef.current) {
        update(e.clientY)
        return
      }
      if (p && e.pointerId === p.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_TOLERANCE_PX) cancelPress()
    }
    const onUp = () => finish(true)
    const onCancel = () => finish(false)
    // Com o item levantado, o dedo arrasta o item e não a página.
    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current && e.cancelable) e.preventDefault()
    }

    startPress.current = (e) => {
      if (e.button !== 0 || dragRef.current) return
      cancelPress()
      swallowClick.current = false
      const index = Number((e.currentTarget as HTMLElement).dataset.index)
      press.current = { x: e.clientX, y: e.clientY, index, pointerId: e.pointerId, timer: window.setTimeout(begin, LONG_PRESS_MS) }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      cancelPress()
      cancelAnimationFrame(frame.current)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('touchmove', onTouchMove)
    }
  }, [])

  return (
    <ol ref={listRef} className={className}>
      {shown.map((item, index) => {
        const dragging = drag?.from === index
        const offset = drag ? (dragging ? drag.dy : shiftFor(index, drag.from, drag.to, drag.size)) : 0
        const style: CSSProperties = {
          transform: offset || dragging ? `translateY(${offset}px)${dragging ? ' scale(1.02)' : ''}` : undefined,
          transition: dragging || !drag ? undefined : 'transform 150ms ease',
          position: 'relative',
          zIndex: dragging ? 10 : undefined,
          WebkitTouchCallout: 'none',
        }
        return (
          <li
            key={getKey(item)}
            data-index={index}
            style={style}
            className={`select-none ${dragging ? 'shadow-2xl shadow-black/60' : ''} ${itemClassName}`}
            onPointerDown={(e) => startPress.current(e)}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onClickCapture={(e) => {
              if (!swallowClick.current) return
              swallowClick.current = false
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            {renderItem(item, { dragging })}
          </li>
        )
      })}
    </ol>
  )
}
