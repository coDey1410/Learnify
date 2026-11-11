import 'package:mobile_app/features/daily_logs/domain/models/dashboard_data.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';

class UserProfile {
  final String username;
  final String displayName;
  final String bio;
  final String? avatarUrl;
  final int currentStreak;
  final int longestStreak;

  const UserProfile({
    required this.username,
    required this.displayName,
    this.bio = '',
    this.avatarUrl,
    this.currentStreak = 0,
    this.longestStreak = 0,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      username: json['username'] as String? ?? '',
      displayName: json['display_name'] as String? ?? '',
      bio: json['bio'] as String? ?? '',
      avatarUrl: json['avatar_url'] as String?,
      currentStreak: (json['current_streak'] as num?)?.toInt() ?? 0,
      longestStreak: (json['longest_streak'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'username': username,
      'display_name': displayName,
      'bio': bio,
      'avatar_url': avatarUrl,
      'current_streak': currentStreak,
      'longest_streak': longestStreak,
    };
  }
}

class PublicProfile {
  final UserProfile user;
  final List<Topic> topics;
  final List<HeatmapDay> heatmap;

  const PublicProfile({
    required this.user,
    this.topics = const [],
    this.heatmap = const [],
  });

  factory PublicProfile.fromJson(Map<String, dynamic> json) {
    return PublicProfile(
      user: UserProfile.fromJson(
        json['user'] as Map<String, dynamic>? ?? {},
      ),
      topics: (json['topics'] as List<dynamic>? ?? [])
          .map((t) => Topic.fromJson(t as Map<String, dynamic>))
          .toList(),
      heatmap: (json['heatmap'] as List<dynamic>? ?? [])
          .map((h) => HeatmapDay.fromJson(h as Map<String, dynamic>))
          .toList(),
    );
  }
}

