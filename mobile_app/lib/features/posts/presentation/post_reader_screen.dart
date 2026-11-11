import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_markdown/flutter_markdown.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:share_plus/share_plus.dart';
import 'package:mobile_app/core/constants.dart';
import 'package:mobile_app/core/theme.dart';
import 'package:mobile_app/features/auth/presentation/auth_controller.dart';
import 'package:mobile_app/features/topics/presentation/widgets/topic_badge.dart';
import '../domain/models/post.dart';
import 'post_reader_controller.dart';

class PostReaderScreen extends ConsumerStatefulWidget {
  final String slug;

  const PostReaderScreen({super.key, required this.slug});

  @override
  ConsumerState<PostReaderScreen> createState() => _PostReaderScreenState();
}

class _PostReaderScreenState extends ConsumerState<PostReaderScreen> {
  final TextEditingController _commentController = TextEditingController();
  final FocusNode _commentFocusNode = FocusNode();

  @override
  void dispose() {
    _commentController.dispose();
    _commentFocusNode.dispose();
    super.dispose();
  }

  String _getShareUrl(String slug) {
    final base = AppConstants.apiBaseUrl.replaceFirst('/api/v1', '');
    return '$base/p/$slug';
  }

  void _sharePost(PostDetail post) async {
    final url = _getShareUrl(post.slug);
    await Clipboard.setData(ClipboardData(text: url));
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Link copied to clipboard: $url'),
          action: SnackBarAction(
            label: 'OK',
            onPressed: () {},
          ),
        ),
      );
    }
    Share.share('${post.title} by @${post.author.username} - $url');
  }

  void _handleLikeToggle(PostDetail post) async {
    final authState = ref.read(authStateProvider);
    if (!authState.isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('You must log in to like posts'),
          action: SnackBarAction(
            label: 'Log In',
            onPressed: () => context.push(AppConstants.routeLogin),
          ),
        ),
      );
      return;
    }

    try {
      await ref
          .read(postReaderControllerProvider(widget.slug).notifier)
          .toggleLike(post.id);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'Could not update like: ${e.toString().replaceFirst('Exception: ', '')}',
            ),
          ),
        );
      }
    }
  }

  void _handleCommentSubmit(PostDetail post) async {
    final text = _commentController.text.trim();
    if (text.isEmpty) return;

    final authState = ref.read(authStateProvider);
    if (!authState.isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('You must log in to comment'),
          action: SnackBarAction(
            label: 'Log In',
            onPressed: () => context.push(AppConstants.routeLogin),
          ),
        ),
      );
      return;
    }

    final success = await ref
        .read(postReaderControllerProvider(widget.slug).notifier)
        .submitComment(post.id, text);

    if (mounted && success) {
      _commentController.clear();
      _commentFocusNode.unfocus();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Comment posted!'),
          backgroundColor: AppColors.darkGreen,
        ),
      );
    }
  }

  String _formatCommentDate(DateTime dateTime) {
    final now = DateTime.now();
    final difference = now.difference(dateTime);

    if (difference.inMinutes < 1) {
      return 'just now';
    } else if (difference.inMinutes < 60) {
      return '${difference.inMinutes}m ago';
    } else if (difference.inHours < 24) {
      return '${difference.inHours}h ago';
    } else if (difference.inDays < 7) {
      return '${difference.inDays}d ago';
    } else {
      return DateFormat('MMM d, yyyy').format(dateTime);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final state = ref.watch(postReaderControllerProvider(widget.slug));
    final controller =
        ref.read(postReaderControllerProvider(widget.slug).notifier);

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
        title: const Text('Public Post'),
        actions: [
          state.post.when(
            data: (post) => IconButton(
              icon: const Icon(Icons.share_outlined),
              tooltip: 'Share Link',
              onPressed: () => _sharePost(post),
            ),
            loading: () => const SizedBox.shrink(),
            error: (_, _) => const SizedBox.shrink(),
          ),
        ],
      ),
      body: state.post.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.article_outlined,
                    size: 50, color: theme.colorScheme.error),
                const SizedBox(height: 12),
                Text(
                  'Post not found',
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
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: controller.fetchPost,
                  child: const Text('Try Again'),
                ),
              ],
            ),
          ),
        ),
        data: (post) {
          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 820),
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
                children: [
                  // 1. Topic Badge & Published Date
                  Row(
                    children: [
                      TopicBadge(topic: post.topic),
                      const Spacer(),
                      Icon(
                        Icons.calendar_today_outlined,
                        size: 13,
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
                      ),
                      const SizedBox(width: 4),
                      Text(
                        post.publishedDate,
                        style: TextStyle(
                          fontSize: 12,
                          color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // 2. Post Title
                  Text(
                    post.title,
                    style: theme.textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.6,
                      height: 1.25,
                    ),
                  ),
                  const SizedBox(height: 16),

                  // 3. Author Info Row
                  InkWell(
                    onTap: () => context.push('/u/${post.author.username}'),
                    borderRadius: BorderRadius.circular(6),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 18,
                            backgroundColor: (isDark
                                    ? AppColors.darkGreen
                                    : AppColors.lightGreen)
                                .withValues(alpha: 0.2),
                            backgroundImage: post.author.avatarUrl != null &&
                                    post.author.avatarUrl!.isNotEmpty
                                ? NetworkImage(post.author.avatarUrl!)
                                : null,
                            child: post.author.avatarUrl == null ||
                                    post.author.avatarUrl!.isEmpty
                                ? Text(
                                    post.author.displayName[0].toUpperCase(),
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                      color: isDark
                                          ? AppColors.darkGreenHover
                                          : AppColors.lightGreen,
                                    ),
                                  )
                                : null,
                          ),
                          const SizedBox(width: 10),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                post.author.displayName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14,
                                ),
                              ),
                              Text(
                                '@${post.author.username}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: theme.colorScheme.onSurface
                                      .withValues(alpha: 0.6),
                                ),
                              ),
                            ],
                          ),
                          const Spacer(),
                          Text(
                            'View Profile →',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: isDark
                                  ? AppColors.darkAccent
                                  : AppColors.lightAccent,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 18),
                  const Divider(),
                  const SizedBox(height: 20),

                  // 4. Markdown Body
                  MarkdownBody(
                    data: post.contentMarkdown,
                    selectable: true,
                    styleSheet: MarkdownStyleSheet.fromTheme(theme).copyWith(
                      p: TextStyle(
                        fontSize: 15.5,
                        height: 1.7,
                        color: theme.colorScheme.onSurface,
                      ),
                      h1: TextStyle(
                        fontSize: 26,
                        fontWeight: FontWeight.w800,
                        color: theme.colorScheme.onSurface,
                        letterSpacing: -0.5,
                      ),
                      h2: TextStyle(
                        fontSize: 21,
                        fontWeight: FontWeight.w700,
                        color: theme.colorScheme.onSurface,
                        letterSpacing: -0.3,
                      ),
                      h3: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                        color: theme.colorScheme.onSurface,
                      ),
                      blockquote: TextStyle(
                        fontSize: 15,
                        fontStyle: FontStyle.italic,
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.8),
                      ),
                      blockquoteDecoration: BoxDecoration(
                        border: Border(
                          left: BorderSide(
                            color: isDark
                                ? AppColors.darkAccent
                                : AppColors.lightAccent,
                            width: 3.5,
                          ),
                        ),
                      ),
                      code: TextStyle(
                        backgroundColor: isDark
                            ? AppColors.darkSurfaceSubtle
                            : AppColors.lightSurfaceSubtle,
                        fontFamily: 'monospace',
                        fontSize: 13.5,
                      ),
                      codeblockDecoration: BoxDecoration(
                        color: isDark
                            ? AppColors.darkSurfaceSubtle
                            : AppColors.lightSurfaceSubtle,
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(
                          color: isDark
                              ? AppColors.darkBorder
                              : AppColors.lightBorder,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 32),
                  const Divider(),
                  const SizedBox(height: 16),

                  // 5. Actions Bar: Optimistic Like Button & Share Link Button
                  Row(
                    children: [
                      // Optimistic Like Button
                      InkWell(
                        onTap: () => _handleLikeToggle(post),
                        borderRadius: BorderRadius.circular(20),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 8),
                          decoration: BoxDecoration(
                            color: state.isLiked
                                ? (isDark
                                    ? const Color(0xFFF85149).withValues(alpha: 0.15)
                                    : const Color(0xFFCF222E).withValues(alpha: 0.1))
                                : (isDark
                                    ? AppColors.darkSurfaceSubtle
                                    : AppColors.lightSurfaceSubtle),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: state.isLiked
                                  ? (isDark
                                      ? const Color(0xFFF85149)
                                      : const Color(0xFFCF222E))
                                  : (isDark
                                      ? AppColors.darkBorder
                                      : AppColors.lightBorder),
                              width: 1.2,
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                state.isLiked
                                    ? Icons.favorite_rounded
                                    : Icons.favorite_border_rounded,
                                size: 18,
                                color: state.isLiked
                                    ? (isDark
                                        ? const Color(0xFFF85149)
                                        : const Color(0xFFCF222E))
                                    : (isDark
                                        ? AppColors.darkTextSecondary
                                        : AppColors.lightTextSecondary),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                '${state.likesCount}',
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 13.5,
                                  color: state.isLiked
                                      ? (isDark
                                          ? const Color(0xFFF85149)
                                          : const Color(0xFFCF222E))
                                      : theme.colorScheme.onSurface,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),

                      const SizedBox(width: 12),

                      // Comments Count indicator
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(
                          color: isDark
                              ? AppColors.darkSurfaceSubtle
                              : AppColors.lightSurfaceSubtle,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: isDark
                                ? AppColors.darkBorder
                                : AppColors.lightBorder,
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.chat_bubble_outline_rounded,
                              size: 16,
                              color: isDark
                                  ? AppColors.darkTextSecondary
                                  : AppColors.lightTextSecondary,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '${state.comments.length}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 13.5,
                              ),
                            ),
                          ],
                        ),
                      ),

                      const Spacer(),

                      // Share Link Button
                      OutlinedButton.icon(
                        onPressed: () => _sharePost(post),
                        icon: const Icon(Icons.share_outlined, size: 14),
                        label: const Text('Share Link'),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 8),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(20),
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 32),

                  // 6. Comments Section
                  Text(
                    'Discussion (${state.comments.length})',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.2,
                    ),
                  ),
                  const SizedBox(height: 14),

                  // Comment Input Box
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          TextField(
                            controller: _commentController,
                            focusNode: _commentFocusNode,
                            maxLines: 3,
                            maxLength: 1000,
                            decoration: const InputDecoration(
                              hintText: 'Share your thoughts, ask questions, or contribute...',
                              border: InputBorder.none,
                              enabledBorder: InputBorder.none,
                              focusedBorder: InputBorder.none,
                              contentPadding: EdgeInsets.zero,
                              counterText: '',
                            ),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Markdown supported',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: theme.colorScheme.onSurface
                                      .withValues(alpha: 0.45),
                                ),
                              ),
                              ElevatedButton.icon(
                                onPressed: state.isSubmittingComment
                                    ? null
                                    : () => _handleCommentSubmit(post),
                                icon: state.isSubmittingComment
                                    ? const SizedBox(
                                        width: 12,
                                        height: 12,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2,
                                          color: Colors.white,
                                        ),
                                      )
                                    : const Icon(Icons.send_rounded, size: 13),
                                label: Text(
                                  state.isSubmittingComment
                                      ? 'Posting...'
                                      : 'Comment',
                                ),
                                style: ElevatedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 14, vertical: 6),
                                  textStyle: const TextStyle(fontSize: 12),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),

                  if (state.commentError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      'Failed to post comment: ${state.commentError}',
                      style: TextStyle(
                        color: theme.colorScheme.error,
                        fontSize: 12,
                      ),
                    ),
                  ],

                  const SizedBox(height: 20),

                  // Comments List
                  if (state.isLoadingComments)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Center(child: CircularProgressIndicator()),
                    )
                  else if (state.comments.isEmpty)
                    Center(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 32),
                        child: Text(
                          'No comments yet. Be the first to share your thoughts!',
                          style: TextStyle(
                            color: theme.colorScheme.onSurface
                                .withValues(alpha: 0.5),
                            fontStyle: FontStyle.italic,
                            fontSize: 13,
                          ),
                        ),
                      ),
                    )
                  else ...[
                    ...state.comments.map((comment) => _buildCommentTile(context, comment)),
                    if (state.commentsHasMore) ...[
                      const SizedBox(height: 12),
                      Center(
                        child: TextButton.icon(
                          onPressed: state.isLoadingMoreComments
                              ? null
                              : () => controller.loadMoreComments(post.id),
                          icon: state.isLoadingMoreComments
                              ? const SizedBox(
                                  width: 12,
                                  height: 12,
                                  child: CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.expand_more_rounded, size: 14),
                          label: Text(
                            state.isLoadingMoreComments
                                ? 'Loading...'
                                : 'Load more comments',
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                      ),
                    ],
                  ],

                  const SizedBox(height: 40),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildCommentTile(BuildContext context, PostCommentItem comment) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isDark ? AppColors.darkSurface : AppColors.lightSurface,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: isDark ? AppColors.darkBorder : AppColors.lightBorder,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 12,
                backgroundColor: (isDark
                        ? AppColors.darkGreen
                        : AppColors.lightGreen)
                    .withValues(alpha: 0.2),
                backgroundImage: comment.author.avatarUrl != null &&
                        comment.author.avatarUrl!.isNotEmpty
                    ? NetworkImage(comment.author.avatarUrl!)
                    : null,
                child: comment.author.avatarUrl == null ||
                        comment.author.avatarUrl!.isEmpty
                    ? Text(
                        comment.author.displayName[0].toUpperCase(),
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: isDark
                              ? AppColors.darkGreenHover
                              : AppColors.lightGreen,
                        ),
                      )
                    : null,
              ),
              const SizedBox(width: 8),
              InkWell(
                onTap: () => context.push('/u/${comment.author.username}'),
                child: Text(
                  comment.author.displayName,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 13,
                  ),
                ),
              ),
              const SizedBox(width: 4),
              Text(
                '@${comment.author.username}',
                style: TextStyle(
                  fontSize: 11.5,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
                ),
              ),
              const Spacer(),
              Text(
                _formatCommentDate(comment.createdAt),
                style: TextStyle(
                  fontSize: 11,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          MarkdownBody(
            data: comment.body,
            selectable: true,
            styleSheet: MarkdownStyleSheet.fromTheme(theme).copyWith(
              p: TextStyle(
                fontSize: 13.5,
                height: 1.45,
                color: theme.colorScheme.onSurface.withValues(alpha: 0.9),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
