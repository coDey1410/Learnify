import 'package:flutter/material.dart';
import 'package:flutter_markdown/flutter_markdown.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_app/core/constants.dart';
import 'package:mobile_app/core/theme.dart';
import 'package:mobile_app/features/topics/presentation/topics_controller.dart';
import 'package:mobile_app/features/topics/presentation/widgets/topic_badge.dart';
import 'post_editor_controller.dart';

class PostEditorScreen extends ConsumerStatefulWidget {
  final Map<String, dynamic>? initialData;

  const PostEditorScreen({super.key, this.initialData});

  @override
  ConsumerState<PostEditorScreen> createState() => _PostEditorScreenState();
}

class _PostEditorScreenState extends ConsumerState<PostEditorScreen>
    with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _titleController;
  late final TextEditingController _contentController;
  late final TabController _tabController;

  String? _selectedTopicId;
  String? _sourceLogId;
  String? _validationError;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _tabController.addListener(() {
      setState(() {});
    });

    final data = widget.initialData ?? {};
    _sourceLogId = data['source_log_id'] as String?;
    _selectedTopicId = data['topic_id'] as String?;
    _titleController = TextEditingController(text: data['title'] as String? ?? '');
    _contentController = TextEditingController(
      text: (data['notes'] as String?) ?? (data['content_markdown'] as String?) ?? '',
    );
  }

  @override
  void dispose() {
    _tabController.dispose();
    _titleController.dispose();
    _contentController.dispose();
    super.dispose();
  }

  void _insertFormatting(String prefix, String suffix) {
    final text = _contentController.text;
    final selection = _contentController.selection;
    final start = selection.start >= 0 ? selection.start : text.length;
    final end = selection.end >= 0 ? selection.end : text.length;
    final selectedText = text.substring(start, end);
    final replacement = '$prefix$selectedText$suffix';

    final newText = text.replaceRange(start, end, replacement);
    _contentController.value = TextEditingValue(
      text: newText,
      selection: TextSelection(
        baseOffset: start + prefix.length,
        extentOffset: start + prefix.length + selectedText.length,
      ),
    );
  }

  Future<void> _submitPost() async {
    setState(() {
      _validationError = null;
    });

    if (!_formKey.currentState!.validate()) {
      return;
    }

    if (_selectedTopicId == null || _selectedTopicId!.isEmpty) {
      setState(() {
        _validationError = 'Please select a topic for your public post';
      });
      return;
    }

    final post = await ref.read(postEditorControllerProvider.notifier).publishPost(
          topicId: _selectedTopicId!,
          sourceLogId: _sourceLogId,
          title: _titleController.text.trim(),
          contentMarkdown: _contentController.text.trim(),
          isPublished: true,
        );

    if (mounted && post != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Post published successfully!'),
          backgroundColor: AppColors.darkGreen,
        ),
      );
      context.go('/p/${post.slug}');
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final topicsAsync = ref.watch(topicsProvider);
    final editorState = ref.watch(postEditorControllerProvider);
    final isSubmitting = editorState.isLoading;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go(AppConstants.routeDashboard);
            }
          },
        ),
        title: Text(
          _sourceLogId != null ? 'Promote to Public Post' : 'Compose Post',
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(48),
          child: Container(
            decoration: BoxDecoration(
              border: Border(
                bottom: BorderSide(
                  color: isDark ? AppColors.darkBorder : AppColors.lightBorder,
                ),
              ),
            ),
            child: TabBar(
              controller: _tabController,
              labelColor: isDark ? AppColors.darkTextPrimary : AppColors.lightTextPrimary,
              indicatorColor: isDark ? AppColors.darkAccent : AppColors.lightAccent,
              indicatorWeight: 2.5,
              tabs: const [
                Tab(
                  icon: Icon(Icons.edit_note_rounded, size: 18),
                  text: 'Write',
                ),
                Tab(
                  icon: Icon(Icons.visibility_outlined, size: 18),
                  text: 'Preview',
                ),
              ],
            ),
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: ElevatedButton.icon(
              onPressed: isSubmitting ? null : _submitPost,
              icon: isSubmitting
                  ? const SizedBox(
                      width: 14,
                      height: 14,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Icon(Icons.send_rounded, size: 14),
              label: Text(isSubmitting ? 'Publishing...' : 'Publish Post'),
              style: ElevatedButton.styleFrom(
                backgroundColor: isDark ? AppColors.darkGreen : AppColors.lightGreen,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              ),
            ),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 820),
          child: Form(
            key: _formKey,
            child: Column(
              children: [
                // Error message if submission failed
                if (_validationError != null || editorState.hasError)
                  Container(
                    margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.error.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(
                        color: theme.colorScheme.error.withValues(alpha: 0.3),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.error_outline,
                            size: 18, color: theme.colorScheme.error),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _validationError ??
                                editorState.error
                                    .toString()
                                    .replaceFirst('Exception: ', ''),
                            style: TextStyle(
                              color: theme.colorScheme.error,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                Expanded(
                  child: TabBarView(
                    controller: _tabController,
                    children: [
                      // 1. WRITE TAB
                      ListView(
                        padding: const EdgeInsets.all(20),
                        children: [
                          if (_sourceLogId != null)
                            Container(
                              margin: const EdgeInsets.only(bottom: 16),
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 12, vertical: 8),
                              decoration: BoxDecoration(
                                color: (isDark
                                        ? AppColors.darkAccent
                                        : AppColors.lightAccent)
                                    .withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(
                                  color: (isDark
                                          ? AppColors.darkAccent
                                          : AppColors.lightAccent)
                                      .withValues(alpha: 0.25),
                                ),
                              ),
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.auto_awesome,
                                    size: 16,
                                    color: isDark
                                        ? AppColors.darkAccent
                                        : AppColors.lightAccent,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Pre-populated from your private learning log. Refine it into a public post!',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: isDark
                                            ? AppColors.darkAccent
                                            : AppColors.lightAccent,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),

                          // Topic Selector
                          Text(
                            'Select Topic',
                            style: theme.textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          topicsAsync.when(
                            loading: () => const LinearProgressIndicator(),
                            error: (e, _) => Text(
                              'Failed to load topics: $e',
                              style: TextStyle(color: theme.colorScheme.error),
                            ),
                            data: (topics) {
                              if (topics.isEmpty) {
                                return const Text(
                                  'No topics found. Please create a topic on your dashboard first.',
                                  style: TextStyle(fontSize: 13),
                                );
                              }
                              // If no topic selected yet, pick first
                              if (_selectedTopicId == null && topics.isNotEmpty) {
                                _selectedTopicId = topics.first.id;
                              }
                              return Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: topics.map((t) {
                                  final isSelected = _selectedTopicId == t.id;
                                  return TopicBadge(
                                    topic: t,
                                    isSelected: isSelected,
                                    onTap: () {
                                      setState(() {
                                        _selectedTopicId = t.id;
                                      });
                                    },
                                  );
                                }).toList(),
                              );
                            },
                          ),
                          const SizedBox(height: 20),

                          // Post Title
                          Text(
                            'Post Title',
                            style: theme.textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextFormField(
                            controller: _titleController,
                            maxLength: 160,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                            decoration: const InputDecoration(
                              hintText: 'e.g., How I mastered Riverpod 2.0 AsyncNotifier',
                            ),
                            validator: (val) {
                              if (val == null || val.trim().isEmpty) {
                                return 'Please enter a title for the post';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),

                          // Markdown Toolbar
                          Row(
                            children: [
                              Text(
                                'Markdown Content',
                                style: theme.textTheme.labelMedium?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const Spacer(),
                              _buildToolbarButton(
                                icon: Icons.format_bold_rounded,
                                tooltip: 'Bold',
                                onPressed: () => _insertFormatting('**', '**'),
                              ),
                              _buildToolbarButton(
                                icon: Icons.format_italic_rounded,
                                tooltip: 'Italic',
                                onPressed: () => _insertFormatting('_', '_'),
                              ),
                              _buildToolbarButton(
                                icon: Icons.code_rounded,
                                tooltip: 'Code',
                                onPressed: () => _insertFormatting('`', '`'),
                              ),
                              _buildToolbarButton(
                                icon: Icons.format_list_bulleted_rounded,
                                tooltip: 'Bullet List',
                                onPressed: () => _insertFormatting('- ', ''),
                              ),
                              _buildToolbarButton(
                                icon: Icons.format_quote_rounded,
                                tooltip: 'Quote',
                                onPressed: () => _insertFormatting('> ', ''),
                              ),
                              _buildToolbarButton(
                                icon: Icons.link_rounded,
                                tooltip: 'Link',
                                onPressed: () => _insertFormatting('[', '](url)'),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),

                          // Content text field
                          TextFormField(
                            controller: _contentController,
                            maxLines: 16,
                            style: const TextStyle(
                              fontFamily: 'monospace',
                              fontSize: 14,
                              height: 1.5,
                            ),
                            decoration: const InputDecoration(
                              hintText:
                                  '# Introduction\n\nExplain what you learned, write code snippets, and share your takeaways...\n\n```dart\n// Code here\n```',
                              alignLabelWithHint: true,
                            ),
                            validator: (val) {
                              if (val == null || val.trim().isEmpty) {
                                return 'Please provide content for your post';
                              }
                              return null;
                            },
                          ),
                        ],
                      ),

                      // 2. LIVE PREVIEW TAB
                      ListView(
                        padding: const EdgeInsets.all(24),
                        children: [
                          if (_titleController.text.trim().isNotEmpty) ...[
                            Text(
                              _titleController.text.trim(),
                              style: theme.textTheme.headlineMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.5,
                              ),
                            ),
                            const SizedBox(height: 12),
                            const Divider(),
                            const SizedBox(height: 16),
                          ],
                          if (_contentController.text.trim().isEmpty)
                            Center(
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 40),
                                child: Text(
                                  'Nothing to preview yet. Switch back to the Write tab and write Markdown.',
                                  style: TextStyle(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.5),
                                    fontStyle: FontStyle.italic,
                                  ),
                                ),
                              ),
                            )
                          else
                            MarkdownBody(
                              data: _contentController.text,
                              selectable: true,
                              styleSheet: MarkdownStyleSheet.fromTheme(theme).copyWith(
                                p: TextStyle(
                                  fontSize: 15,
                                  height: 1.6,
                                  color: theme.colorScheme.onSurface,
                                ),
                                h1: TextStyle(
                                  fontSize: 24,
                                  fontWeight: FontWeight.w800,
                                  color: theme.colorScheme.onSurface,
                                  letterSpacing: -0.4,
                                ),
                                h2: TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w700,
                                  color: theme.colorScheme.onSurface,
                                  letterSpacing: -0.3,
                                ),
                                code: TextStyle(
                                  backgroundColor: isDark
                                      ? AppColors.darkSurfaceSubtle
                                      : AppColors.lightSurfaceSubtle,
                                  fontFamily: 'monospace',
                                  fontSize: 13.5,
                                ),
                                codeblockDecoration: BoxDecoration(
                                  color: isDark
                                      ? AppColors.darkSurfaceSubtle
                                      : AppColors.lightSurfaceSubtle,
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(
                                    color: isDark
                                        ? AppColors.darkBorder
                                        : AppColors.lightBorder,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildToolbarButton({
    required IconData icon,
    required String tooltip,
    required VoidCallback onPressed,
  }) {
    return IconButton(
      icon: Icon(icon, size: 16),
      tooltip: tooltip,
      visualDensity: VisualDensity.compact,
      padding: const EdgeInsets.all(4),
      constraints: const BoxConstraints(),
      onPressed: onPressed,
    );
  }
}

