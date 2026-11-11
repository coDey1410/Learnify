import 'package:mobile_app/features/topics/domain/models/topic.dart';
import 'learning_log.dart';

class LogsByTopic {
  final Topic topic;
  final List<LearningLog> logs;
  final int totalDurationMinutes;

  const LogsByTopic({
    required this.topic,
    required this.logs,
    this.totalDurationMinutes = 0,
  });

  factory LogsByTopic.fromJson(Map<String, dynamic> json) {
    return LogsByTopic(
      topic: Topic.fromJson(json['topic'] as Map<String, dynamic>),
      logs: (json['logs'] as List<dynamic>? ?? [])
          .map((item) => LearningLog.fromJson(item as Map<String, dynamic>))
          .toList(),
      totalDurationMinutes:
          (json['total_duration_minutes'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'topic': topic.toJson(),
      'logs': logs.map((l) => l.toJson()).toList(),
      'total_duration_minutes': totalDurationMinutes,
    };
  }
}

class HeatmapDay {
  final String date;
  final int count;
  final int level;

  const HeatmapDay({
    required this.date,
    this.count = 0,
    this.level = 0,
  });

  factory HeatmapDay.fromJson(Map<String, dynamic> json) {
    return HeatmapDay(
      date: json['date'] as String,
      count: (json['count'] as num?)?.toInt() ?? 0,
      level: (json['level'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'date': date,
      'count': count,
      'level': level,
    };
  }
}

class DashboardData {
  final int currentStreak;
  final int longestStreak;
  final int todayMinutes;
  final int todayLogsCount;
  final List<LogsByTopic> logsByTopic;
  final List<HeatmapDay> privateHeatmap365;

  const DashboardData({
    this.currentStreak = 0,
    this.longestStreak = 0,
    this.todayMinutes = 0,
    this.todayLogsCount = 0,
    this.logsByTopic = const [],
    this.privateHeatmap365 = const [],
  });

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    return DashboardData(
      currentStreak: (json['current_streak'] as num?)?.toInt() ?? 0,
      longestStreak: (json['longest_streak'] as num?)?.toInt() ?? 0,
      todayMinutes: (json['today_minutes'] as num?)?.toInt() ?? 0,
      todayLogsCount: (json['today_logs_count'] as num?)?.toInt() ?? 0,
      logsByTopic: (json['logs_by_topic'] as List<dynamic>? ?? [])
          .map((item) => LogsByTopic.fromJson(item as Map<String, dynamic>))
          .toList(),
      privateHeatmap365: (json['private_heatmap_365'] as List<dynamic>? ?? [])
          .map((item) => HeatmapDay.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }

  DashboardData copyWith({
    int? currentStreak,
    int? longestStreak,
    int? todayMinutes,
    int? todayLogsCount,
    List<LogsByTopic>? logsByTopic,
    List<HeatmapDay>? privateHeatmap365,
  }) {
    return DashboardData(
      currentStreak: currentStreak ?? this.currentStreak,
      longestStreak: longestStreak ?? this.longestStreak,
      todayMinutes: todayMinutes ?? this.todayMinutes,
      todayLogsCount: todayLogsCount ?? this.todayLogsCount,
      logsByTopic: logsByTopic ?? this.logsByTopic,
      privateHeatmap365: privateHeatmap365 ?? this.privateHeatmap365,
    );
  }
}

