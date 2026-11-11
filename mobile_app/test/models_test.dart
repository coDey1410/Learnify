import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/auth/domain/models/user.dart';
import 'package:mobile_app/features/daily_logs/domain/models/dashboard_data.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';

void main() {
  group('User Model Tests', () {
    test('User fromJson and toJson serialization', () {
      final json = {
        'id': '11111111-1111-1111-1111-111111111111',
        'username': 'antigravity_dev',
        'email': 'dev@antigravity.test',
        'display_name': 'Antigravity Dev',
        'bio': 'Coding with Flutter and FastAPI',
        'avatar_url': 'https://example.com/avatar.png',
        'current_streak': 5,
        'longest_streak': 12,
        'last_active_date': '2026-11-11',
        'created_at': '2026-11-01T10:00:00.000Z',
      };

      final user = User.fromJson(json);
      expect(user.id, '11111111-1111-1111-1111-111111111111');
      expect(user.username, 'antigravity_dev');
      expect(user.currentStreak, 5);
      expect(user.longestStreak, 12);

      final exported = user.toJson();
      expect(exported['username'], 'antigravity_dev');
      expect(exported['current_streak'], 5);
    });
  });

  group('Topic Model Tests', () {
    test('Topic parsing and hex color resolution', () {
      final json = {
        'id': '22222222-2222-2222-2222-222222222222',
        'user_id': '11111111-1111-1111-1111-111111111111',
        'name': 'Flutter & Dart',
        'slug': 'flutter-dart',
        'color_hex': '#10B981',
        'total_logs_count': 14,
        'total_posts_count': 3,
        'created_at': '2026-11-01T10:00:00.000Z',
      };

      final topic = Topic.fromJson(json);
      expect(topic.name, 'Flutter & Dart');
      expect(topic.slug, 'flutter-dart');
      expect(topic.totalLogsCount, 14);
      expect(topic.color, const Color(0xFF10B981));
    });
  });

  group('LearningLog & DashboardData Tests', () {
    test('DashboardData parsing with logs grouped by topic', () {
      final json = {
        'current_streak': 7,
        'longest_streak': 14,
        'today_minutes': 75,
        'today_logs_count': 2,
        'logs_by_topic': [
          {
            'topic': {
              'id': '22222222-2222-2222-2222-222222222222',
              'user_id': '11111111-1111-1111-1111-111111111111',
              'name': 'Flutter',
              'slug': 'flutter',
              'color_hex': '#3B82F6',
              'total_logs_count': 10,
              'total_posts_count': 2,
              'created_at': '2026-11-01T10:00:00.000Z',
            },
            'logs': [
              {
                'id': '33333333-3333-3333-3333-333333333333',
                'user_id': '11111111-1111-1111-1111-111111111111',
                'topic_id': '22222222-2222-2222-2222-222222222222',
                'title': 'Riverpod 2.0 State Notifier',
                'notes': 'Learned how to decouple business logic from widgets',
                'duration_minutes': 45,
                'learned_date': '2026-11-11',
                'created_at': '2026-11-11T09:00:00.000Z',
              },
              {
                'id': '44444444-4444-4444-4444-444444444444',
                'user_id': '11111111-1111-1111-1111-111111111111',
                'topic_id': '22222222-2222-2222-2222-222222222222',
                'title': 'Dio QueuedInterceptor JWT Refresh',
                'notes': 'Handled 401 transparent token refreshes',
                'duration_minutes': 30,
                'learned_date': '2026-11-11',
                'created_at': '2026-11-11T11:00:00.000Z',
              },
            ],
            'total_duration_minutes': 75,
          }
        ],
        'private_heatmap_365': [
          {'date': '2026-11-10', 'count': 1, 'level': 1},
          {'date': '2026-11-11', 'count': 2, 'level': 2},
        ],
      };

      final dashboard = DashboardData.fromJson(json);
      expect(dashboard.currentStreak, 7);
      expect(dashboard.longestStreak, 14);
      expect(dashboard.todayMinutes, 75);
      expect(dashboard.todayLogsCount, 2);
      expect(dashboard.logsByTopic.length, 1);

      final topicGroup = dashboard.logsByTopic.first;
      expect(topicGroup.topic.name, 'Flutter');
      expect(topicGroup.logs.length, 2);
      expect(topicGroup.totalDurationMinutes, 75);
      expect(topicGroup.logs[0].title, 'Riverpod 2.0 State Notifier');
      expect(topicGroup.logs[1].title, 'Dio QueuedInterceptor JWT Refresh');

      expect(dashboard.privateHeatmap365.length, 2);
      expect(dashboard.privateHeatmap365[1].level, 2);
    });
  });
}
