import { Fragment, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, MapPin, Sparkles } from 'lucide-react'
import { feedReason, formatEventDate, formatPrice } from '../format-event'
import type { FeedCard, RecommendNavigationState } from '../types/recommendation'
import styles from './RecommendationHero.module.css'

interface RecommendationHeroProps {
  cards: FeedCard[]
  loading: boolean
}

const SLIDE_LIMIT = 5
/** Kéo quá 18% bề ngang thẻ thì chuyển sang gợi ý bên cạnh */
const SWIPE_THRESHOLD = 0.18
/** Di chuyển ít hơn thế này (px) vẫn tính là bấm, không phải kéo */
const CLICK_TOLERANCE = 8

/** Ở thẻ đầu / cuối, kéo ra ngoài chỉ nhích nhẹ rồi bật lại vì không còn thẻ nào nữa */
const EDGE_RESISTANCE = 0.2

/**
 * Banner đầu trang chủ: các gợi ý đầu tiên xếp thành dải thẻ 3D. Kéo / vuốt, bấm thẻ bên cạnh,
 * bấm mũi tên hoặc phím trái phải để các thẻ trượt qua lại. Cứ 2 giây tự chuyển 1 lần.
 * Giữ đúng thứ tự AI trả về: gợi ý 1 hiện trước, bên phải là gợi ý 2, 3... Hết thì về gợi ý 1.
 */
