import { Coins, MessageSquare, Plus } from 'lucide-react'
import type { AssistantConversation } from '../types/ai-assistant'
import styles from './ConversationSidebar.module.css'

/** Chỉ nhắc hạn mức khi sắp hết */
const LOW_TOKENS = 20_000

interface ConversationSidebarProps {
  conversations: AssistantConversation[]
  activeId: number
  remainingTokens: number | null
  onSelect: (conversationId: number) => void
  onNew: () => void
}

function formatUpdatedAt(value: string) {
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ConversationSidebar({
  conversations,
  activeId,
  remainingTokens,
  onSelect,
  onNew,
}: ConversationSidebarProps) {
  return (
    <aside className={styles.sidebar} aria-label="Lịch sử trò chuyện">
      <button type="button" className={styles.newButton} onClick={onNew}>
        <Plus size={18} />
        <span>Cuộc trò chuyện mới</span>
      </button>

      {remainingTokens !== null && remainingTokens < LOW_TOKENS && (
        <p className={remainingTokens > 0 ? styles.quota : `${styles.quota} ${styles.quotaEmpty}`}>
          <Coins size={15} />
          {remainingTokens > 0
            ? `Còn ${new Intl.NumberFormat('vi-VN').format(remainingTokens)} token tháng này`
            : 'Đã hết token tháng này'}
        </p>
      )}

      <nav className={styles.list}>
        {conversations.length === 0 && <p className={styles.empty}>Chưa có cuộc trò chuyện nào</p>}
        {conversations.map((conversation) => (
          <button
            type="button"
            key={conversation.id}
            className={conversation.id === activeId ? `${styles.item} ${styles.active}` : styles.item}
            aria-current={conversation.id === activeId ? 'true' : undefined}
            onClick={() => onSelect(conversation.id)}
          >
            <MessageSquare size={16} className={styles.itemIcon} />
            <span className={styles.itemText}>
              <span className={styles.itemTitle}>{conversation.title || 'Cuộc trò chuyện'}</span>
              <span className={styles.itemTime}>{formatUpdatedAt(conversation.updated_at)}</span>
            </span>
          </button>
        ))}
      </nav>
    </aside>
  )
}
