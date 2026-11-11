import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import 'package:mobile_app/core/constants.dart';
import 'package:mobile_app/core/theme.dart';
import 'package:mobile_app/features/profile_heatmap/presentation/widgets/github_heatmap_grid.dart';
import 'package:mobile_app/features/topics/presentation/widgets/topic_badge.dart';
import 'profile_controller.dart';
import '../../posts/domain/models/post.dart';

class ProfileScreen extends ConsumerWidget {
  final String username;

  const ProfileScreen({super.key, required this.username});

  void _shareProfile(BuildContext context) {
    final profileUrl = '${AppConstants.apiBaseUrl.replaceFirst('/api/v1', '')}/u/$username';
    Share.share('Check out @$username\'s learning profile and contribution heatmap on LearnLog: $profileUrl');
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final state = ref.watch(profileControllerProvider(username));
    final controller = ref.read(profileControllerProvider(username).notifier);

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go(AppConstants.routeDashboard);
            }
          },
        ),
        title: Text('@$username'),
        actions: [
          IconButton(
            tooltip: 'Share Profile',
            icon: const Icon(Icons.share_outlined),
            onPressed: () => _shareProfile(context),
          ),
          IconButton(
            tooltip: 'Refresh',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: controller.refresh,
          ),
        ],
      ),
      body: state.profile.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.person_off_outlined,
                    size: 54, color: theme.colorScheme.error),
                const SizedBox(height: 12),
                Text(
                  'User not found',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  error.toString().replaceFirst('Exception: ', ''),
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
                const SizedBox(height: 18),
                ElevatedButton(
                  onPressed: controller.refresh,
                  child: const Text('Try Again'),
                ),
              ],
            ),
          ),
        ),
        data: (profile) {
          final user = profile.user;

          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 840),
              child: RefreshIndicator(
                onRefresh: controller.refresh,
                child: ListView(
                  padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 20),
                  children: [
                    // 1. User Header: Avatar, Display Name, Username & Bio
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        CircleAvatar(
                          radius: 36,
                          backgroundColor: (isDark
                                  ? AppColors.darkGreen
                                  : AppColors.lightGreen)
                              .withValues(alpha: 0.2),
                          backgroundImage: user.avatarUrl != null &&
                                  user.avatarUrl!.isNotEmpty
                              ? NetworkImage(user.avatarUrl!)
                              : null,
                          child: user.avatarUrl == null || user.avatarUrl!.isEmpty
                              ? Text(
                                  (user.displayName.isNotEmpty
                                          ? user.displayName
                                          : user.username)[0]
                                      .toUpperCase(),
                                  style: TextStyle(
                                    fontSize: 26,
                                    fontWeight: FontWeight.w800,
                                    color: isDark
                                        ? AppColors.darkGreenHover
                                        : AppColors.lightGreen,
                                  ),
                                )
                              : null,
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                user.displayName.isNotEmpty
                                    ? user.displayName
                                    : user.username,
                                style: theme.textTheme.headlineSmall?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.3,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '@${user.username}',
                                style: TextStyle(
                                  fontSize: 14,
                                  color: theme.colorScheme.onSurface
                                      .withValues(alpha: 0.6),
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                              if (user.bio.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                Text(
                                  user.bio,
                                  style: theme.textTheme.bodyMedium?.copyWith(
                                    height: 1.4,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),

                    // 2. Streak Stats Card
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 20, vertical: 16),
                        child: Row(
                          children: [
                            Expanded(
                              child: _buildStreakMetric(
                                context: context,
                                icon: Icons.local_fire_department_rounded,
                                iconColor: const Color(0xFFF0883E),
                                value: '${user.currentStreak} days',
                                label: 'Current Streak',
                              ),
                            ),
                            Container(
                              height: 36,
                              width: 1,
                              color: isDark
                                  ? AppColors.darkBorder
                                  : AppColors.lightBorder,
                            ),
                            Expanded(
                              child: _buildStreakMetric(
                                context: context,
                                icon: Icons.emoji_events_outlined,
                                iconColor: const Color(0xFFE3B341),
                                value: '${user.longestStreak} days',
                                label: 'Longest Streak',
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),

                    // 3. Topic Filter Chips
                    if (profile.topics.isNotEmpty) ...[
                      Row(
                        children: [
                          Text(
                            'Topics',
                            style: theme.textTheme.titleSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const Spacer(),
                          if (state.selectedTopicSlug != null)
                            TextButton(
                              style: TextButton.styleFrom(
                                visualDensity: VisualDensity.compact,
                                padding: EdgeInsets.zero,
                              ),
                              onPressed: () => controller.selectTopic(null),
                              child: const Text('Show All Topics',
                                  style: TextStyle(fontSize: 12)),
                            ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          ChoiceChip(
                            label: const Text('All Topics'),
                            selected: state.selectedTopicSlug == null,
                            onSelected: (_) => controller.selectTopic(null),
                            visualDensity: VisualDensity.compact,
                          ),
                          ...profile.topics.map((t) {
                            final isSelected = state.selectedTopicSlug == t.slug;
                            return TopicBadge(
                              topic: t,
                              isSelected: isSelected,
                              showCount: true,
                              onTap: () => controller.selectTopic(t.slug),
                            );
                          }),
                        ],
                      ),
                      const SizedBox(height: 20),
                    ],

                    // 4. GithubHeatmapGrid
                    GithubHeatmapGrid(
                      heatmap: profile.heatmap,
                      selectedDate: state.selectedDate,
                      onDateSelected: (date) => controller.selectDate(date),
                    ),
                    const SizedBox(height: 24),

                    // 5. Filtered List of Public Posts
                    Row(
                      children: [
                        Text(
                          'Public Posts',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.2,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 7, vertical: 2),
                          decoration: BoxDecoration(
                            color: isDark
                                ? AppColors.darkSurfaceSubtle
                                : AppColors.lightSurfaceSubtle,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: isDark
                                  ? AppColors.darkBorder
                                  : AppColors.lightBorder,
                            ),
                          ),
                          child: Text(
                            '${state.posts.length}${state.postsHasMore ? '+' : ''}',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: theme.colorScheme.onSurface
                                  .withValues(alpha: 0.7),
                            ),
                          ),
                        ),
                        const Spacer(),
                        if (state.selectedDate != null ||
                            state.selectedTopicSlug != null)
                          TextButton.icon(
                            style: TextButton.styleFrom(
                              visualDensity: VisualDensity.compact,
                              padding: const EdgeInsets.symmetric(horizontal: 8),
                            ),
                            icon: const Icon(Icons.filter_alt_off_rounded,
                                size: 14),
                            label: const Text('Reset Filters',
                                style: TextStyle(fontSize: 12)),
                            onPressed: () {
                              controller.selectDate(null);
                              controller.selectTopic(null);
                            },
                          ),
                      ],
                    ),

                    if (state.selectedTopicSlug != null ||
                        state.selectedDate != null) ...[
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        children: [
                          if (state.selectedTopicSlug != null)
                            Chip(
                              visualDensity: VisualDensity.compact,
                              label: Text('Topic: ${state.selectedTopicSlug}',
                                  style: const TextStyle(fontSize: 12)),
                              deleteIcon: const Icon(Icons.close, size: 14),
                              onDeleted: () => controller.selectTopic(null),
                            ),
                          if (state.selectedDate != null)
                            Chip(
                              visualDensity: VisualDensity.compact,
                              label: Text('Date: ${state.selectedDate}',
                                  style: const TextStyle(fontSize: 12)),
                              deleteIcon: const Icon(Icons.close, size: 14),
                              onDeleted: () => controller.selectDate(null),
                            ),
                        ],
                      ),
                    ],

                    const SizedBox(height: 12),

                    // Posts list content
                    if (state.isLoadingPosts)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 40),
                        child: Center(child: CircularProgressIndicator()),
                      )
                    else if (state.postsError != null)
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: theme.colorScheme.error.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: theme.colorScheme.error.withValues(alpha: 0.3),
                          ),
                        ),
                        child: Text(
                          'Error loading posts: ${state.postsError}',
                          style: TextStyle(color: theme.colorScheme.error),
                        ),
                      )
                    else if (state.posts.isEmpty)
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                              vertical: 36, horizontal: 20),
                          child: Column(
                            children: [
                              Icon(
                                Icons.article_outlined,
                                size: 44,
                                color: theme.colorScheme.onSurface
                                    .withValues(alpha: 0.3),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                'No public posts found',
                                style: theme.textTheme.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                state.selectedDate != null
                                    ? 'No posts published on ${state.selectedDate}.'
                                    : 'This user hasn\'t published any posts under the selected filter.',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: theme.colorScheme.onSurface
                                      .withValues(alpha: 0.6),
                                ),
                              ),
                            ],
                          ),
                        ),
                      )
                    else ...[
                      ...state.posts.map((post) => _buildPostCard(context, post)),
                      if (state.postsHasMore) ...[
                        const SizedBox(height: 14),
                        Center(
                          child: OutlinedButton.icon(
                            onPressed: state.isLoadingMorePosts
                                ? null
                                : controller.loadMorePosts,
                            icon: state.isLoadingMorePosts
                                ? const SizedBox(
                                    width: 14,
                                    height: 14,
                                    child: CircularProgressIndicator(strokeWidth: 2),
                                  )
                                : const Icon(Icons.expand_more_rounded, size: 16),
                            label: Text(
                              state.isLoadingMorePosts
                                  ? 'Loading...'
                                  : 'Load More Posts',
                            ),
                          ),
                        ),
                      ],
                    ],

                    const SizedBox(height: 32),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildStreakMetric({
    required BuildContext context,
    required IconData icon,
    required Color iconColor,
    required String value,
    required String label,
  }) {
    final theme = Theme.of(context);
    return Column(
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: iconColor, size: 20),
            const SizedBox(width: 6),
            Text(
              value,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 12,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  Widget _buildPostCard(BuildContext context, PostListItem post) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: () => context.push('/p/${post.slug}'),
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Topic badge & published date
              Row(
                children: [
                  TopicBadge(topic: post.topic),
                  const Spacer(),
                  Text(
                    post.publishedDate,
                    style: TextStyle(
                      fontSize: 12,
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),

              // Title
              Text(
                post.title,
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                  letterSpacing: -0.2,
                ),
              ),

              // Content snippet
              if (post.contentSnippet.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(
                  post.contentSnippet,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.75),
                    height: 1.4,
                  ),
                ),
              ],

              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 8),

              // Bottom row: Likes and comments counts
              Row(
                children: [
                  Icon(
                    Icons.favorite_rounded,
                    size: 14,
                    color: post.likesCount > 0
                        ? const Color(0xFFF85149)
                        : (isDark ? AppColors.darkTextMuted : AppColors.lightTextMuted),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    '${post.likesCount}',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Icon(
                    Icons.chat_bubble_outline_rounded,
                    size: 14,
                    color: isDark ? AppColors.darkTextMuted : AppColors.lightTextMuted,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    '${post.commentsCount}',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
                    ),
                  ),
                  const Spacer(),
                  Text(
                    'Read post →',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: isDark ? AppColors.darkAccent : AppColors.lightAccent,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
