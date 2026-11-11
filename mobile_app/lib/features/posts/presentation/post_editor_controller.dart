import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/posts_repository.dart';
import '../domain/models/post.dart';

final postEditorControllerProvider =
    StateNotifierProvider.autoDispose<PostEditorController, AsyncValue<PostDetail?>>((ref) {
  final repo = ref.watch(postsRepositoryProvider);
  return PostEditorController(repo);
});

class PostEditorController extends StateNotifier<AsyncValue<PostDetail?>> {
  final PostsRepository _repository;

  PostEditorController(this._repository) : super(const AsyncValue.data(null));

  Future<PostDetail?> publishPost({
    required String topicId,
    String? sourceLogId,
    required String title,
    required String contentMarkdown,
    bool isPublished = true,
  }) async {
    state = const AsyncValue.loading();
    try {
      final post = await _repository.createPost(
        topicId: topicId,
        sourceLogId: sourceLogId,
        title: title,
        contentMarkdown: contentMarkdown,
        isPublished: isPublished,
      );
      state = AsyncValue.data(post);
      return post;
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      return null;
    }
  }
}

