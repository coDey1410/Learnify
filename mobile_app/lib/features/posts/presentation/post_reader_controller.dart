import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/posts_repository.dart';
import '../domain/models/post.dart';

class PostReaderState {
  final AsyncValue<PostDetail> post;
  final bool isLiked;
  final int likesCount;
  final bool isTogglingLike;
  final List<PostCommentItem> comments;
  final bool isLoadingComments;
  final bool isLoadingMoreComments;
  final String? commentsNextCursor;
  final bool commentsHasMore;
  final bool isSubmittingComment;
  final String? commentError;

  const PostReaderState({
    required this.post,
    this.isLiked = false,
    this.likesCount = 0,
    this.isTogglingLike = false,
    this.comments = const [],
    this.isLoadingComments = false,
    this.isLoadingMoreComments = false,
    this.commentsNextCursor,
    this.commentsHasMore = false,
    this.isSubmittingComment = false,
    this.commentError,
  });

  PostReaderState copyWith({
    AsyncValue<PostDetail>? post,
    bool? isLiked,
    int? likesCount,
    bool? isTogglingLike,
    List<PostCommentItem>? comments,
    bool? isLoadingComments,
    bool? isLoadingMoreComments,
    String? Function()? commentsNextCursor,
    bool? commentsHasMore,
    bool? isSubmittingComment,
    String? Function()? commentError,
  }) {
    return PostReaderState(
      post: post ?? this.post,
      isLiked: isLiked ?? this.isLiked,
      likesCount: likesCount ?? this.likesCount,
      isTogglingLike: isTogglingLike ?? this.isTogglingLike,
      comments: comments ?? this.comments,
      isLoadingComments: isLoadingComments ?? this.isLoadingComments,
      isLoadingMoreComments:
          isLoadingMoreComments ?? this.isLoadingMoreComments,
      commentsNextCursor: commentsNextCursor != null
          ? commentsNextCursor()
          : this.commentsNextCursor,
      commentsHasMore: commentsHasMore ?? this.commentsHasMore,
      isSubmittingComment: isSubmittingComment ?? this.isSubmittingComment,
      commentError: commentError != null ? commentError() : this.commentError,
    );
  }
}

final postReaderControllerProvider = StateNotifierProvider.autoDispose
    .family<PostReaderController, PostReaderState, String>((ref, slug) {
  final repo = ref.watch(postsRepositoryProvider);
  return PostReaderController(repo, slug)..fetchPost();
});

class PostReaderController extends StateNotifier<PostReaderState> {
  final PostsRepository _repo;
  final String _slug;

  PostReaderController(this._repo, this._slug)
      : super(const PostReaderState(post: AsyncValue.loading()));

  Future<void> fetchPost() async {
    try {
      state = state.copyWith(post: const AsyncValue.loading());
      final postDetail = await _repo.getPostBySlug(_slug);

      state = state.copyWith(
        post: AsyncValue.data(postDetail),
        isLiked: postDetail.isLikedByMe,
        likesCount: postDetail.likesCount,
      );

      // Once post is loaded, fetch comments
      await fetchComments(postDetail.id);
    } catch (e, st) {
      state = state.copyWith(post: AsyncValue.error(e, st));
    }
  }

  Future<void> fetchComments(String postId) async {
    try {
      state = state.copyWith(isLoadingComments: true);
      final paginated = await _repo.getComments(postId, limit: 20);
      state = state.copyWith(
        comments: paginated.items,
        commentsNextCursor: () => paginated.nextCursor,
        commentsHasMore: paginated.hasMore,
        isLoadingComments: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoadingComments: false,
        commentError: () => e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  Future<void> loadMoreComments(String postId) async {
    if (state.isLoadingMoreComments ||
        !state.commentsHasMore ||
        state.commentsNextCursor == null) {
      return;
    }

    try {
      state = state.copyWith(isLoadingMoreComments: true);
      final paginated = await _repo.getComments(
        postId,
        cursor: state.commentsNextCursor,
        limit: 20,
      );
      state = state.copyWith(
        comments: [...state.comments, ...paginated.items],
        commentsNextCursor: () => paginated.nextCursor,
        commentsHasMore: paginated.hasMore,
        isLoadingMoreComments: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoadingMoreComments: false,
        commentError: () => e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  /// Optimistically toggles like and updates count. Rolls back if API fails.
  Future<bool> toggleLike(String postId) async {
    final previousLiked = state.isLiked;
    final previousCount = state.likesCount;

    final optimisticLiked = !previousLiked;
    final optimisticCount =
        optimisticLiked ? previousCount + 1 : (previousCount > 0 ? previousCount - 1 : 0);

    // Apply optimistic update immediately
    state = state.copyWith(
      isLiked: optimisticLiked,
      likesCount: optimisticCount,
      isTogglingLike: true,
    );

    try {
      final result = await _repo.toggleLike(postId);
      // Sync with server response
      state = state.copyWith(
        isLiked: result.liked,
        likesCount: result.likesCount,
        isTogglingLike: false,
      );
      return true;
    } catch (e) {
      // Rollback optimistic update
      state = state.copyWith(
        isLiked: previousLiked,
        likesCount: previousCount,
        isTogglingLike: false,
      );
      rethrow;
    }
  }

  Future<bool> submitComment(String postId, String body) async {
    if (body.trim().isEmpty) return false;

    state = state.copyWith(
      isSubmittingComment: true,
      commentError: () => null,
    );

    try {
      final newComment = await _repo.addComment(postId, body.trim());
      // Append comment to list and increment count
      final updatedComments = [...state.comments, newComment];
      state = state.copyWith(
        comments: updatedComments,
        isSubmittingComment: false,
      );

      // Also update post comments_count in post state
      final currentPost = state.post.value;
      if (currentPost != null) {
        state = state.copyWith(
          post: AsyncValue.data(
            currentPost.copyWith(
              commentsCount: currentPost.commentsCount + 1,
            ),
          ),
        );
      }
      return true;
    } catch (e) {
      state = state.copyWith(
        isSubmittingComment: false,
        commentError: () => e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }
}

