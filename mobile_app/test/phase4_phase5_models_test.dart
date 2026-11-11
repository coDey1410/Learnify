import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/posts/domain/models/post.dart';
import 'package:mobile_app/features/profile/domain/models/public_profile.dart';
import 'package:mobile_app/features/profile_heatmap/presentation/widgets/github_heatmap_grid.dart';

void main() {
  group('Phase 4 & 5 Models Serialization Tests', () {
    test('PostAuthor fromJson and toJson', () {
      final json = {
        'id': 'a1111111-1111-1111-1111-111111111111',
        'username': 'developer',
        'display_name': 'Code Crafter',
        'avatar_url': 'https://example.com/pic.jpg',
      };

      final author = PostAuthor.fromJson(json);
      expect(author.id, 'a1111111-1111-1111-1111-111111111111');
      expect(author.username, 'developer');
      expect(author.displayName, 'Code Crafter');
      expect(author.avatarUrl, 'https://example.com/pic.jpg');

      final map = author.toJson();
      expect(map['username'], 'developer');
    });

    test('PostDetail fromJson and copyWith', () {
      final json = {
        'id': 'p1111111-1111-1111-1111-111111111111',
        'user_id': 'u1111111-1111-1111-1111-111111111111',
        'topic_id': 't1111111-1111-1111-1111-111111111111',
        'source_log_id': 'l1111111-1111-1111-1111-111111111111',
        'slug': 'deep-dive-riverpod-abc1',
        'title': 'Deep Dive into Riverpod',
        'content_markdown': '# Riverpod\n\nAsyncNotifier rocks.',
        'is_published': true,
        'likes_count': 12,
        'comments_count': 3,
        'published_date': '2026-11-11',
        'author': {
          'id': 'u1111111-1111-1111-1111-111111111111',
          'username': 'alice',
          'display_name': 'Alice Engineer',
          'avatar_url': null,
        },
        'topic': {
          'id': 't1111111-1111-1111-1111-111111111111',
          'user_id': 'u1111111-1111-1111-1111-111111111111',
          'name': 'Flutter',
          'slug': 'flutter',
          'color_hex': '#3B82F6',
          'total_logs_count': 5,
          'total_posts_count': 2,
        },
        'is_liked_by_me': true,
      };

      final post = PostDetail.fromJson(json);
      expect(post.slug, 'deep-dive-riverpod-abc1');
      expect(post.title, 'Deep Dive into Riverpod');
      expect(post.likesCount, 12);
      expect(post.commentsCount, 3);
      expect(post.isLikedByMe, true);
      expect(post.author.username, 'alice');
      expect(post.topic.name, 'Flutter');

      final updated = post.copyWith(likesCount: 13, isLikedByMe: false);
      expect(updated.likesCount, 13);
      expect(updated.isLikedByMe, false);
      expect(updated.slug, post.slug);
    });

    test('PaginatedPosts and PostListItem parsing', () {
      final json = {
        'items': [
          {
            'id': 'p2222222-2222-2222-2222-222222222222',
            'slug': 'fastapi-sqlalchemy-xyz2',
            'title': 'FastAPI Async with SQLAlchemy 2.0',
            'content_snippet': 'Clean architecture with async sessions...',
            'published_date': '2026-11-10',
            'likes_count': 7,
            'comments_count': 1,
            'topic': {
              'id': 't2222222-2222-2222-2222-222222222222',
              'name': 'Python',
              'slug': 'python',
              'color_hex': '#10B981',
            },
            'author': {
              'id': 'u2222222-2222-2222-2222-222222222222',
              'username': 'bob',
              'display_name': 'Bob Backend',
            },
          }
        ],
        'next_cursor': '2026-11-10|2026-11-10T12:00:00',
        'has_more': true,
        'total': 1,
      };

      final paginated = PaginatedPosts.fromJson(json);
      expect(paginated.items.length, 1);
      expect(paginated.hasMore, true);
      expect(paginated.nextCursor, '2026-11-10|2026-11-10T12:00:00');
      expect(paginated.items.first.title, 'FastAPI Async with SQLAlchemy 2.0');
      expect(paginated.items.first.topic.colorHex, '#10B981');
    });

    test('PostCommentItem and PaginatedComments parsing', () {
      final json = {
        'items': [
          {
            'id': 'c1111111-1111-1111-1111-111111111111',
            'post_id': 'p1111111-1111-1111-1111-111111111111',
            'user_id': 'u3333333-3333-3333-3333-333333333333',
            'body': 'Brilliant post! Really enjoyed the code examples.',
            'created_at': '2026-11-11T12:30:00.000Z',
            'author': {
              'id': 'u3333333-3333-3333-3333-333333333333',
              'username': 'carol',
              'display_name': 'Carol Critic',
            },
          }
        ],
        'next_cursor': null,
        'has_more': false,
      };

      final paginated = PaginatedComments.fromJson(json);
      expect(paginated.items.length, 1);
      expect(paginated.hasMore, false);
      expect(paginated.items.first.body, contains('Brilliant post'));
      expect(paginated.items.first.author.username, 'carol');
    });

    test('LikeToggleResult parsing', () {
      final json = {
        'liked': true,
        'likes_count': 15,
      };
      final result = LikeToggleResult.fromJson(json);
      expect(result.liked, true);
      expect(result.likesCount, 15);
    });

    test('UserProfile and PublicProfile parsing', () {
      final json = {
        'user': {
          'username': 'utsav',
          'display_name': 'Utsav Dey',
          'bio': 'Staff Software Engineer building Learnify',
          'avatar_url': 'https://avatars.githubusercontent.com/u/1',
          'current_streak': 14,
          'longest_streak': 42,
        },
        'topics': [
          {
            'id': 't111',
            'name': 'Flutter',
            'slug': 'flutter',
            'color_hex': '#3B82F6',
            'total_posts_count': 6,
          }
        ],
        'heatmap': [
          {'date': '2026-11-11', 'count': 5, 'level': 3},
          {'date': '2026-11-10', 'count': 1, 'level': 1},
          {'date': '2026-11-09', 'count': 0, 'level': 0},
        ],
      };

      final profile = PublicProfile.fromJson(json);
      expect(profile.user.username, 'utsav');
      expect(profile.user.currentStreak, 14);
      expect(profile.user.longestStreak, 42);
      expect(profile.topics.length, 1);
      expect(profile.topics.first.name, 'Flutter');
      expect(profile.heatmap.length, 3);
      expect(profile.heatmap.first.level, 3);
      expect(profile.heatmap.first.count, 5);
    });

    test('GithubHeatmapGrid 5 discrete intensity levels logic', () {
      expect(GithubHeatmapGrid.getIntensityLevel(0), 0);
      expect(GithubHeatmapGrid.getIntensityLevel(-1), 0);
      expect(GithubHeatmapGrid.getIntensityLevel(1), 1);
      expect(GithubHeatmapGrid.getIntensityLevel(2), 2);
      expect(GithubHeatmapGrid.getIntensityLevel(3), 2);
      expect(GithubHeatmapGrid.getIntensityLevel(4), 3);
      expect(GithubHeatmapGrid.getIntensityLevel(5), 3);
      expect(GithubHeatmapGrid.getIntensityLevel(6), 4);
      expect(GithubHeatmapGrid.getIntensityLevel(100), 4);
    });
  });
}

