import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../core/api_client.dart';
import '../domain/models/dashboard_data.dart';
import '../domain/models/learning_log.dart';

abstract class LogsRepository {
  Future<DashboardData> getDashboard({DateTime? date});

  Future<LearningLog> createLog({
    required String topicId,
    required String title,
    required String notes,
    required int durationMinutes,
    required DateTime learnedDate,
  });

  Future<void> deleteLog(String logId);
}

class LogsRepositoryImpl implements LogsRepository {
  final Dio dio;

  LogsRepositoryImpl({required this.dio});

  @override
  Future<DashboardData> getDashboard({DateTime? date}) async {
    try {
      final queryParams = <String, dynamic>{};
      if (date != null) {
        queryParams['date'] = DateFormat('yyyy-MM-dd').format(date);
      }

      final response = await dio.get(
        '/logs/dashboard',
        queryParameters: queryParams,
      );

      return DashboardData.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      final msg = _extractErrorMessage(e, 'Failed to fetch dashboard data');
      throw Exception(msg);
    }
  }

  @override
  Future<LearningLog> createLog({
    required String topicId,
    required String title,
    required String notes,
    required int durationMinutes,
    required DateTime learnedDate,
  }) async {
    try {
      final dateStr = DateFormat('yyyy-MM-dd').format(learnedDate);
      final response = await dio.post(
        '/logs/',
        data: {
          'topic_id': topicId,
          'title': title.trim(),
          'notes': notes.trim(),
          'duration_minutes': durationMinutes,
          'learned_date': dateStr,
        },
      );

      return LearningLog.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      final msg = _extractErrorMessage(e, 'Failed to log learning');
      throw Exception(msg);
    }
  }

  @override
  Future<void> deleteLog(String logId) async {
    try {
      await dio.delete('/logs/$logId');
    } on DioException catch (e) {
      final msg = _extractErrorMessage(e, 'Failed to delete log');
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

final logsRepositoryProvider = Provider<LogsRepository>((ref) {
  final dio = ref.watch(apiClientProvider);
  return LogsRepositoryImpl(dio: dio);
});

