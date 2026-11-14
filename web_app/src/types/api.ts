/**
 * TypeScript API contracts matching FastAPI Pydantic schemas
 * Reference: .context/api_contract.md and backend/app/schemas/
 */

// Common & Generic Envelopes
export interface HeatmapDayItem {
  date: string; // ISO 8601 date string YYYY-MM-DD
  count: number;
  level: number; // 0 (none) to 4 (6+ actions)
}
export type HeatmapDay = HeatmapDayItem;

export interface PaginatedResponse<T> {
  items: T[];
  next_cursor: string | null;
  has_more: boolean;
  total?: number | null;
}

// 1. Auth Schemas
export interface RegisterInitRequest {
  email: string;
  username: string;
  password: string;
}

export interface RegisterVerifyRequest {
  email: string;
  code: string;
}

export interface LoginInitRequest {
  identifier: string;
  password: string;
}

export interface LoginInitResponse {
  otp_required: boolean;
  email: string;
  message: string;
}

export interface LoginVerifyRequest {
  email: string;
  code: string;
}

export interface TokenRefreshRequest {
  refresh_token: string;
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  is_email_verified?: boolean;
  created_at: string;
}
export type User = UserResponse;

export interface TokenResponse {
  access_token: string;
  refresh_token?: string | null;
  token_type: string;
  user?: UserResponse | null;
  is_new_user?: boolean;
}

export interface GoogleAuthRequest {
  id_token: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  new_password: string;
}

export interface MessageResponse {
  message: string;
  expires_in?: number;
}

// 2. Topics Schemas
export interface TopicCreateRequest {
  name: string;
  color_hex?: string;
}

export interface TopicResponse {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  color_hex: string;
  total_logs_count: number;
  total_posts_count: number;
  created_at: string;
}
export type Topic = TopicResponse;

// 3. Learning Logs Schemas
export interface LearningLogCreateRequest {
  topic_id: string;
  title: string;
  notes?: string;
  duration_minutes?: number;
  learned_date: string; // YYYY-MM-DD
}

export interface LearningLogResponse {
  id: string;
  user_id: string;
  topic_id: string;
  title: string;
  notes: string;
  duration_minutes: number;
  learned_date: string;
  created_at: string;
  topic?: TopicResponse | null;
}
export type LearningLog = LearningLogResponse;

export interface LogsByTopic {
  topic: TopicResponse;
  logs: LearningLogResponse[];
  total_duration_minutes: number;
}

export interface DashboardResponse {
  current_streak: number;
  longest_streak: number;
  today_minutes: number;
  today_logs_count: number;
  logs_by_topic: LogsByTopic[];
  private_heatmap_365: HeatmapDayItem[];
}

// 4. Posts & Writing Schemas
export type ModerationStatus = "UNDER_REVIEW" | "PUBLISHED" | "NEEDS_REVISION";

export interface ReviewFeedback {
  violated_criteria: string[];
  summary: string;
  actionable_fixes: string[];
  reviewed_at: string;
}

export interface PostAuthorResponse {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}
export type PostAuthor = PostAuthorResponse;

export interface PostCreateRequest {
  topic_id: string;
  source_log_id?: string | null;
  title: string;
  content_markdown: string;
  is_published?: boolean;
}

export interface PostUpdateRequest {
  topic_id: string;
  title: string;
  content_markdown: string;
}

export interface PostDetailResponse {
  id: string;
  user_id: string;
  author_username?: string;
  topic_id: string;
  source_log_id: string | null;
  slug: string;
  title: string;
  content_markdown: string;
  is_published?: boolean;
  moderation_status: ModerationStatus;
  review_feedback: ReviewFeedback | null;
  likes_count: number;
  comments_count: number;
  published_date: string;
  created_at: string;
  updated_at?: string;
  author: PostAuthorResponse;
  topic: TopicResponse;
  is_liked_by_me?: boolean;
}
export type Post = PostDetailResponse;

export interface PostListItemResponse {
  id: string;
  slug: string;
  title: string;
  content_snippet: string;
  published_date: string;
  moderation_status: ModerationStatus;
  review_feedback: ReviewFeedback | null;
  likes_count: number;
  comments_count: number;
  topic: TopicResponse;
  author: PostAuthorResponse;
}

export interface LikeToggleResponse {
  liked: boolean;
  likes_count: number;
}

// 5. Comments Schemas
export interface CommentCreateRequest {
  body: string;
}

export interface CommentResponse {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author: PostAuthorResponse;
}
export type Comment = CommentResponse;

export type PaginatedCommentsResponse = PaginatedResponse<CommentResponse>;

// 6. Profile Schemas
export interface UserProfileResponse {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  current_streak: number;
  longest_streak: number;
}

export interface PublicProfileResponse {
  user: UserProfileResponse;
  topics: TopicResponse[];
  heatmap: HeatmapDayItem[];
}

export type PaginatedPostsResponse = PaginatedResponse<PostListItemResponse>;

