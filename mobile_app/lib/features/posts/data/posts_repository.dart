import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_app/core/api_client.dart';
import '../domain/models/post.dart';

final postsRepositoryProvider = Provider<PostsRepository>((ref) {
  final dio = ref.watch(apiClientProvider);
  return PostsRepository(dio);
});

class PostsRepository {
  final Dio _dio;

  PostsRepository(this._dio);

  Future<PostDetail> createPost({
    required String topicId,
    String? sourceLogId,
    required String title,
    required String contentMarkdown,
    bool isPublished = true,
  }) async {
    try {
      final response = await _dio.post(
        '/posts/',
        data: {
          'topic_id': topicId,
          if (sourceLogId != null && sourceLogId.isNotEmpty)
            'source_log_id': sourceLogId,
          'title': title,
          'content_markdown': contentMarkdown,
          'is_published': isPublished,
        },
      );
      return PostDetail.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to create post',
      );
    }
  }

  Future<PostDetail> getPostBySlug(String slug) async {
    try {
      final response = await _dio.get('/posts/slug/$slug');
      return PostDetail.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to fetch post',
      );
    }
  }

  Future<LikeToggleResult> toggleLike(String postId) async {
    try {
      final response = await _dio.post('/posts/$postId/like');
      return LikeToggleResult.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to toggle like',
      );
    }
  }

  Future<PaginatedComments> getComments(
    String postId, {
    String? cursor,
    int limit = 20,
  }) async {
    try {
      final response = await _dio.get(
        '/posts/$postId/comments',
        queryParameters: {
          'cursor': ?cursor,
          'limit': limit,
        },
      );
      return PaginatedComments.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to fetch comments',
      );
    }
  }

  Future<PostCommentItem> addComment(String postId, String body) async {
    try {
      final response = await _dio.post(
        '/posts/$postId/comments',
        data: {'body': body},
      );
      return PostCommentItem.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to add comment',
      );
    }
  }
}
