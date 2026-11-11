import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:mobile_app/core/theme.dart';
import 'package:mobile_app/features/daily_logs/domain/models/dashboard_data.dart';

class GithubHeatmapGrid extends StatefulWidget {
  final List<HeatmapDay> heatmap;
  final String? selectedDate;
  final ValueChanged<String?>? onDateSelected;
  final DateTime? referenceDate;

  const GithubHeatmapGrid({
    super.key,
    required this.heatmap,
    this.selectedDate,
    this.onDateSelected,
    this.referenceDate,
  });

  /// Calculates the discrete green intensity level (0..4) based on public posts count
  /// 0: 0 public posts
  /// 1: 1 public post
  /// 2: 2-3 public posts
  /// 3: 4-5 public posts
  /// 4: 6+ public posts
  static int getIntensityLevel(int count) {
    if (count <= 0) return 0;
    if (count == 1) return 1;
    if (count <= 3) return 2;
    if (count <= 5) return 3;
    return 4;
  }

  @override
  State<GithubHeatmapGrid> createState() => _GithubHeatmapGridState();
}

class _GithubHeatmapGridState extends State<GithubHeatmapGrid> {
  late final ScrollController _scrollController;
  String? _hoveredDate;
  int? _hoveredCount;

  @override
  void initState() {
    super.initState();
    _scrollController = ScrollController();
    // Auto-scroll to the end (most recent dates) after initial layout
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 350),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  /// Calculates the discrete green intensity level (0..4) based on public posts count
  /// 0: 0 public posts
  /// 1: 1 public post
  /// 2: 2-3 public posts
  /// 3: 4-5 public posts
  /// 4: 6+ public posts
  static int getIntensityLevel(int count) {
    if (count <= 0) return 0;
    if (count == 1) return 1;
    if (count <= 3) return 2;
    if (count <= 5) return 3;
    return 4;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    // Index the incoming heatmap data by date string YYYY-MM-DD
    final Map<String, HeatmapDay> dayMap = {
      for (final item in widget.heatmap) item.date: item,
    };

    // Reference today or target date
    final today = widget.referenceDate ?? DateTime.now();
    final normalizedToday = DateTime(today.year, today.month, today.day);

    // GitHub's standard grid has 7 rows (Sunday to Saturday) and 52 weeks.
    // Sunday = 0, Monday = 1, ..., Saturday = 6
    final int todayDayOfWeek = normalizedToday.weekday % 7; // Sunday is 0, Sat is 6

    // End of grid is the Saturday of current week (or today)
    final gridEndDate = normalizedToday.add(Duration(days: 6 - todayDayOfWeek));
    // 52 weeks = 52 * 7 = 364 days. Start date is 52 weeks before gridEndDate + 1 day
    final gridStartDate = gridEndDate.subtract(const Duration(days: (52 * 7) - 1));

    // Build the 52-week columns
    const double cellSize = 12.0;
    const double cellSpacing = 3.0;
    const double dayLabelWidth = 28.0;

    // Generate week columns: List of List<DateTime> of length 52
    final List<List<DateTime>> weeks = [];
    DateTime currentCursor = gridStartDate;
    for (int w = 0; w < 52; w++) {
      final List<DateTime> weekDays = [];
      for (int d = 0; d < 7; d++) {
        weekDays.add(currentCursor);
        currentCursor = currentCursor.add(const Duration(days: 1));
      }
      weeks.add(weekDays);
    }

    // Determine month labels across the 52 weeks
    final List<Widget> monthLabelWidgets = [];
    int lastMonth = -1;
    for (int w = 0; w < weeks.length; w++) {
      final firstDayOfWeek = weeks[w].first;
      // If the month changes in this week, or at w == 0
      if (firstDayOfWeek.month != lastMonth) {
        lastMonth = firstDayOfWeek.month;
        monthLabelWidgets.add(
          Positioned(
            left: w * (cellSize + cellSpacing),
            top: 0,
            child: Text(
              DateFormat('MMM').format(firstDayOfWeek),
              style: TextStyle(
                fontSize: 10,
                color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        );
      }
    }

    final totalGridWidth = weeks.length * (cellSize + cellSpacing);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header: Title & Total Count / Selected date summary
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.grid_view_rounded,
                      size: 16,
                      color: AppColors.darkGreen,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Public Contribution Heatmap',
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
                if (widget.selectedDate != null)
                  TextButton.icon(
                    style: TextButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                    ),
                    onPressed: () => widget.onDateSelected?.call(null),
                    icon: const Icon(Icons.clear_rounded, size: 14),
                    label: const Text('Clear Date Filter', style: TextStyle(fontSize: 12)),
                  ),
              ],
            ),
            const SizedBox(height: 12),

            // Horizontally scrollable 52-week x 7-day grid
            SingleChildScrollView(
              controller: _scrollController,
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Day of week labels (Sun, Mon, Tue, Wed, Thu, Fri, Sat)
                    // GitHub typically shows Mon, Wed, Fri
                    Container(
                      width: dayLabelWidth,
                      margin: const EdgeInsets.only(top: 20), // offset for month header
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _buildDayLabel('', cellSize, cellSpacing), // Sun
                          _buildDayLabel('Mon', cellSize, cellSpacing), // Mon
                          _buildDayLabel('', cellSize, cellSpacing), // Tue
                          _buildDayLabel('Wed', cellSize, cellSpacing), // Wed
                          _buildDayLabel('', cellSize, cellSpacing), // Thu
                          _buildDayLabel('Fri', cellSize, cellSpacing), // Fri
                          _buildDayLabel('', cellSize, cellSpacing), // Sat
                        ],
                      ),
                    ),

