import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/daily_logs/domain/models/dashboard_data.dart';
import 'package:mobile_app/features/posts/domain/models/post.dart';
import 'package:mobile_app/features/profile/data/profile_repository.dart';
import 'package:mobile_app/features/profile/domain/models/public_profile.dart';
import 'package:mobile_app/features/profile/presentation/profile_screen.dart';
import 'package:mobile_app/features/profile_heatmap/presentation/widgets/github_heatmap_grid.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';

class FakeProfileRepository implements ProfileRepository {
  @override
  Future<PublicProfile> getPublicProfile(
    String username, {
    String? topicSlug,
    int? year,
  }) async {
    return PublicProfile(
      user: const UserProfile(
        username: 'dev_alex',
        displayName: 'Alex Developer',
        bio: 'Full-stack software engineer & lifelong learner.',
        currentStreak: 18,
        longestStreak: 35,
      ),
      topics: [
        Topic(
          id: 'topic-1',
          userId: 'user-alex',
          name: 'Dart',
          slug: 'dart',
          colorHex: '#00B4AB',
          totalPostsCount: 4,
          createdAt: DateTime(2026, 11, 1),
        ),
      ],
      heatmap: const [
        HeatmapDay(date: '2026-11-10', count: 2, level: 2),
        HeatmapDay(date: '2026-11-11', count: 6, level: 4),
      ],
    );
  }

  @override
  Future<PaginatedPosts> getUserPublicPosts(
    String username, {
    String? topicSlug,
    String? date,
    String? cursor,
    int limit = 20,
  }) async {
    return PaginatedPosts(
      items: [
        PostListItem(
          id: 'post-1',
          slug: 'mastering-dart-records',
          title: 'Mastering Dart 3 Patterns and Records',
          contentSnippet: 'Patterns and pattern matching in Dart 3...',
          publishedDate: '2026-11-11',
          likesCount: 25,
          commentsCount: 5,
          topic: Topic(
            id: 'topic-1',
            userId: 'user-alex',
            name: 'Dart',
            slug: 'dart',
            colorHex: '#00B4AB',
            createdAt: DateTime(2026, 11, 1),
          ),
          author: const PostAuthor(
            id: 'user-alex',
            username: 'dev_alex',
            displayName: 'Alex Developer',
          ),
        ),
      ],
      hasMore: false,
    );
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  group('ProfileScreen Tests', () {
    testWidgets('Renders user bio, streak stats, topics, GithubHeatmapGrid, and public posts',
        (WidgetTester tester) async {
      tester.view.devicePixelRatio = 1.0;
      tester.view.physicalSize = const Size(1200, 3000);
      addTearDown(() {
        tester.view.resetDevicePixelRatio();
        tester.view.resetPhysicalSize();
      });

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            profileRepositoryProvider.overrideWithValue(FakeProfileRepository()),
          ],
          child: const MaterialApp(
            home: ProfileScreen(username: 'dev_alex'),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Check username & display name
      expect(find.text('Alex Developer'), findsOneWidget);
      expect(find.text('@dev_alex'), findsWidgets);

      // Check bio
      expect(find.text('Full-stack software engineer & lifelong learner.'), findsOneWidget);

      // Check streak stats
      expect(find.text('18 days'), findsOneWidget);
      expect(find.text('Current Streak'), findsOneWidget);
      expect(find.text('35 days'), findsOneWidget);
      expect(find.text('Longest Streak'), findsOneWidget);

      // Check topic chip
      expect(find.text('Dart'), findsWidgets);

      // Check GithubHeatmapGrid is rendered
      expect(find.byType(GithubHeatmapGrid), findsOneWidget);

      // Check public post card rendered
      expect(find.text('Mastering Dart 3 Patterns and Records'), findsOneWidget);
      expect(find.textContaining('Patterns and pattern matching in Dart 3'), findsOneWidget);
      expect(find.text('25'), findsOneWidget);
      expect(find.text('5'), findsOneWidget);
    });
  });
}
