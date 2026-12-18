import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import 'pdfjs-dist/web/pdf_viewer.css';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Highlighter,
  Info,
  Maximize2,
  Minimize2,
  PanelLeft,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnnotationToolSidebar } from '@/components/reader/AnnotationToolSidebar';
import { HIGHLIGHT_SWATCH_STYLES } from '@/components/reader/highlightColors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import {
  EMPTY_PAGE_ANNOTATIONS,
  hexToRgba,
  loadPageAnnotations,
  savePageAnnotations,
  type AreaHighlight,
  type DrawPoint,
  type DrawStroke,
  type PageAnnotationData,
  type PageAnnotationTool,
  type TextAnnotation,
} from '@/lib/pageAnnotations';
import { HIGHLIGHT_COLORS } from '@/lib/validation';
import type { HighlightColor, HighlightRect, StudyBookmark, StudyHighlight } from '@/types/domain';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type ZoomMode = 'fit-width' | 'fit-page' | 'custom';

interface PdfStudyViewerProps {
  resourceId: string;
  fileUrl: string;
  currentPage: number;
  onPageChange: (page: number) => void;
  highlights: StudyHighlight[];
  selectedHighlightId: string | null;
  onSelectHighlight: (id: string | null) => void;
  canAnnotate: boolean;
  currentBookmark?: StudyBookmark | null;
  onSaveBookmark?: (pageNumber: number, title?: string | null) => Promise<void>;
  onRemoveBookmark?: (bookmarkId: string) => Promise<void>;
  onCreateHighlight: (payload: {
    pageNumber: number;
    selectedText: string;
    annotationNote?: string;
    color: HighlightColor;
    rects: HighlightRect[];
  }) => Promise<void>;
  onDownload: () => void;
}

interface LazyThumbnailProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  isActive: boolean;
  onSelect: (page: number) => void;
}

function LazyPdfThumbnail({
  pdfDoc,
  pageNumber,
  isActive,
  onSelect,
}: LazyThumbnailProps) {
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '140px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function drawThumb() {
      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled || !canvasRef.current) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const targetScale = 120 / baseViewport.width;
      const viewport = page.getViewport({ scale: targetScale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      renderTask = page.render({ canvasContext: ctx, canvas, viewport });
      await renderTask.promise.catch(() => {});
    }

    void drawThumb();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, visible]);

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={() => onSelect(pageNumber)}
      aria-current={isActive ? 'page' : undefined}
      className={`flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border p-2 transition-colors cursor-pointer ${
        isActive
          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)]'
      }`}
    >
      <div className="flex min-h-24 w-full items-center justify-center overflow-hidden rounded-[var(--radius-xs)] bg-white">
        <canvas ref={canvasRef} className="max-w-full h-auto block" />
      </div>
      <span className="text-xs font-medium text-[var(--text-primary)]">{pageNumber}</span>
    </button>
  );
}

