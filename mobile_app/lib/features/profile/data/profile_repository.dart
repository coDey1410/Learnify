import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_app/core/api_client.dart';
import 'package:mobile_app/features/posts/domain/models/post.dart';
import '../domain/models/public_profile.dart';

final profileRepositoryProvider = Provider<ProfileRepository>((ref) {
  final dio = ref.watch(apiClientProvider);
  return ProfileRepository(dio);
});

class ProfileRepository {
  final Dio _dio;

  ProfileRepository(this._dio);

  Future<PublicProfile> getPublicProfile(
    String username, {
    String? topicSlug,
    int? year,
  }) async {
    try {
      final response = await _dio.get(
        '/profiles/$username',
        queryParameters: {
          if (topicSlug != null && topicSlug.isNotEmpty) 'topic_slug': topicSlug,
          'year': ?year,
        },
      );
      return PublicProfile.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to load public profile',
      );
    }
  }

  Future<PaginatedPosts> getUserPublicPosts(
    String username, {
    String? topicSlug,
    String? date,
    String? cursor,
    int limit = 20,
  }) async {
    try {
      final response = await _dio.get(
        '/profiles/$username/posts',
        queryParameters: {
          if (topicSlug != null && topicSlug.isNotEmpty) 'topic_slug': topicSlug,
          if (date != null && date.isNotEmpty) 'date': date,
          if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
          'limit': limit,
        },
      );
      return PaginatedPosts.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw Exception(
        e.response?.data?['detail'] ?? e.message ?? 'Failed to load user posts',
      );
    }
  }
}
