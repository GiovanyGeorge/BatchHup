import {
  Eraser,
  Highlighter,
  MousePointer2,
  Pen,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import {
  ANNOTATION_COLORS,
  type PageAnnotationTool,
} from '@/lib/pageAnnotations';

interface AnnotationToolSidebarProps {
  activeTool: PageAnnotationTool;
  onToolChange: (tool: PageAnnotationTool) => void;
  activeColor: string;
  onColorChange: (hex: string) => void;
  strokeWidth: number;
  onStrokeWidthChange: (width: number) => void;
  canUndo: boolean;
  hasAnnotations: boolean;
  onUndo: () => void;
  onClearPage: () => void;
}

export function AnnotationToolSidebar({
  activeTool,
  onToolChange,
  activeColor,
  onColorChange,
  strokeWidth,
  onStrokeWidthChange,
  canUndo,
  hasAnnotations,
  onUndo,
  onClearPage,
}: AnnotationToolSidebarProps) {
  const { t } = useLanguage();

  const tools: Array<{
    id: PageAnnotationTool;
    label: string;
    icon: typeof MousePointer2;
  }> = [
    { id: 'select', label: t.reader.tools.select, icon: MousePointer2 },
    { id: 'pen', label: t.reader.tools.pen, icon: Pen },
    { id: 'highlight', label: t.reader.tools.highlightBox, icon: Highlighter },
    { id: 'text', label: t.reader.tools.text, icon: Type },
    { id: 'eraser', label: t.reader.tools.eraser, icon: Eraser },
  ];

  const strokeOptions = [2, 4, 7];

  return (
    <aside
      aria-label={t.reader.tools.sidebarLabel}
      className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 md:w-14 md:flex-col md:flex-nowrap md:justify-start md:border-b-0 md:border-e md:px-1.5 md:py-3"
    >
      {/* Tools */}
      <div className="flex flex-row items-center gap-1 md:flex-col">
        {tools.map(({ id, label, icon: Icon }) => {
          const isActive = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onToolChange(id)}
              title={label}
              aria-label={label}
              aria-pressed={isActive}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border transition-colors cursor-pointer ${
                isActive
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-[var(--shadow-xs)]'
                  : 'border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* Divider */}
      <span
        aria-hidden="true"
        className="hidden h-px w-8 bg-[var(--border-subtle)] md:block"
      />

      {/* Colors */}
      <div
        role="group"
        aria-label={t.reader.tools.color}
        className="flex flex-row items-center gap-1.5 md:flex-col"
      >
        {ANNOTATION_COLORS.map(({ key, hex, label }) => {
          const isSelected = activeColor === hex;
          return (
            <button
              key={key}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={isSelected}
              onClick={() => onColorChange(hex)}
              className={`h-5 w-5 rounded-full border transition-transform cursor-pointer ${
                isSelected
                  ? 'scale-110 ring-2 ring-[var(--accent-primary)] ring-offset-1'
                  : 'border-black/15 hover:scale-105'
              }`}
              style={{ backgroundColor: hex }}
            />
          );
        })}
      </div>

      {/* Stroke width (shown on desktop or when pen is active) */}
      {activeTool === 'pen' && (
        <>
          <span
            aria-hidden="true"
            className="hidden h-px w-8 bg-[var(--border-subtle)] md:block"
          />
          <div
            role="group"
            aria-label={t.reader.tools.strokeWidth}
            className="flex flex-row items-center gap-1 md:flex-col"
          >
            {strokeOptions.map((w) => {
              const selected = strokeWidth === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onStrokeWidthChange(w)}
                  aria-label={`${t.reader.tools.strokeWidth} ${w}`}
                  aria-pressed={selected}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] border cursor-pointer ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-transparent hover:bg-[var(--bg-surface-subtle)]'
                  }`}
                >
                  <span
                    className="rounded-full bg-[var(--text-primary)]"
                    style={{ width: w + 3, height: w + 3 }}
                  />
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Undo & Clear */}
      <div className="flex flex-row items-center gap-1 md:mt-auto md:flex-col md:border-t md:border-[var(--border-subtle)] md:pt-2">
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          title={t.reader.tools.undo}
          aria-label={t.reader.tools.undo}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!hasAnnotations}
          onClick={onClearPage}
          title={t.reader.tools.clearPage}
          aria-label={t.reader.tools.clearPage}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
