# Project Specification: LearnLog (Daily Learning Tracker & Public Knowledge Graph)

## 1. Overview
A cross-platform Flutter application (iOS, Android, Web) where users manually track daily learning sessions by topic, view a private learning dashboard, and publish Markdown-formatted learning posts to a public profile featuring a GitHub-style consistency heatmap.

## 2. Target Scale & Non-Functional Requirements
- **Scale:** 100 concurrent users, 1,000 DAU, 10,000 MAU.
- **Latency:** Dashboard and public profile load < 300ms.
- **No 3rd-Party Sync:** All learning logs are 100% manually entered by the user.
- **Deep Linking:** Public profiles (`/u/:username`) and public posts (`/p/:postId`) must be accessible via shareable web URLs without requiring authentication to read.

## 3. Core User Flows
1. **Private Daily Logging:**
   - User creates/selects a `Topic` (e.g., "Distributed Systems", "Rust", "Calculus") with a color tag.
   - User logs a learning entry: Topic, Title, Private Notes, Duration (minutes), and Date (defaults to today, allows yesterday).
   - User views their Private Dashboard: Today's logs, topic breakdown, current streak, and private heatmap.
2. **Public Writing & Publishing:**
   - User writes a public post (standalone or promoted from a private daily log) attached to a Topic.
   - Post supports Markdown formatting, title, tags, and public visibility toggle.
3. **Public Profile & GitHub-Style Heatmap:**
   - Public profile displays user bio, current streak, total public posts, and a 365-day GitHub-style contribution heatmap.
   - Heatmap intensity reflects the number of published posts (or logged activities if user opts in) per day.
   - Clicking a square on the heatmap filters the post list below to that specific date.
   - Filtering by Topic updates the heatmap and post feed dynamically.
4. **Social & Engagement:**
   - Authenticated users can Like and Comment on public posts.
   - Anyone can generate and copy a shareable deep link to a post or profile.
   - Basic UGC safety: Users can report a post/comment or block a user.