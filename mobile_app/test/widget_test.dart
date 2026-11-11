import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/auth/domain/models/auth_state.dart';
import 'package:mobile_app/features/auth/presentation/auth_controller.dart';
import 'package:mobile_app/features/daily_logs/domain/models/dashboard_data.dart';
import 'package:mobile_app/features/daily_logs/presentation/daily_logs_controller.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';
import 'package:mobile_app/features/topics/presentation/topics_controller.dart';
import 'package:mobile_app/main.dart';

class MockDailyLogsNotifier extends StateNotifier<AsyncValue<DashboardData>>
    implements DailyLogsNotifier {
  MockDailyLogsNotifier() : super(const AsyncValue.data(DashboardData()));

  @override
  DateTime get currentDate => DateTime.now();

  @override
  Future<void> fetchDashboard({DateTime? date}) async {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class MockTopicsNotifier extends StateNotifier<AsyncValue<List<Topic>>>
    implements TopicsNotifier {
  MockTopicsNotifier() : super(const AsyncValue.data([]));

  @override
  Future<void> fetchTopics() async {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class MockAuthNotifier extends StateNotifier<AuthState> implements AuthNotifier {
  MockAuthNotifier() : super(AuthState.unauthenticated());

  @override
  Future<void> checkAuthStatus() async {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  testWidgets('LearnLogApp builds cleanly smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authStateProvider.overrideWith((ref) => MockAuthNotifier()),
          topicsProvider.overrideWith((ref) => MockTopicsNotifier()),
          dailyLogsProvider.overrideWith((ref) => MockDailyLogsNotifier()),
        ],
        child: const LearnLogApp(),
      ),
    );

    await tester.pumpAndSettle();
    expect(find.byType(LearnLogApp), findsOneWidget);
  });
}
