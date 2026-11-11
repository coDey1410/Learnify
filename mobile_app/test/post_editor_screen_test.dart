import 'package:flutter/material.dart';
import 'package:flutter_markdown/flutter_markdown.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/posts/presentation/post_editor_screen.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';
import 'package:mobile_app/features/topics/presentation/topics_controller.dart';

class MockTopicsNotifier extends StateNotifier<AsyncValue<List<Topic>>>
    implements TopicsNotifier {
  MockTopicsNotifier(List<Topic> topics)
      : super(AsyncValue.data(topics));

  @override
  Future<void> fetchTopics() async {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  group('PostEditorScreen Tests', () {
    testWidgets('Pre-populates title, notes, and topic from source log',
        (WidgetTester tester) async {
      final mockTopics = [
        Topic(
          id: 'topic-123',
          userId: 'user-123',
          name: 'Architecture',
          slug: 'architecture',
          colorHex: '#3B82F6',
          createdAt: DateTime(2026, 11, 1),
        ),
      ];

      final initialData = {
        'topic_id': 'topic-123',
        'source_log_id': 'log-456',
        'title': 'Mastering Clean Architecture',
        'notes': '# Summary\n\nDecoupling business logic from widgets.',
      };

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            topicsProvider.overrideWith(
              (ref) => MockTopicsNotifier(mockTopics),
            ),
          ],
          child: MaterialApp(
            home: PostEditorScreen(initialData: initialData),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Check header changes to "Promote to Public Post"
      expect(find.text('Promote to Public Post'), findsOneWidget);
      expect(find.textContaining('Pre-populated from your private learning log'), findsOneWidget);

      // Verify title field has pre-populated text
      expect(find.text('Mastering Clean Architecture'), findsOneWidget);

      // Verify content field has pre-populated notes
      expect(find.textContaining('Decoupling business logic from widgets.'), findsOneWidget);

      // Verify topic badge is rendered
      expect(find.text('Architecture'), findsOneWidget);

      // Switch to "Preview" tab
      await tester.tap(find.text('Preview'));
      await tester.pumpAndSettle();

      // Verify Markdown preview is shown
      expect(find.byType(MarkdownBody), findsOneWidget);
      expect(find.text('Summary'), findsOneWidget);
    });
  });
}