export function PdfStudyViewer({
  resourceId,
  fileUrl,
  currentPage,
  onPageChange,
  highlights,
  selectedHighlightId,
  onSelectHighlight,
  canAnnotate,
  currentBookmark,
  onSaveBookmark,
  onRemoveBookmark,
  onCreateHighlight,
  onDownload,
}: PdfStudyViewerProps) {
  const { t } = useLanguage();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewportBoxRef = useRef<HTMLDivElement | null>(null);
  const pageWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [docLoading, setDocLoading] = useState(true);
  const [docError, setDocError] = useState<string | null>(null);

  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit-width');
  const [customScale, setCustomScale] = useState(1.15);
  const [effectiveScale, setEffectiveScale] = useState(1.15);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 640 });

  const [showThumbnails, setShowThumbnails] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isScannedPage, setIsScannedPage] = useState(false);

  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [searchingPdf, setSearchingPdf] = useState(false);
  const [searchMatches, setSearchMatches] = useState<number[]>([]);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const pageTextCacheRef = useRef<Map<number, string>>(new Map());

  // Selection popover state
  const [pendingSelection, setPendingSelection] = useState<{
    text: string;
    rects: HighlightRect[];
  } | null>(null);
  const [hlColor, setHlColor] = useState<HighlightColor>('butter');
  const [hlNote, setHlNote] = useState('');
  const [savingHl, setSavingHl] = useState(false);

  // Bookmark bar state
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [bookmarkTitleDraft, setBookmarkTitleDraft] = useState('');
  const [savingBookmark, setSavingBookmark] = useState(false);

  // Page annotation tool state (draw, area highlight, on-page text, eraser)
  const [activeTool, setActiveTool] = useState<PageAnnotationTool>('select');
  const [toolColor, setToolColor] = useState('#3858d6');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [pageAnn, setPageAnn] = useState<PageAnnotationData>(EMPTY_PAGE_ANNOTATIONS);
  const [undoStack, setUndoStack] = useState<PageAnnotationData[]>([]);
  const [draftStroke, setDraftStroke] = useState<DrawStroke | null>(null);
  const [draftBox, setDraftBox] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  const [pageInput, setPageInput] = useState(String(currentPage));

  useEffect(() => {
    setPageInput(String(currentPage));
    setBookmarkOpen(false);
    setDraftStroke(null);
    setDraftBox(null);
    setEditingTextId(null);
    setUndoStack([]);
    setPageAnn(loadPageAnnotations(resourceId, currentPage));
  }, [resourceId, currentPage]);

  const commitPageAnn = useCallback(
    (next: PageAnnotationData) => {
      setUndoStack((prev) => [...prev.slice(-19), pageAnn]);
      setPageAnn(next);
      savePageAnnotations(resourceId, currentPage, next);
    },
    [pageAnn, resourceId, currentPage],
  );

  const handleUndoAnnotation = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setPageAnn(previous);
    savePageAnnotations(resourceId, currentPage, previous);
  };

  const handleClearPageAnnotations = () => {
    commitPageAnn(EMPTY_PAGE_ANNOTATIONS);
  };

  const getNormalizedPoint = (clientX: number, clientY: number): DrawPoint | null => {
    const wrapper = pageWrapperRef.current;
    if (!wrapper) return null;
    const rect = wrapper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool === 'select' || activeTool === 'eraser') return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (activeTool === 'text') {
      e.preventDefault();
      e.stopPropagation();
      const newText: TextAnnotation = {
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        color: toolColor,
        x: pt.x,
        y: pt.y,
        text: '',
      };
      commitPageAnn({ ...pageAnn, texts: [...pageAnn.texts, newText] });
      setEditingTextId(newText.id);
      return;
    }

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    if (activeTool === 'pen') {
      setDraftStroke({
        id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        color: toolColor,
        width: strokeWidth,
        points: [pt],
      });
    } else if (activeTool === 'highlight') {
      setDraftBox({
        startX: pt.x,
        startY: pt.y,
        currentX: pt.x,
        currentY: pt.y,
      });
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftStroke && !draftBox) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (draftStroke) {
      setDraftStroke((prev) =>
        prev ? { ...prev, points: [...prev.points, pt] } : null,
      );
    } else if (draftBox) {
      setDraftBox((prev) =>
        prev ? { ...prev, currentX: pt.x, currentY: pt.y } : null,
      );
    }
  };

  const handleOverlayPointerUp = () => {
    if (draftStroke) {
      if (draftStroke.points.length >= 2) {
        commitPageAnn({ ...pageAnn, strokes: [...pageAnn.strokes, draftStroke] });
      }
      setDraftStroke(null);
    } else if (draftBox) {
      const x = Math.min(draftBox.startX, draftBox.currentX);
      const y = Math.min(draftBox.startY, draftBox.currentY);
      const width = Math.abs(draftBox.currentX - draftBox.startX);
      const height = Math.abs(draftBox.currentY - draftBox.startY);
      if (width > 0.01 && height > 0.008) {
        const newBox: AreaHighlight = {
          id: `box_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          color: toolColor,
          x,
          y,
          width,
          height,
        };
        commitPageAnn({ ...pageAnn, boxes: [...pageAnn.boxes, newBox] });
      }
      setDraftBox(null);
    }
  };

  // Observe viewer container size for fit-width / fit-page (re-binds when pdfDoc mounts!)
  useEffect(() => {
    const el = viewportBoxRef.current;
    if (!el) return;

    const updateSize = () => {
      const nextW = el.clientWidth;
      const nextH = el.clientHeight;
      if (nextW > 0 && nextH > 0) {
        setContainerSize((prev) =>
          Math.abs(prev.width - nextW) > 1 || Math.abs(prev.height - nextH) > 1
            ? { width: nextW, height: nextH }
            : prev,
        );
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfDoc, showThumbnails, isFullscreen]);

  // Load PDF document once per signed URL
  useEffect(() => {
    let cancelled = false;
    setDocLoading(true);
    setDocError(null);
    pageTextCacheRef.current.clear();

    const loadingTask = pdfjsLib.getDocument({
      url: fileUrl,
      withCredentials: false,
    });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          void doc.cleanup();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        if (currentPage > doc.numPages) {
          onPageChange(1);
        }
        setDocLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setDocError(err instanceof Error ? err.message : t.reader.loadErrorTitle);
        setDocLoading(false);
      });

    return () => {
      cancelled = true;
      void loadingTask.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileUrl]);

  // Render active page canvas + text layer
  useEffect(() => {
    if (!pdfDoc || currentPage < 1 || currentPage > pdfDoc.numPages) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;
    let textLayerInstance: pdfjsLib.TextLayer | null = null;

    async function renderPage() {
      const page = await pdfDoc!.getPage(currentPage);
      if (cancelled) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const liveBox = viewportBoxRef.current;
      const measuredW = liveBox?.clientWidth || containerSize.width;
      const measuredH = liveBox?.clientHeight || containerSize.height;
      const availableW = Math.max(240, measuredW - 32);
      const availableH = Math.max(260, measuredH - 24);

      let targetScale = customScale;
      if (zoomMode === 'fit-width') {
        targetScale = Math.min(3.0, Math.max(0.5, availableW / baseViewport.width));
      } else if (zoomMode === 'fit-page') {
        const wScale = availableW / baseViewport.width;
        const hScale = availableH / baseViewport.height;
        targetScale = Math.min(3.0, Math.max(0.4, Math.min(wScale, hScale)));
      }

      setEffectiveScale(targetScale);
      const viewport = page.getViewport({ scale: targetScale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const wrapper = pageWrapperRef.current;
      const canvas = canvasRef.current;
      const textLayerEl = textLayerRef.current;
      if (!wrapper || !canvas || !textLayerEl) return;

      wrapper.style.width = `${viewport.width}px`;
      wrapper.style.height = `${viewport.height}px`;
      wrapper.style.setProperty('--scale-factor', String(viewport.scale));
      wrapper.style.setProperty('--user-unit', '1');
      wrapper.style.setProperty('--total-scale-factor', String(viewport.scale));
      wrapper.style.setProperty('--scale-round-x', '1px');
      wrapper.style.setProperty('--scale-round-y', '1px');

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderTask = page.render({
        canvasContext: ctx,
        canvas,
        viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });

      const [_, textContent] = await Promise.all([
        renderTask.promise,
        page.getTextContent(),
      ]);

      if (cancelled) return;

      const hasSelectableText = textContent.items.some(
        (item) => 'str' in item && item.str.trim().length > 0,
      );
      setIsScannedPage(!hasSelectableText);

      // Cache lowercase text for instant repeat searches
      const joinedText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .toLowerCase();
      pageTextCacheRef.current.set(currentPage, joinedText);

      textLayerEl.innerHTML = '';
      textLayerInstance = new pdfjsLib.TextLayer({
        textContentSource: textContent,
        container: textLayerEl,
        viewport,
      });
      await textLayerInstance.render();
    }

    setPendingSelection(null);
    void renderPage().catch(() => {
      // Render cancellations happen cleanly on rapid page/zoom changes
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
      textLayerInstance?.cancel();
    };
  }, [pdfDoc, currentPage, zoomMode, customScale, containerSize]);

  // Capture text selection inside the PDF text layer
  const handleTextLayerMouseUp = useCallback(() => {
    if (!canAnnotate) return;
    const selection = window.getSelection();
    const wrapper = pageWrapperRef.current;
    if (!selection || selection.isCollapsed || !wrapper) {
      return;
    }

    const text = selection.toString().trim();
    if (!text) return;

    const range = selection.getRangeAt(0);
    if (!wrapper.contains(range.commonAncestorContainer)) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    if (wrapperRect.width <= 0 || wrapperRect.height <= 0) return;

    const clientRects = Array.from(range.getClientRects())
      .filter((r) => r.width > 2 && r.height > 2)
      .sort((a, b) => (Math.abs(a.top - b.top) < 6 ? a.left - b.left : a.top - b.top));

    // Merge contiguous/overlapping boxes on the same text line to prevent slivers
    const mergedPx: Array<{ left: number; top: number; right: number; bottom: number }> = [];
    for (const r of clientRects) {
      const prev = mergedPx[mergedPx.length - 1];
      if (
        prev &&
        Math.abs(prev.top - r.top) < Math.min(prev.bottom - prev.top, r.height) * 0.6 &&
        r.left <= prev.right + 8
      ) {
        prev.left = Math.min(prev.left, r.left);
        prev.top = Math.min(prev.top, r.top);
        prev.right = Math.max(prev.right, r.right);
        prev.bottom = Math.max(prev.bottom, r.bottom);
      } else {
        mergedPx.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      }
    }

    const normalized: HighlightRect[] = mergedPx.map((r) => ({
      x: Math.max(0, Math.min(1, (r.left - wrapperRect.left) / wrapperRect.width)),
      y: Math.max(0, Math.min(1, (r.top - wrapperRect.top) / wrapperRect.height)),
      width: Math.max(0, Math.min(1, (r.right - r.left) / wrapperRect.width)),
      height: Math.max(0, Math.min(1, (r.bottom - r.top) / wrapperRect.height)),
    }));

    if (normalized.length === 0) return;
    setPendingSelection({ text: text.slice(0, 4000), rects: normalized });
  }, [canAnnotate]);

  const handleSaveHighlight = async () => {
    if (!pendingSelection) return;
    setSavingHl(true);
    try {
      await onCreateHighlight({
        pageNumber: currentPage,
        selectedText: pendingSelection.text,
        annotationNote: hlNote,
        color: hlColor,
        rects: pendingSelection.rects,
      });
      setPendingSelection(null);
      setHlNote('');
      window.getSelection()?.removeAllRanges();
    } finally {
      setSavingHl(false);
    }
  };

  // Search text across PDF pages lazily
  const handleSearchPdf = async () => {
    const q = searchTerm.trim().toLowerCase();
    if (!pdfDoc || !q) {
      setSearchMatches([]);
      return;
    }

    setSearchingPdf(true);
    try {
      const matchedPages: number[] = [];
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        let cached = pageTextCacheRef.current.get(p);
        if (cached === undefined) {
          const page = await pdfDoc.getPage(p);
          const tc = await page.getTextContent();
          cached = tc.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ')
            .toLowerCase();
          pageTextCacheRef.current.set(p, cached);
        }
        if (cached.includes(q)) {
          matchedPages.push(p);
        }
      }

      setSearchMatches(matchedPages);
      setActiveMatchIdx(0);
      if (matchedPages.length > 0) {
        onPageChange(matchedPages[0]);
      }
    } finally {
      setSearchingPdf(false);
    }
  };

  const stepSearchMatch = (delta: number) => {
    if (searchMatches.length === 0) return;
    const nextIdx = (activeMatchIdx + delta + searchMatches.length) % searchMatches.length;
    setActiveMatchIdx(nextIdx);
    onPageChange(searchMatches[nextIdx]);
  };

  const toggleFullscreen = async () => {
    const el = rootRef.current;
    if (!el) return;

    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, idx) => idx + 1),
    [numPages],
  );

  if (docLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-[520px] w-full" />
      </div>
    );
  }

  if (docError || !pdfDoc) {
    return (
      <ErrorState
        title={t.reader.loadErrorTitle}
        description={docError ?? t.subjectDetail.fileMissingOrExpired}
        action={
          <Button variant="primary" onClick={onDownload} leadingIcon={<Download className="h-4 w-4" />}>
            {t.actions.download}
          </Button>
        }
      />
    );
  }

  return (
    <div
      ref={rootRef}
      className="flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]"
    >
      {/* Reader Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant={showThumbnails ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowThumbnails((prev) => !prev)}
            aria-label={t.reader.toggleThumbnails}
            leadingIcon={<PanelLeft className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">{t.reader.toggleThumbnails}</span>
          </Button>

          {/* Page Navigation */}
          <div className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              aria-label={t.reader.prevPage}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number.parseInt(pageInput, 10);
                if (Number.isInteger(parsed) && parsed >= 1 && parsed <= numPages) {
                  onPageChange(parsed);
                } else {
                  setPageInput(String(currentPage));
                }
              }}
              className="flex items-center gap-1 text-xs font-medium"
            >
              <input
                type="text"
                inputMode="numeric"
                aria-label={t.reader.pageOf}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                className="w-10 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1 py-0.5 text-center"
              />
              <span className="text-[var(--text-muted)]">
                {t.reader.of} {numPages}
              </span>
            </form>

            <button
              type="button"
              disabled={currentPage >= numPages}
              onClick={() => onPageChange(Math.min(numPages, currentPage + 1))}
              aria-label={t.reader.nextPage}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              aria-label={t.reader.zoomOut}
              onClick={() => {
                setZoomMode('custom');
                setCustomScale(Math.max(0.5, Number((effectiveScale - 0.15).toFixed(2))));
              }}
              leadingIcon={<ZoomOut className="h-4 w-4" />}
            >
              <span className="sr-only">{t.reader.zoomOut}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-label={t.reader.zoomIn}
              onClick={() => {
                setZoomMode('custom');
                setCustomScale(Math.min(2.4, Number((effectiveScale + 0.15).toFixed(2))));
              }}
              leadingIcon={<ZoomIn className="h-4 w-4" />}
            >
              <span className="sr-only">{t.reader.zoomIn}</span>
            </Button>
            <Button
              variant={zoomMode === 'fit-width' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setZoomMode('fit-width')}
            >
              {t.reader.fitWidth}
            </Button>
            <Button
              variant={zoomMode === 'fit-page' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setZoomMode('fit-page')}
            >
              {t.reader.fitPage}
            </Button>
          </div>
        </div>

        {/* In-PDF Search & Fullscreen / Download */}
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearchPdf();
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.reader.searchInPdfPlaceholder}
                aria-label={t.reader.searchInPdfPlaceholder}
                className="h-9 w-40 sm:w-48 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] ps-8 pe-2.5 text-xs"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" isLoading={searchingPdf}>
              {t.actions.search}
            </Button>
            {searchMatches.length > 0 && (
              <div className="flex items-center gap-1">
                <Badge tone="primary">
                  {activeMatchIdx + 1}/{searchMatches.length} {t.reader.searchMatches}
                </Badge>
                <button
                  type="button"
                  onClick={() => stepSearchMatch(-1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] cursor-pointer"
                  aria-label={t.reader.prevPage}
                >
                  <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepSearchMatch(1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] cursor-pointer"
                  aria-label={t.reader.nextPage}
                >
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            )}
          </form>

          {canAnnotate && onSaveBookmark && (
            <Button
              variant={currentBookmark ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setBookmarkTitleDraft(currentBookmark?.title ?? '');
                setBookmarkOpen((prev) => !prev);
              }}
              aria-label={currentBookmark ? t.reader.bookmarkedPage : t.reader.bookmarkPage}
              leadingIcon={
                currentBookmark ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )
              }
            >
              <span className="hidden lg:inline">
                {currentBookmark ? t.reader.bookmarkedPage : t.reader.bookmarkPage}
              </span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? t.reader.exitFullscreen : t.reader.fullscreen}
            leadingIcon={
              isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )
            }
          >
            <span className="hidden md:inline">
              {isFullscreen ? t.reader.exitFullscreen : t.reader.fullscreen}
            </span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onDownload}
            leadingIcon={<Download className="h-4 w-4" />}
          >
            {t.actions.download}
          </Button>
        </div>
      </div>

      {/* Scanned / Image-Only Page Notice */}
      {isScannedPage && (
        <div className="flex items-start gap-2 border-b border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-2 text-xs text-[var(--status-info-text)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.reader.scannedPageNotice}</span>
        </div>
      )}

      {/* Bookmark Title Bar */}
      {bookmarkOpen && canAnnotate && onSaveBookmark && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSavingBookmark(true);
            void onSaveBookmark(currentPage, bookmarkTitleDraft)
              .then(() => setBookmarkOpen(false))
              .finally(() => setSavingBookmark(false));
          }}
          className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-4 py-2.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <Bookmark className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>
              {t.reader.bookmarkPage} · {t.reader.pageOf} {currentPage}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={bookmarkTitleDraft}
              onChange={(e) => setBookmarkTitleDraft(e.target.value)}
              placeholder={t.reader.bookmarkTitlePlaceholder}
              className="h-8 w-52 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
            />
            <Button type="submit" variant="primary" size="sm" isLoading={savingBookmark}>
              {t.reader.bookmarkSave}
            </Button>
            {currentBookmark && onRemoveBookmark && (
              <Button
                variant="danger"
                size="sm"
                isLoading={savingBookmark}
                onClick={() => {
                  setSavingBookmark(true);
                  void onRemoveBookmark(currentBookmark.id)
                    .then(() => setBookmarkOpen(false))
                    .finally(() => setSavingBookmark(false));
                }}
              >
                {t.reader.bookmarkRemove}
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => setBookmarkOpen(false)}>
              {t.actions.cancel}
            </Button>
          </div>
        </form>
      )}

      {/* Selection Highlight Action Bar */}
      {pendingSelection && canAnnotate && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Highlighter className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {t.reader.highlightSelectionTitle}:
            </span>
            <span className="bh-bidi-auto max-w-xs truncate text-xs text-[var(--text-secondary)]">
              “{pendingSelection.text}”
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5" role="group" aria-label={t.reader.highlightColorLabel}>
              {HIGHLIGHT_COLORS.map((colorKey) => {
                const c = HIGHLIGHT_SWATCH_STYLES[colorKey];
                return (
                  <button
                    key={colorKey}
                    type="button"
                    aria-label={t.reader.colors[colorKey]}
                    onClick={() => setHlColor(colorKey)}
                    className={`h-6 w-6 rounded-full border cursor-pointer ${
                      hlColor === colorKey
                        ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1'
                        : ''
                    }`}
                    style={{ backgroundColor: c.swatch, borderColor: c.border }}
                  />
                );
              })}
            </div>

            <input
              type="text"
              value={hlNote}
              onChange={(e) => setHlNote(e.target.value)}
              placeholder={t.reader.highlightNotePlaceholder}
              className="h-8 w-44 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
            />

            <Button
              variant="primary"
              size="sm"
              isLoading={savingHl}
              onClick={() => void handleSaveHighlight()}
            >
              {t.reader.highlightAction}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingSelection(null)}
            >
              {t.actions.cancel}
            </Button>
          </div>
        </div>
      )}

      {/* Main Document Area + Annotation Tool Sidebar + Optional Thumbnails */}
      <div className="flex flex-col md:flex-row bg-[var(--bg-surface-muted)]">
        <AnnotationToolSidebar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          activeColor={toolColor}
          onColorChange={setToolColor}
          strokeWidth={strokeWidth}
          onStrokeWidthChange={setStrokeWidth}
          canUndo={undoStack.length > 0}
          hasAnnotations={
            pageAnn.strokes.length > 0 ||
            pageAnn.boxes.length > 0 ||
            pageAnn.texts.length > 0
          }
          onUndo={handleUndoAnnotation}
          onClearPage={handleClearPageAnnotations}
        />

        {showThumbnails && (
          <aside className="w-full md:w-36 lg:w-40 shrink-0 overflow-auto border-b md:border-b-0 md:border-e border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-2 max-h-44 md:max-h-[82dvh]">
            <div className="flex flex-row md:flex-col gap-2">
              {pageNumbers.map((pageNum) => (
                <LazyPdfThumbnail
                  key={pageNum}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  isActive={pageNum === currentPage}
                  onSelect={(p) => onPageChange(p)}
                />
              ))}
            </div>
          </aside>
        )}

        <div
          ref={viewportBoxRef}
          className={`flex-1 p-2 sm:p-2.5 flex justify-center items-start max-h-[82dvh] overflow-y-auto ${
            zoomMode === 'custom' ? 'overflow-x-auto' : 'overflow-x-hidden'
          }`}
        >
          {/* Forced dir="ltr" inside PDF page coordinates so textLayer, highlights & drawings align identically in Arabic RTL and English LTR */}
          <div
            ref={pageWrapperRef}
            dir="ltr"
            onMouseUp={activeTool === 'select' ? handleTextLayerMouseUp : undefined}
            onTouchEnd={activeTool === 'select' ? handleTextLayerMouseUp : undefined}
            className="relative bg-white shadow-[var(--shadow-md)] select-text shrink-0"
          >
            <canvas ref={canvasRef} className="block" />

            {/* Saved PDF Text Highlights Overlay Layer */}
            <div className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply">
              {highlights.map((hl) => {
                const style = HIGHLIGHT_SWATCH_STYLES[hl.color];
                const isSelected = selectedHighlightId === hl.id;
                return hl.positionData.rects.map((rect, idx) => (
                  <button
                    key={`${hl.id}-${idx}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectHighlight(hl.id);
                    }}
                    title={hl.annotationNote || hl.selectedText}
                    aria-label={hl.selectedText}
                    className={`pointer-events-auto absolute rounded-[2px] cursor-pointer transition-opacity ${
                      isSelected ? 'ring-2 ring-[var(--accent-primary)]' : ''
                    }`}
                    style={{
                      left: `${rect.x * 100}%`,
                      top: `${rect.y * 100}%`,
                      width: `${rect.width * 100}%`,
                      height: `${rect.height * 100}%`,
                      backgroundColor: style.overlay,
                    }}
                  />
                ));
              })}
            </div>

            {/* PDF.js Text Selection Layer */}
            <div
              ref={textLayerRef}
              className={`textLayer z-20 ${activeTool !== 'select' ? 'pointer-events-none' : ''}`}
            />

            {/* Drawing & Area Highlight SVG Overlay */}
            <svg
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              aria-hidden="true"
              className={`absolute inset-0 z-30 h-full w-full ${
                activeTool === 'eraser' ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              {pageAnn.boxes.map((box) => (
                <rect
                  key={box.id}
                  x={box.x * 1000}
                  y={box.y * 1000}
                  width={box.width * 1000}
                  height={box.height * 1000}
                  rx={4}
                  fill={hexToRgba(box.color, 0.32)}
                  stroke={activeTool === 'eraser' ? '#c93434' : 'transparent'}
                  strokeWidth={activeTool === 'eraser' ? 2 : 0}
                  className={activeTool === 'eraser' ? 'cursor-pointer pointer-events-auto' : ''}
                  onClick={() => {
                    if (activeTool === 'eraser') {
                      commitPageAnn({
                        ...pageAnn,
                        boxes: pageAnn.boxes.filter((b) => b.id !== box.id),
                      });
                    }
                  }}
                />
              ))}

              {draftBox && (
                <rect
                  x={Math.min(draftBox.startX, draftBox.currentX) * 1000}
                  y={Math.min(draftBox.startY, draftBox.currentY) * 1000}
                  width={Math.abs(draftBox.currentX - draftBox.startX) * 1000}
                  height={Math.abs(draftBox.currentY - draftBox.startY) * 1000}
                  rx={4}
                  fill={hexToRgba(toolColor, 0.32)}
                  stroke={toolColor}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
              )}

              {[...pageAnn.strokes, ...(draftStroke ? [draftStroke] : [])].map((stroke) => {
                if (stroke.points.length < 2) return null;
                const d = stroke.points
                  .map(
                    (pt, idx) =>
                      `${idx === 0 ? 'M' : 'L'} ${(pt.x * 1000).toFixed(1)} ${(pt.y * 1000).toFixed(1)}`,
                  )
                  .join(' ');
                return (
                  <path
                    key={stroke.id}
                    d={d}
                    fill="none"
                    stroke={stroke.color}
                    strokeWidth={stroke.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={activeTool === 'eraser' ? 'cursor-pointer pointer-events-stroke' : ''}
                    onClick={() => {
                      if (activeTool === 'eraser') {
                        commitPageAnn({
                          ...pageAnn,
                          strokes: pageAnn.strokes.filter((s) => s.id !== stroke.id),
                        });
                      }
                    }}
                  />
                );
              })}
            </svg>

            {/* On-Page Text Annotations Layer */}
            <div className="pointer-events-none absolute inset-0 z-30">
              {pageAnn.texts.map((item) => {
                const isEditing = editingTextId === item.id;
                return (
                  <div
                    key={item.id}
                    dir="auto"
                    className="pointer-events-auto absolute max-w-[45%]"
                    style={{
                      left: `${item.x * 100}%`,
                      top: `${item.y * 100}%`,
                    }}
                  >
                    {isEditing ? (
                      <textarea
                        autoFocus
                        rows={2}
                        value={item.text}
                        placeholder={t.reader.tools.textPlaceholder}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPageAnn((prev) => ({
                            ...prev,
                            texts: prev.texts.map((tx) =>
                              tx.id === item.id ? { ...tx, text: val } : tx,
                            ),
                          }));
                        }}
                        onBlur={() => {
                          setEditingTextId(null);
                          if (!item.text.trim()) {
                            commitPageAnn({
                              ...pageAnn,
                              texts: pageAnn.texts.filter((tx) => tx.id !== item.id),
                            });
                          } else {
                            savePageAnnotations(resourceId, currentPage, pageAnn);
                          }
                        }}
                        className="min-w-36 rounded-[var(--radius-sm)] border-2 border-[var(--accent-primary)] bg-white/95 px-2 py-1 text-xs font-medium shadow-md outline-none"
                        style={{ color: item.color }}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (activeTool === 'eraser') {
                            commitPageAnn({
                              ...pageAnn,
                              texts: pageAnn.texts.filter((tx) => tx.id !== item.id),
                            });
                          } else {
                            setEditingTextId(item.id);
                          }
                        }}
                        className={`rounded-[var(--radius-xs)] border px-1.5 py-0.5 text-start text-xs font-semibold shadow-xs whitespace-pre-wrap cursor-pointer ${
                          activeTool === 'eraser'
                            ? 'border-[var(--status-danger-solid)] bg-[var(--status-danger-bg)]/80'
                            : 'border-black/10 bg-white/88'
                        }`}
                        style={{ color: item.color }}
                      >
                        {item.text}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Interactive Capture Layer for Pen / Highlight Box / Text Placement */}
            {(activeTool === 'pen' || activeTool === 'highlight' || activeTool === 'text') && (
              <div
                onPointerDown={handleOverlayPointerDown}
                onPointerMove={handleOverlayPointerMove}
                onPointerUp={handleOverlayPointerUp}
                onPointerCancel={handleOverlayPointerUp}
                className={`absolute inset-0 z-40 touch-none ${
                  activeTool === 'text' ? 'cursor-text' : 'cursor-crosshair'
                }`}
              />
            )}
          </div>
        </div>
      </div>

      {/* Subtle status footer explaining local persistence of drawing/on-page tools */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
        <span>{t.reader.tools.savedLocallyNotice}</span>
      </div>
    </div>
  );
}
