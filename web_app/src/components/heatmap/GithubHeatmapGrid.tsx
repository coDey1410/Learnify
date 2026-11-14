"use client";

import { useMemo, useState } from "react";
import { HeatmapDayItem } from "@/types/api";

interface GithubHeatmapGridProps {
  data: HeatmapDayItem[];
}

export function GithubHeatmapGrid({ data }: GithubHeatmapGridProps) {
  const [hoveredDay, setHoveredDay] = useState<HeatmapDayItem | null>(null);

  // Group into weeks (7 days per column)
  const columns = useMemo(() => {
    if (!data || data.length === 0) return [];
    const cols: HeatmapDayItem[][] = [];
    let currentWeek: HeatmapDayItem[] = [];

    for (let i = 0; i < data.length; i++) {
      currentWeek.push(data[i]);
      if (currentWeek.length === 7) {
        cols.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      cols.push(currentWeek);
    }
    return cols;
  }, [data]);

  const totalActivities = useMemo(() => {
    return (data || []).reduce((acc, d) => acc + (d.count || 0), 0);
  }, [data]);

  const activeDaysCount = useMemo(() => {
    return (data || []).filter((d) => d.count > 0).length;
  }, [data]);

  // Color mapping according to level
  const getCellColor = (level: number) => {
    switch (level) {
      case 1:
        return "bg-emerald-300 dark:bg-emerald-950";
      case 2:
        return "bg-emerald-400 dark:bg-emerald-800";
      case 3:
        return "bg-emerald-500 dark:bg-emerald-600";
      case 4:
        return "bg-emerald-600 dark:bg-emerald-400";
      default:
        return "bg-neutral-200/70 dark:bg-[#1a1a1d]";
    }
  };

  return (
    <div className="w-full">
      {/* Heatmap header with font-mono tooltip / summary */}
      <div className="flex items-center justify-between text-xs font-mono mb-3">
        <span className="text-[#6E6D6A] dark:text-[#8A8A8E]">
          {hoveredDay ? (
            <span className="text-[#111110] dark:text-[#EDEDEC]">
              {hoveredDay.count} {hoveredDay.count === 1 ? "activity" : "activities"} on{" "}
              {hoveredDay.date}
            </span>
          ) : (
            <span>
              {totalActivities} activities across {activeDaysCount} days
            </span>
          )}
        </span>

        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#6E6D6A] dark:text-[#8A8A8E]">
          <span>Less</span>
          <span className="w-[11px] h-[11px] rounded-[2px] bg-neutral-200/70 dark:bg-[#1a1a1d]" />
          <span className="w-[11px] h-[11px] rounded-[2px] bg-emerald-300 dark:bg-emerald-950" />
          <span className="w-[11px] h-[11px] rounded-[2px] bg-emerald-400 dark:bg-emerald-800" />
          <span className="w-[11px] h-[11px] rounded-[2px] bg-emerald-500 dark:bg-emerald-600" />
          <span className="w-[11px] h-[11px] rounded-[2px] bg-emerald-600 dark:bg-emerald-400" />
          <span>More</span>
        </div>
      </div>

      {/* Frameless Heatmap Grid: 11px squares, 2px radius, 3px gap */}
      <div className="overflow-x-auto pb-2 scrollbar-none">
        <div className="inline-flex gap-[3px]">
          {columns.map((week, weekIdx) => (
            <div key={weekIdx} className="flex flex-col gap-[3px]">
              {week.map((day) => (
                <div
                  key={day.date}
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  title={`${day.count} activities on ${day.date}`}
                  className={`w-[11px] h-[11px] rounded-[2px] transition-transform duration-75 hover:scale-125 hover:z-10 cursor-pointer ${getCellColor(
                    day.level
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
