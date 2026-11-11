import 'package:flutter/material.dart';

class Topic {
  final String id;
  final String userId;
  final String name;
  final String slug;
  final String colorHex;
  final int totalLogsCount;
  final int totalPostsCount;
  final DateTime createdAt;

  const Topic({
    required this.id,
    required this.userId,
    required this.name,
    required this.slug,
    required this.colorHex,
    this.totalLogsCount = 0,
    this.totalPostsCount = 0,
    required this.createdAt,
  });

  factory Topic.fromJson(Map<String, dynamic> json) {
    return Topic(
      id: json['id'] as String? ?? '',
      userId: json['user_id'] as String? ?? '',
      name: json['name'] as String? ?? '',
      slug: json['slug'] as String? ?? '',
      colorHex: json['color_hex'] as String? ?? '#10B981',
      totalLogsCount: (json['total_logs_count'] as num?)?.toInt() ?? 0,
      totalPostsCount: (json['total_posts_count'] as num?)?.toInt() ?? 0,
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'] as String) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'name': name,
      'slug': slug,
      'color_hex': colorHex,
      'total_logs_count': totalLogsCount,
      'total_posts_count': totalPostsCount,
      'created_at': createdAt.toIso8601String(),
    };
  }

  Color get color {
    try {
      final hex = colorHex.replaceAll('#', '');
      if (hex.length == 6) {
        return Color(int.parse('FF$hex', radix: 16));
      }
    } catch (_) {}
    return const Color(0xFF10B981);
  }

  Topic copyWith({
    String? id,
    String? userId,
    String? name,
    String? slug,
    String? colorHex,
    int? totalLogsCount,
    int? totalPostsCount,
    DateTime? createdAt,
  }) {
    return Topic(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      name: name ?? this.name,
      slug: slug ?? this.slug,
      colorHex: colorHex ?? this.colorHex,
      totalLogsCount: totalLogsCount ?? this.totalLogsCount,
      totalPostsCount: totalPostsCount ?? this.totalPostsCount,
      createdAt: createdAt ?? this.createdAt,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Topic && runtimeType == other.runtimeType && id == other.id;

  @override
  int get hashCode => id.hashCode;
}