                    // Month header and Week columns
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Month header row
                        SizedBox(
                          height: 18,
                          width: totalGridWidth,
                          child: Stack(children: monthLabelWidgets),
                        ),
                        const SizedBox(height: 2),

                        // The 52 week columns
                        Row(
                          children: weeks.map((week) {
                            return Padding(
                              padding: const EdgeInsets.only(right: cellSpacing),
                              child: Column(
                                children: week.map((date) {
                                  final dateStr = DateFormat('yyyy-MM-dd').format(date);
                                  final isFuture = date.isAfter(normalizedToday);
                                  final heatmapItem = dayMap[dateStr];
                                  final count = heatmapItem?.count ?? 0;
                                  final level = isFuture
                                      ? 0
                                      : (heatmapItem?.level ?? getIntensityLevel(count));
                                  final isSelected = widget.selectedDate == dateStr;

                                  final cellColor = isFuture
                                      ? Colors.transparent
                                      : AppColors.getHeatmapColor(level, isDark: isDark);

                                  final borderColor = isSelected
                                      ? (isDark ? AppColors.darkAccent : AppColors.lightAccent)
                                      : (isFuture
                                          ? Colors.transparent
                                          : (isDark
                                              ? AppColors.darkBorder.withValues(alpha: 0.3)
                                              : AppColors.lightBorder.withValues(alpha: 0.4)));

                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: cellSpacing),
                                    child: Tooltip(
                                      message: isFuture
                                          ? ''
                                          : '$dateStr: $count public ${count == 1 ? 'post' : 'posts'}',
                                      waitDuration: const Duration(milliseconds: 300),
                                      child: InkWell(
                                        onTap: isFuture
                                            ? null
                                            : () {
                                                if (isSelected) {
                                                  // Tapping again deselects
                                                  widget.onDateSelected?.call(null);
                                                } else {
                                                  widget.onDateSelected?.call(dateStr);
                                                }
                                              },
                                        onHover: (hovering) {
                                          if (hovering && !isFuture) {
                                            setState(() {
                                              _hoveredDate = dateStr;
                                              _hoveredCount = count;
                                            });
                                          } else if (!hovering && _hoveredDate == dateStr) {
                                            setState(() {
                                              _hoveredDate = null;
                                              _hoveredCount = null;
                                            });
                                          }
                                        },
                                        borderRadius: BorderRadius.circular(2.5),
                                        child: AnimatedContainer(
                                          duration: const Duration(milliseconds: 150),
                                          width: cellSize,
                                          height: cellSize,
                                          decoration: BoxDecoration(
                                            color: cellColor,
                                            borderRadius: BorderRadius.circular(2.5),
                                            border: Border.all(
                                              color: borderColor,
                                              width: isSelected ? 1.8 : 0.8,
                                            ),
                                            boxShadow: isSelected
                                                ? [
                                                    BoxShadow(
                                                      color: (isDark
                                                              ? AppColors.darkAccent
                                                              : AppColors.lightAccent)
                                                          .withValues(alpha: 0.5),
                                                      blurRadius: 4,
                                                      spreadRadius: 0.5,
                                                    ),
                                                  ]
                                                : null,
                                          ),
                                        ),
                                      ),
                                    ),
                                  );
                                }).toList(),
                              ),
                            );
                          }).toList(),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),

            // Footer: Tooltip info & 5 discrete intensity levels legend
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                // Hovered / selected info
                Expanded(
                  child: Text(
                    _hoveredDate != null
                        ? '$_hoveredDate: $_hoveredCount ${_hoveredCount == 1 ? 'public post' : 'public posts'}'
                        : widget.selectedDate != null
                            ? 'Selected: ${widget.selectedDate} (tap to clear)'
                            : 'Tap any square to filter posts by date',
                    style: TextStyle(
                      fontSize: 11.5,
                      color: widget.selectedDate != null
                          ? (isDark ? AppColors.darkAccent : AppColors.lightAccent)
                          : theme.colorScheme.onSurface.withValues(alpha: 0.6),
                      fontWeight: widget.selectedDate != null
                          ? FontWeight.w600
                          : FontWeight.w400,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),

                // 5-level Legend: Less [0][1][2][3][4] More
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Less',
                      style: TextStyle(
                        fontSize: 11,
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                      ),
                    ),
                    const SizedBox(width: 4),
                    ...List.generate(5, (index) {
                      final color = AppColors.getHeatmapColor(index, isDark: isDark);
                      final label = switch (index) {
                        0 => '0 posts',
                        1 => '1 post',
                        2 => '2-3 posts',
                        3 => '4-5 posts',
                        _ => '6+ posts',
                      };
                      return Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 1.5),
                        child: Tooltip(
                          message: label,
                          child: Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              color: color,
                              borderRadius: BorderRadius.circular(2),
                              border: Border.all(
                                color: isDark
                                    ? AppColors.darkBorder.withValues(alpha: 0.4)
                                    : AppColors.lightBorder.withValues(alpha: 0.6),
                                width: 0.5,
                              ),
                            ),
                          ),
                        ),
                      );
                    }),
                    const SizedBox(width: 4),
                    Text(
                      'More',
                      style: TextStyle(
                        fontSize: 11,
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDayLabel(String label, double cellSize, double cellSpacing) {
    return Container(
      height: cellSize,
      margin: EdgeInsets.only(bottom: cellSpacing),
      alignment: Alignment.centerLeft,
      child: Text(
        label,
        style: TextStyle(
          fontSize: 9,
          color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.55),
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }
}
