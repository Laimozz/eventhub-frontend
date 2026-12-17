// Phần công khai của feature gợi ý sự kiện (AI service). Feature khác chỉ import từ file này.
export { SimilarEventsSection } from './components/SimilarEventsSection'
export { RecommendationFeed } from './components/RecommendationFeed'
export { RecommendationHero } from './components/RecommendationHero'
export { useRecommendationFeed } from './hooks/useRecommendationFeed'
export { useViewTracking } from './hooks/useViewTracking'
export type { FeedCard, RecommendNavigationState } from './types/recommendation'
