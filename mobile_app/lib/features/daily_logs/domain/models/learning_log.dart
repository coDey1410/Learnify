import 'package:mobile_app/features/topics/domain/models/topic.dart';

class LearningLog {
  final String id;
  final String userId;
  final String topicId;
  final String title;
  final String notes;
  final int durationMinutes;
  final String learnedDate;
  final DateTime createdAt;
  final Topic? topic;

  const LearningLog({
    required this.id,
    required this.userId,
    required this.topicId,
    required this.title,
    this.notes = '',
    this.durationMinutes = 0,
    required this.learnedDate,
    required this.createdAt,
    this.topic,
  });

  factory LearningLog.fromJson(Map<String, dynamic> json) {
    return LearningLog(
      id: json['id'] as String,
      userId: json['user_id'] as String,
      topicId: json['topic_id'] as String,
      title: json['title'] as String,
      notes: json['notes'] as String? ?? '',
      durationMinutes: (json['duration_minutes'] as num?)?.toInt() ?? 0,
      learnedDate: json['learned_date'] as String,
      createdAt: json['created_at'] != null
          ? DateTime.parse(json['created_at'] as String)
          : DateTime.now(),
      topic: json['topic'] != null
          ? Topic.fromJson(json['topic'] as Map<String, dynamic>)
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'topic_id': topicId,
      'title': title,
      'notes': notes,
      'duration_minutes': durationMinutes,
      'learned_date': learnedDate,
      'created_at': createdAt.toIso8601String(),
      if (topic != null) 'topic': topic!.toJson(),
    };
  }

  LearningLog copyWith({
    String? id,
    String? userId,
    String? topicId,
    String? title,
    String? notes,
    int? durationMinutes,
    String? learnedDate,
    DateTime? createdAt,
    Topic? topic,
  }) {
    return LearningLog(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      topicId: topicId ?? this.topicId,
      title: title ?? this.title,
      notes: notes ?? this.notes,
      durationMinutes: durationMinutes ?? this.durationMinutes,
      learnedDate: learnedDate ?? this.learnedDate,
      createdAt: createdAt ?? this.createdAt,
      topic: topic ?? this.topic,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LearningLog && runtimeType == other.runtimeType && id == other.id;

  @override
  int get hashCode => id.hashCode;
}

