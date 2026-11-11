import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api_client.dart';
import '../domain/models/topic.dart';

abstract class TopicsRepository {
  Future<List<Topic>> getTopics();
  Future<Topic> createTopic({
    required String name,
    required String colorHex,
  });
}

class TopicsRepositoryImpl implements TopicsRepository {
  final Dio dio;

  TopicsRepositoryImpl({required this.dio});

  @override
  Future<List<Topic>> getTopics() async {
    try {
      final response = await dio.get('/topics/');
      final data = response.data as List<dynamic>;
      return data
          .map((item) => Topic.fromJson(item as Map<String, dynamic>))
          .toList();
    } on DioException catch (e) {
      final msg = _extractErrorMessage(e, 'Failed to fetch topics');
      throw Exception(msg);
    }
  }

  @override
  Future<Topic> createTopic({
    required String name,
    required String colorHex,
  }) async {
    try {
      final response = await dio.post(
        '/topics/',
        data: {
          'name': name.trim(),
          'color_hex': colorHex.toUpperCase(),
        },
      );
      return Topic.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      final msg = _extractErrorMessage(e, 'Failed to create topic');
      throw Exception(msg);
    }
  }

  String _extractErrorMessage(DioException e, String fallback) {
    if (e.response?.data != null) {
      final data = e.response!.data;
      if (data is Map<String, dynamic>) {
        if (data['detail'] is String) {
          return data['detail'] as String;
        } else if (data['detail'] is List) {
          final errors = data['detail'] as List;
          if (errors.isNotEmpty && errors.first is Map && errors.first['msg'] != null) {
            return errors.first['msg'] as String;
          }
        }
      }
    }
    return e.message ?? fallback;
  }
}

final topicsRepositoryProvider = Provider<TopicsRepository>((ref) {
  final dio = ref.watch(apiClientProvider);
  return TopicsRepositoryImpl(dio: dio);
});

