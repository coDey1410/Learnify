import 'package:flutter/material.dart';
import '../../domain/models/topic.dart';

class TopicBadge extends StatelessWidget {
  final Topic topic;
  final bool isSelected;
  final VoidCallback? onTap;
  final bool showCount;

  const TopicBadge({
    super.key,
    required this.topic,
    this.isSelected = false,
    this.onTap,
    this.showCount = false,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final topicColor = topic.color;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: isSelected
              ? topicColor.withValues(alpha: 0.18)
              : theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isSelected
                ? topicColor
                : theme.colorScheme.outline.withValues(alpha: 0.5),
            width: isSelected ? 1.5 : 1,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: topicColor,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 6),
            Text(
              topic.name,
              style: TextStyle(
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                color: isSelected
                    ? theme.colorScheme.onSurface
                    : theme.colorScheme.onSurface.withValues(alpha: 0.8),
              ),
            ),
            if (showCount && topic.totalLogsCount > 0) ...[
              const SizedBox(width: 5),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: topicColor.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '${topic.totalLogsCount}',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    color: topicColor,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

