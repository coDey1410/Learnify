import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/features/daily_logs/domain/models/dashboard_data.dart';
import 'package:mobile_app/features/profile_heatmap/presentation/widgets/github_heatmap_grid.dart';

void main() {
  group('GithubHeatmapGrid Widget Tests', () {
    testWidgets('renders title, day labels, legend and handles square tap',
        (WidgetTester tester) async {
      String? selectedDate;

      final testHeatmap = [
        const HeatmapDay(date: '2026-11-10', count: 1, level: 1),
        const HeatmapDay(date: '2026-11-11', count: 4, level: 3),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: GithubHeatmapGrid(
              heatmap: testHeatmap,
              selectedDate: selectedDate,
              referenceDate: DateTime(2026, 11, 11),
              onDateSelected: (date) {
                selectedDate = date;
              },
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Check title and labels
      expect(find.text('Public Contribution Heatmap'), findsOneWidget);
      expect(find.text('Mon'), findsOneWidget);
      expect(find.text('Wed'), findsOneWidget);
      expect(find.text('Fri'), findsOneWidget);
      expect(find.text('Less'), findsOneWidget);
      expect(find.text('More'), findsOneWidget);

      // Find the cell for 2026-11-11 via Tooltip and tap it
      final cellTooltip = find.byWidgetPredicate(
        (widget) =>
            widget is Tooltip && (widget.message?.contains('2026-11-11') ?? false),
      );
      expect(cellTooltip, findsOneWidget);

      await tester.tap(cellTooltip);
      await tester.pumpAndSettle();

      expect(selectedDate, equals('2026-11-11'));
    });

    testWidgets('shows clear date filter button when selectedDate is non-null',
        (WidgetTester tester) async {
      String? selectedDate = '2026-11-11';
      bool clearTriggered = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: GithubHeatmapGrid(
              heatmap: const [
                HeatmapDay(date: '2026-11-11', count: 3, level: 2),
              ],
              selectedDate: selectedDate,
              referenceDate: DateTime(2026, 11, 11),
              onDateSelected: (date) {
                if (date == null) {
                  clearTriggered = true;
                }
              },
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      expect(find.text('Clear Date Filter'), findsOneWidget);
      expect(find.textContaining('Selected: 2026-11-11'), findsOneWidget);

      await tester.tap(find.text('Clear Date Filter'));
      await tester.pumpAndSettle();

      expect(clearTriggered, isTrue);
    });
  });
}
