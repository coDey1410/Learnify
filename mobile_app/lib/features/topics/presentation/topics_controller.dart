import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/topics_repository.dart';
import '../domain/models/topic.dart';

class TopicsNotifier extends StateNotifier<AsyncValue<List<Topic>>> {
  final TopicsRepository repository;

  TopicsNotifier({required this.repository})
      : super(const AsyncValue.loading()) {
    fetchTopics();
  }

  Future<void> fetchTopics() async {
    state = const AsyncValue.loading();
    try {
      final topics = await repository.getTopics();
      state = AsyncValue.data(topics);
    } catch (e, stack) {
      state = AsyncValue.error(e, stack);
    }
  }

  Future<Topic> createTopic({
    required String name,
    required String colorHex,
  }) async {
    final newTopic = await repository.createTopic(
      name: name,
      colorHex: colorHex,
    );

    // Update local state optimistically or by appending
    state.whenData((currentTopics) {
      state = AsyncValue.data([newTopic, ...currentTopics]);
    });

    return newTopic;
  }
}

final topicsProvider =
    StateNotifierProvider<TopicsNotifier, AsyncValue<List<Topic>>>((ref) {
  final repository = ref.watch(topicsRepositoryProvider);
  return TopicsNotifier(repository: repository);
});

