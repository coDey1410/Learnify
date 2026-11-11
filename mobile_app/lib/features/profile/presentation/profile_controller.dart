import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/profile_repository.dart';
import '../domain/models/public_profile.dart';
import '../../posts/domain/models/post.dart';

class ProfileState {
  final AsyncValue<PublicProfile> profile;
  final String? selectedTopicSlug;
  final String? selectedDate;
  final List<PostListItem> posts;
  final bool isLoadingPosts;
  final bool isLoadingMorePosts;
  final String? postsNextCursor;
  final bool postsHasMore;
  final String? postsError;

  const ProfileState({
    required this.profile,
    this.selectedTopicSlug,
    this.selectedDate,
    this.posts = const [],
    this.isLoadingPosts = false,
    this.isLoadingMorePosts = false,
    this.postsNextCursor,
    this.postsHasMore = false,
    this.postsError,
  });

  ProfileState copyWith({
    AsyncValue<PublicProfile>? profile,
    String? Function()? selectedTopicSlug,
    String? Function()? selectedDate,
    List<PostListItem>? posts,
    bool? isLoadingPosts,
    bool? isLoadingMorePosts,
    String? Function()? postsNextCursor,
    bool? postsHasMore,
    String? Function()? postsError,
  }) {
    return ProfileState(
      profile: profile ?? this.profile,
      selectedTopicSlug: selectedTopicSlug != null
          ? selectedTopicSlug()
          : this.selectedTopicSlug,
      selectedDate:
          selectedDate != null ? selectedDate() : this.selectedDate,
      posts: posts ?? this.posts,
      isLoadingPosts: isLoadingPosts ?? this.isLoadingPosts,
      isLoadingMorePosts: isLoadingMorePosts ?? this.isLoadingMorePosts,
      postsNextCursor: postsNextCursor != null
          ? postsNextCursor()
          : this.postsNextCursor,
      postsHasMore: postsHasMore ?? this.postsHasMore,
      postsError: postsError != null ? postsError() : this.postsError,
    );
  }
}

final profileControllerProvider = StateNotifierProvider.autoDispose
    .family<ProfileController, ProfileState, String>((ref, username) {
  final repo = ref.watch(profileRepositoryProvider);
  return ProfileController(repo, username)..loadInitial();
});

class ProfileController extends StateNotifier<ProfileState> {
  final ProfileRepository _repo;
  final String _username;

  ProfileController(this._repo, this._username)
      : super(const ProfileState(profile: AsyncValue.loading()));

  Future<void> loadInitial() async {
    await Future.wait([
      _loadProfile(),
      _loadPosts(),
    ]);
  }

  Future<void> _loadProfile() async {
    try {
      state = state.copyWith(profile: const AsyncValue.loading());
      final profile = await _repo.getPublicProfile(
        _username,
        topicSlug: state.selectedTopicSlug,
      );
      state = state.copyWith(profile: AsyncValue.data(profile));
    } catch (e, st) {
      state = state.copyWith(profile: AsyncValue.error(e, st));
    }
  }

  Future<void> _loadPosts() async {
    try {
      state = state.copyWith(
        isLoadingPosts: true,
        postsError: () => null,
      );
      final paginated = await _repo.getUserPublicPosts(
        _username,
        topicSlug: state.selectedTopicSlug,
        date: state.selectedDate,
        limit: 20,
      );
      state = state.copyWith(
        posts: paginated.items,
        postsNextCursor: () => paginated.nextCursor,
        postsHasMore: paginated.hasMore,
        isLoadingPosts: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoadingPosts: false,
        postsError: () => e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  Future<void> selectTopic(String? topicSlug) async {
    final newSlug = state.selectedTopicSlug == topicSlug ? null : topicSlug;
    state = state.copyWith(
      selectedTopicSlug: () => newSlug,
      // Reset posts when topic filter changes
      posts: [],
    );
    await Future.wait([
      _loadProfile(),
      _loadPosts(),
    ]);
  }

  Future<void> selectDate(String? date) async {
    final newDate = state.selectedDate == date ? null : date;
    state = state.copyWith(
      selectedDate: () => newDate,
      posts: [],
    );
    await _loadPosts();
  }

  Future<void> loadMorePosts() async {
    if (state.isLoadingMorePosts || !state.postsHasMore || state.postsNextCursor == null) {
      return;
    }

    try {
      state = state.copyWith(isLoadingMorePosts: true);
      final paginated = await _repo.getUserPublicPosts(
        _username,
        topicSlug: state.selectedTopicSlug,
        date: state.selectedDate,
        cursor: state.postsNextCursor,
        limit: 20,
      );
      state = state.copyWith(
        posts: [...state.posts, ...paginated.items],
        postsNextCursor: () => paginated.nextCursor,
        postsHasMore: paginated.hasMore,
        isLoadingMorePosts: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoadingMorePosts: false,
        postsError: () => e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  Future<void> refresh() async {
    await Future.wait([
      _loadProfile(),
      _loadPosts(),
    ]);
  }
}

