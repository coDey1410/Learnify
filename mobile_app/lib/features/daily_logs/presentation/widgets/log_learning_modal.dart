import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:mobile_app/features/topics/domain/models/topic.dart';
import 'package:mobile_app/features/topics/presentation/topics_controller.dart';
import 'package:mobile_app/features/topics/presentation/widgets/create_topic_dialog.dart';
import 'package:mobile_app/features/topics/presentation/widgets/topic_badge.dart';
import '../daily_logs_controller.dart';

class LogLearningModal extends ConsumerStatefulWidget {
  const LogLearningModal({super.key});

  static Future<bool?> show(BuildContext context) {
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => const LogLearningModal(),
    );
  }

  @override
  ConsumerState<LogLearningModal> createState() => _LogLearningModalState();
}

class _LogLearningModalState extends ConsumerState<LogLearningModal> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _notesController = TextEditingController();
  final _durationController = TextEditingController(text: '30');

  late DateTime _selectedDate;
  Topic? _selectedTopic;
  int _durationMinutes = 30;
  bool _isLoading = false;
  String? _errorMessage;

  static const List<int> _durationPresets = [15, 30, 45, 60, 90, 120];

  @override
  void initState() {
    super.initState();
    _selectedDate = DateTime.now();
  }

  @override
  void dispose() {
    _titleController.dispose();
    _notesController.dispose();
    _durationController.dispose();
    super.dispose();
  }

  bool _isSameDay(DateTime a, DateTime b) {
    return a.year == b.year && a.month == b.month && a.day == b.day;
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedTopic == null) {
      setState(() {
        _errorMessage = 'Please select or create a topic';
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      await ref.read(dailyLogsProvider.notifier).createLog(
            topicId: _selectedTopic!.id,
            title: _titleController.text.trim(),
            notes: _notesController.text.trim(),
            durationMinutes: _durationMinutes,
            learnedDate: _selectedDate,
          );

      if (mounted) {
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _errorMessage = e.toString().replaceFirst('Exception: ', '');
        });
      }
    }
  }

  Future<void> _addNewTopic() async {
    final newTopic = await CreateTopicDialog.show(context);
    if (newTopic != null && mounted) {
      setState(() {
        _selectedTopic = newTopic;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final mediaQuery = MediaQuery.of(context);
    final topicsAsync = ref.watch(topicsProvider);

    final today = DateTime.now();
    final yesterday = today.subtract(const Duration(days: 1));
    final isTodaySelected = _isSameDay(_selectedDate, today);

    return Container(
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
        border: Border.all(color: theme.colorScheme.outline),
      ),
      padding: EdgeInsets.only(
        top: 20,
        left: 20,
        right: 20,
        bottom: mediaQuery.viewInsets.bottom + 20,
      ),
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: mediaQuery.size.height * 0.88,
          maxWidth: 600,
        ),
        child: Form(
          key: _formKey,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Header with title and close
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 32,
                          height: 32,
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Icon(
                            Icons.edit_calendar_rounded,
                            size: 18,
                            color: theme.colorScheme.primary,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Text(
                          'Log Learning',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.2,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, size: 20),
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ],
                ),
                const SizedBox(height: 16),

                // Error alert
                if (_errorMessage != null) ...[
                  Container(
                    padding: const EdgeInsets.all(10),
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.error.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(
                        color: theme.colorScheme.error.withValues(alpha: 0.3),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.error_outline,
                          size: 16,
                          color: theme.colorScheme.error,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _errorMessage!,
                            style: TextStyle(
                              color: theme.colorScheme.error,
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                // 1. Date Toggle (Today vs Yesterday)
                Text(
                  'Date',
                  style: theme.textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 6),
                SegmentedButton<bool>(
                  segments: [
                    ButtonSegment<bool>(
                      value: true,
                      label: Text('Today (${DateFormat('MMM d').format(today)})'),
                      icon: const Icon(Icons.today, size: 16),
                    ),
                    ButtonSegment<bool>(
                      value: false,
                      label: Text('Yesterday (${DateFormat('MMM d').format(yesterday)})'),
                      icon: const Icon(Icons.history, size: 16),
                    ),
                  ],
                  selected: {isTodaySelected},
                  onSelectionChanged: (Set<bool> selected) {
                    setState(() {
                      if (selected.first) {
                        _selectedDate = today;
                      } else {
                        _selectedDate = yesterday;
                      }
                    });
                  },
                ),
                const SizedBox(height: 16),

                // 2. Topic Selector
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Topic',
                      style: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    TextButton.icon(
                      onPressed: _addNewTopic,
                      icon: const Icon(Icons.add, size: 14),
                      label: const Text('New Topic'),
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.zero,
                        visualDensity: VisualDensity.compact,
                        textStyle: const TextStyle(fontSize: 12),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                topicsAsync.when(
                  loading: () => const Center(
                    child: Padding(
                      padding: EdgeInsets.all(12),
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                  ),
                  error: (err, _) => Text(
                    'Failed to load topics: $err',
                    style: TextStyle(color: theme.colorScheme.error, fontSize: 12),
                  ),
                  data: (topics) {
                    if (topics.isEmpty) {
                      return OutlinedButton.icon(
                        onPressed: _addNewTopic,
                        icon: const Icon(Icons.add, size: 16),
                        label: const Text('Create your first topic (e.g. Flutter, Go, AI)'),
                      );
                    }

                    // Auto-select first if not yet selected
                    if (_selectedTopic == null && topics.isNotEmpty) {
                      _selectedTopic = topics.first;
                    }

                    return Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: topics.map((t) {
                        final isSelected = _selectedTopic?.id == t.id;
                        return TopicBadge(
                          topic: t,
                          isSelected: isSelected,
                          onTap: () {
                            setState(() {
                              _selectedTopic = t;
                            });
                          },
                        );
                      }).toList(),
                    );
                  },
                ),
                const SizedBox(height: 16),

                // 3. Title
                Text(
                  'What did you learn / build?',
                  style: theme.textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _titleController,
                  maxLength: 160,
                  decoration: const InputDecoration(
                    hintText: 'e.g. Implemented JWT auth flow with refresh tokens',
                    counterText: '',
                  ),
                  validator: (val) {
                    if (val == null || val.trim().isEmpty) {
                      return 'Please enter what you learned';
                    }
                    if (val.trim().length > 160) {
                      return 'Title cannot exceed 160 characters';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 16),

                // 4. Duration
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Duration',
                      style: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(
                      '$_durationMinutes mins',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: theme.colorScheme.primary,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _durationPresets.map((preset) {
                    final isSelected = _durationMinutes == preset;
                    return ChoiceChip(
                      label: Text('${preset}m'),
                      selected: isSelected,
                      onSelected: (selected) {
                        if (selected) {
                          setState(() {
                            _durationMinutes = preset;
                            _durationController.text = preset.toString();
                          });
                        }
                      },
                    );
                  }).toList(),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: Slider(
                        value: _durationMinutes.toDouble().clamp(5, 360),
                        min: 5,
                        max: 360,
                        divisions: 71,
                        label: '$_durationMinutes mins',
                        onChanged: (val) {
                          setState(() {
                            _durationMinutes = val.round();
                            _durationController.text = _durationMinutes.toString();
                          });
                        },
                      ),
                    ),
                    SizedBox(
                      width: 70,
                      child: TextFormField(
                        controller: _durationController,
                        keyboardType: TextInputType.number,
                        textAlign: TextAlign.center,
                        decoration: const InputDecoration(
                          suffixText: 'm',
                          contentPadding: EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                        ),
                        onChanged: (val) {
                          final parsed = int.tryParse(val);
                          if (parsed != null && parsed >= 0) {
                            setState(() {
                              _durationMinutes = parsed;
                            });
                          }
                        },
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),

                // 5. Notes
                Text(
                  'Notes / Reflection (Optional)',
                  style: theme.textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _notesController,
                  maxLines: 4,
                  decoration: const InputDecoration(
                    hintText: 'Key insights, takeaways, bugs solved, or links...',
                    alignLabelWithHint: true,
                  ),
                ),
                const SizedBox(height: 24),

                // Submit button
                ElevatedButton(
                  onPressed: _isLoading ? null : _submit,
                  child: _isLoading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Save Learning Log'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

