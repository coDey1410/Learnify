import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../auth/presentation/auth_controller.dart';
import '../data/logs_repository.dart';
import '../domain/models/dashboard_data.dart';
import '../domain/models/learning_log.dart';

class DailyLogsNotifier extends StateNotifier<AsyncValue<DashboardData>> {
  final LogsRepository repository;
  final Ref ref;
  DateTime _currentDate = DateTime.now();

  DailyLogsNotifier({
    required this.repository,
    required this.ref,
  }) : super(const AsyncValue.loading()) {
    fetchDashboard();
  }

  DateTime get currentDate => _currentDate;

  Future<void> fetchDashboard({DateTime? date}) async {
    if (date != null) {
      _currentDate = date;
    }
    state = const AsyncValue.loading();
    try {
      final dashboard = await repository.getDashboard(date: _currentDate);
      state = AsyncValue.data(dashboard);
    } catch (e, stack) {
      state = AsyncValue.error(e, stack);
    }
  }

  Future<LearningLog> createLog({
    required String topicId,
    required String title,
    required String notes,
    required int durationMinutes,
    required DateTime learnedDate,
  }) async {
    final log = await repository.createLog(
      topicId: topicId,
      title: title,
      notes: notes,
      durationMinutes: durationMinutes,
      learnedDate: learnedDate,
    );

    // Refresh dashboard to recalculate streak & topic groupings
    await fetchDashboard(date: _currentDate);

    // Also trigger user profile refresh so global user streak is current
    ref.read(authStateProvider.notifier).refreshProfile();

    return log;
  }

  Future<void> deleteLog(String logId) async {
    await repository.deleteLog(logId);
    await fetchDashboard(date: _currentDate);
    ref.read(authStateProvider.notifier).refreshProfile();
  }
}

final dailyLogsProvider =
    StateNotifierProvider<DailyLogsNotifier, AsyncValue<DashboardData>>((ref) {
  final repository = ref.watch(logsRepositoryProvider);
  return DailyLogsNotifier(repository: repository, ref: ref);
});

