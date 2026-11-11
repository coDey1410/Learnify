import 'package:flutter/material.dart';
import 'package:flutter_markdown/flutter_markdown.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/auth/domain/models/auth_state.dart';
import 'package:mobile_app/features/auth/domain/models/user.dart';
import 'package:mobile_app/features/auth/presentation/auth_controller.dart';
import 'package:mobile_app/features/posts/data/posts_repository.dart';
import 'package:mobile_app/features/posts/domain/models/post.dart';
import 'package:mobile_app/features/posts/presentation/post_reader_screen.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';

class FakePostsRepository implements PostsRepository {
  @override
  Future<PostDetail> getPostBySlug(String slug) async {
    return PostDetail(
      id: 'post-101',
      userId: 'user-001',
      topicId: 'topic-001',
      slug: 'how-to-write-flutter-tests',
      title: 'How to Write Robust Flutter Tests',
      contentMarkdown: '# Testing\n\nAlways test widgets and controllers thoroughly.',
      isPublished: true,
      likesCount: 42,
      commentsCount: 1,
      publishedDate: '2026-11-11',
      author: PostAuthor(
        id: 'user-001',
        username: 'flutter_guru',
        displayName: 'Flutter Guru',
      ),
      topic: Topic(
        id: 'topic-001',
        userId: 'user-001',
        name: 'Flutter Testing',
        slug: 'flutter-testing',
        colorHex: '#10B981',
        createdAt: DateTime(2026, 11, 1),
      ),
      isLikedByMe: false,
    );
  }

  @override
  Future<PaginatedComments> getComments(
    String postId, {
    String? cursor,
    int limit = 20,
  }) async {
    return PaginatedComments(
      items: [
        PostCommentItem(
          id: 'comment-1',
          postId: postId,
          userId: 'user-002',
          body: 'Great article on testability!',
          createdAt: DateTime(2026, 11, 11, 10, 0),
          author: const PostAuthor(
            id: 'user-002',
            username: 'tester_bob',
            displayName: 'Tester Bob',
          ),
        ),
      ],
      hasMore: false,
    );
  }

  @override
  Future<LikeToggleResult> toggleLike(String postId) async {
    return const LikeToggleResult(liked: true, likesCount: 43);
  }

  @override
  Future<PostCommentItem> addComment(String postId, String body) async {
    return PostCommentItem(
      id: 'comment-2',
      postId: postId,
      userId: 'user-001',
      body: body,
      createdAt: DateTime.now(),
      author: const PostAuthor(
        id: 'user-001',
        username: 'flutter_guru',
        displayName: 'Flutter Guru',
      ),
    );
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class FakeAuthNotifier extends StateNotifier<AuthState> implements AuthNotifier {
  FakeAuthNotifier()
      : super(
          AuthState.authenticated(
            User(
              id: 'user-001',
              username: 'flutter_guru',
              email: 'guru@test.com',
              displayName: 'Flutter Guru',
              createdAt: DateTime(2026, 11, 1),
            ),
          ),
        );

  @override
  Future<void> checkAuthStatus() async {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  group('PostReaderScreen Tests', () {
    testWidgets('Renders post, markdown, author, comments, and handles optimistic like',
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
            postsRepositoryProvider.overrideWithValue(FakePostsRepository()),
            authStateProvider.overrideWith((ref) => FakeAuthNotifier()),
          ],
          child: const MaterialApp(
            home: PostReaderScreen(slug: 'how-to-write-flutter-tests'),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Check title, topic, author
      expect(find.text('How to Write Robust Flutter Tests'), findsOneWidget);
      expect(find.text('Flutter Testing'), findsOneWidget);
      expect(find.text('Flutter Guru'), findsOneWidget);
      expect(find.text('@flutter_guru'), findsOneWidget);

      // Check Markdown rendered
      expect(find.byType(MarkdownBody), findsWidgets);
      expect(find.text('Testing'), findsOneWidget);

      // Check like button initial state (42 likes)
      expect(find.text('42'), findsOneWidget);

      // Check share button
      expect(find.text('Share Link'), findsOneWidget);

      // Check comments section
      expect(find.textContaining('Discussion (1)'), findsOneWidget);
      expect(find.text('Tester Bob'), findsOneWidget);
      expect(find.text('Great article on testability!'), findsOneWidget);

      // Tap optimistic like button
      await tester.tap(find.byIcon(Icons.favorite_border_rounded));
      await tester.pump();

      // Should immediately optimistically update to 43 and filled heart
      expect(find.text('43'), findsOneWidget);
      expect(find.byIcon(Icons.favorite_rounded), findsOneWidget);

      await tester.pumpAndSettle();
      expect(find.text('43'), findsOneWidget);
    });
  });
}