export function RecommendationHero({ cards, loading }: RecommendationHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [dragging, setDragging] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef({ pointerId: -1, startX: 0, width: 1, progress: 0 })
  const moved = useRef(false)

  const slides = cards.slice(0, SLIDE_LIMIT)
  const count = slides.length
  // Danh sách có thể ngắn lại khi đăng nhập / đăng xuất
  const active = activeIndex < count ? activeIndex : 0

  if (count === 0) {
    if (!loading) return null
    return (
      <section className={styles.hero} aria-busy="true" aria-label="Đang tải gợi ý">
        <div className={styles.stage}>
          <div className={styles.skeleton} />
        </div>
      </section>
    )
  }

  const isFirst = active === 0
  const isLast = active === count - 1

  function go(step: number) {
    setActiveIndex(Math.max(0, Math.min(count - 1, active + step)))
  }

  // Trong lúc kéo chỉ đổi biến CSS --drag, không render lại nên thẻ bám sát tay
  function setDragProgress(progress: number) {
    drag.current.progress = progress
    stage.current?.style.setProperty('--drag', String(progress))
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    moved.current = false
    if (count < 2 || event.button !== 0) return
    const card = stage.current?.querySelector<HTMLElement>('[data-slide]')
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      width: card?.offsetWidth || 1,
      progress: 0,
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (drag.current.pointerId !== event.pointerId) return
    const distance = event.clientX - drag.current.startX
    if (!moved.current) {
      if (Math.abs(distance) < CLICK_TOLERANCE) return
      moved.current = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const progress = Math.max(-1, Math.min(1, distance / drag.current.width))
    const atEdge = (isFirst && progress > 0) || (isLast && progress < 0)
    setDragProgress(atEdge ? progress * EDGE_RESISTANCE : progress)
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (drag.current.pointerId !== event.pointerId) return
    const { progress } = drag.current
    drag.current.pointerId = -1
    if (!moved.current) return
    setDragging(false)
    setDragProgress(0)
    if (event.type === 'pointercancel') return
    if (progress <= -SWIPE_THRESHOLD) go(1)
    else if (progress >= SWIPE_THRESHOLD) go(-1)
  }

  // Vừa kéo xong thì trình duyệt vẫn bắn click: bỏ đi để không mở nhầm sự kiện
  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!moved.current) return
    moved.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (count < 2) return
    if (event.key === 'ArrowLeft') go(-1)
    else if (event.key === 'ArrowRight') go(1)
  }

  return (
    <section
      className={styles.hero}
      aria-roledescription="carousel"
      aria-label="Gợi ý nổi bật"
      onKeyDown={handleKeyDown}
    >
      {/* Nền: ảnh của thẻ đang xem, làm mờ, chuyển màu êm theo từng gợi ý */}
      <div className={styles.backdrop} aria-hidden="true">
        {slides.map(({ event }, index) => {
          const image = event.bannerImageUrl || event.thumbnailImageUrl
          return image ? (
            <img
              key={event.id}
              src={image}
              alt=""
              className={index === active ? styles.backdropActive : undefined}
            />
          ) : null
        })}
      </div>

      <div
        ref={stage}
        className={dragging ? `${styles.stage} ${styles.dragging}` : styles.stage}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={handleClickCapture}
      >
        {slides.map(({ event, sessionId }, index) => {
          const offset = index - active
          const isActive = offset === 0
          const image = event.bannerImageUrl || event.thumbnailImageUrl
          // Trang chi tiết đọc lại mã phiên để gửi log VIEW (giống card gợi ý bên dưới)
          const navigationState: RecommendNavigationState = { recSessionId: sessionId }
          return (
            <article
              key={event.id}
              data-slide
              className={isActive ? `${styles.slide} ${styles.slideActive}` : styles.slide}
              style={{ '--offset': offset, zIndex: 10 - Math.abs(offset) } as CSSProperties}
              aria-hidden={!isActive}
            >
              {image && (
                <img
                  src={image}
                  alt=""
                  className={styles.image}
                  draggable={false}
                  onError={(error) => { error.currentTarget.hidden = true }}
                />
              )}
              <div className={styles.shade} />

              <div className={styles.content}>
                <span className={styles.reason}>
                  <Sparkles size={13} />
                  {feedReason(event)}
                </span>
                <h2 className={styles.title}>
                  {/* Tách từng chữ để tên sự kiện hiện dần từ trái sang phải */}
                  {event.name.split(' ').map((word, wordIndex) => (
                    <Fragment key={wordIndex}>
                      <span style={{ '--word': wordIndex } as CSSProperties}>{word}</span>{' '}
                    </Fragment>
                  ))}
                </h2>
                <p className={styles.meta}>
                  <span><CalendarDays size={16} />{formatEventDate(event.startTime).full}</span>
                  {event.city && <span><MapPin size={16} />{event.city}</span>}
                </p>
                <div className={styles.action}>
                  <Link
                    to={`/customer/events/${event.id}`}
                    state={navigationState}
                    className={styles.button}
                    tabIndex={isActive ? undefined : -1}
                    draggable={false}
                  >
                    Xem sự kiện
                    <ArrowRight size={17} />
                  </Link>
                  <span className={styles.price}>
                    {event.startingPrice > 0 && <small>Từ</small>}
                    {formatPrice(event.startingPrice)}
                  </span>
                </div>
              </div>

              {!isActive && (
                <button
                  type="button"
                  className={styles.pick}
                  tabIndex={-1}
                  aria-label={`Xem ${event.name}`}
                  onClick={() => setActiveIndex(index)}
                />
              )}
            </article>
          )
        })}
      </div>

      {count > 1 && (
        <div className={styles.controls}>
          <button type="button" className={styles.arrow} aria-label="Gợi ý trước" disabled={isFirst} onClick={() => go(-1)}>
            <ChevronLeft size={20} />
          </button>
          <div className={styles.dots}>
            {slides.map(({ event }, index) => (
              <button
                key={event.id}
                type="button"
                className={index === active ? `${styles.dot} ${styles.dotActive}` : styles.dot}
                aria-label={`Gợi ý ${index + 1}: ${event.name}`}
                aria-current={index === active}
                onClick={() => setActiveIndex(index)}
              >
                {/* Thanh chạy hết thì sang gợi ý kế tiếp, hết danh sách thì về đầu. Đang kéo hoặc trỏ vào nút xem thì CSS tạm dừng */}
                {index === active && <i onAnimationEnd={() => setActiveIndex(isLast ? 0 : active + 1)} />}
              </button>
            ))}
          </div>
          <button type="button" className={styles.arrow} aria-label="Gợi ý tiếp theo" disabled={isLast} onClick={() => go(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </section>
  )
}
