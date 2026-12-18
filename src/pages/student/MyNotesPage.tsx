import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookOpenCheck,
  Clock,
  Edit3,
  FileText,
  Highlighter,
  History,
  NotebookPen,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { HIGHLIGHT_SWATCH_STYLES } from '@/components/reader/highlightColors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput, TextField } from '@/components/ui/Input';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import { formatReadableDate } from '@/lib/date';
import { clearLocalReadingProgress } from '@/lib/readingProgress';
import { HIGHLIGHT_COLORS, validateStudyNoteInput, type StudyNoteInput } from '@/lib/validation';
import { useAuth } from '@/services/auth/AuthContext';
import { DataAccessError, publicDataClient, studentStudyClient } from '@/services/data';
import type {
  HighlightColor,
  Resource,
  StudyBookmark,
  StudyHighlight,
  StudyHistoryEntry,
  StudyNote,
  StudyNoteType,
  Subject,
} from '@/types/domain';

type WorkspaceTab = 'recent' | 'external' | 'pageNotes' | 'highlights' | 'bookmarks' | 'history';

type CombinedFeedItem =
  | { kind: 'note'; updatedAt: string; note: StudyNote }
  | { kind: 'highlight'; updatedAt: string; highlight: StudyHighlight };

const emptyNoteForm: StudyNoteInput = {
  subjectId: '',
  resourceId: '',
  pageNumber: null,
  title: '',
  content: '',
  noteType: 'external_note',
};

export function MyNotesPage() {
  const { language, t } = useLanguage();
  const { studentProfile } = useAuth();
  const { showToast } = useToast();

  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [highlights, setHighlights] = useState<StudyHighlight[]>([]);
  const [bookmarks, setBookmarks] = useState<StudyBookmark[]>([]);
  const [historyEntries, setHistoryEntries] = useState<StudyHistoryEntry[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('recent');
  const [searchTerm, setSearchTerm] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [noteTypeFilter, setNoteTypeFilter] = useState<StudyNoteType | ''>('');

  // External / Note modal state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<StudyNote | null>(null);
  const [noteForm, setNoteForm] = useState<StudyNoteInput>(emptyNoteForm);
  const [noteErrors, setNoteErrors] = useState<Record<string, string>>({});
  const [savingNote, setSavingNote] = useState(false);

  // Highlight modal state
  const [editingHighlight, setEditingHighlight] = useState<StudyHighlight | null>(null);
  const [hlColor, setHlColor] = useState<HighlightColor>('butter');
  const [hlNote, setHlNote] = useState('');
  const [savingHl, setSavingHl] = useState(false);

  // Delete / clear dialogs
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: 'note' | 'highlight' | 'bookmark'; id: string } | null
  >(null);
  const [deleting, setDeleting] = useState(false);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [noteRows, highlightRows, bookmarkRows, historyRows, subjectRows, resourceRows] =
        await Promise.all([
          studentStudyClient.listNotes(),
          studentStudyClient.listHighlights(),
          studentStudyClient.listBookmarks(),
          studentStudyClient.listStudyHistory(),
          publicDataClient.listPublishedSubjects(),
          publicDataClient.listAllPublishedResources(),
        ]);
      setNotes(noteRows);
      setHighlights(highlightRows);
      setBookmarks(bookmarkRows);
      setHistoryEntries(historyRows);
      setSubjects(subjectRows);
      setResources(resourceRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const s of subjects) map.set(s.id, s);
    return map;
  }, [subjects]);

  const resourceMap = useMemo(() => {
    const map = new Map<string, Resource>();
    for (const r of resources) map.set(r.id, r);
    return map;
  }, [resources]);

  const getSubjectName = useCallback(
    (subjectId?: string | null): string | null => {
      if (!subjectId) return null;
      const found = subjectMap.get(subjectId);
      return found ? (language === 'ar' ? found.nameAr : found.nameEn) : null;
    },
    [subjectMap, language],
  );

  const getResourceTitle = useCallback(
    (resourceId?: string | null): string | null => {
      if (!resourceId) return null;
      const found = resourceMap.get(resourceId);
      return found ? (language === 'ar' ? found.titleAr : found.titleEn) : null;
    },
    [resourceMap, language],
  );

  const filteredItems = useMemo<CombinedFeedItem[]>(() => {
    if (activeTab === 'bookmarks' || activeTab === 'history') return [];

    const q = searchTerm.trim().toLowerCase();
    const list: CombinedFeedItem[] = [];

    if (activeTab !== 'highlights') {
      for (const note of notes) {
        if (activeTab === 'external' && note.noteType !== 'external_note') continue;
        if (activeTab === 'pageNotes' && note.noteType !== 'page_note') continue;
        if (activeTab === 'recent' && noteTypeFilter && note.noteType !== noteTypeFilter) continue;

        const linkedRes = note.resourceId ? resourceMap.get(note.resourceId) : undefined;
        const effectiveSubjectId = note.subjectId || linkedRes?.subjectId || null;

        if (subjectFilter && effectiveSubjectId !== subjectFilter) continue;
        if (resourceFilter && note.resourceId !== resourceFilter) continue;

        if (q) {
          const matchesText =
            note.title.toLowerCase().includes(q) ||
            note.content.toLowerCase().includes(q) ||
            (getSubjectName(effectiveSubjectId)?.toLowerCase().includes(q) ?? false) ||
            (getResourceTitle(note.resourceId)?.toLowerCase().includes(q) ?? false);
          if (!matchesText) continue;
        }

        list.push({ kind: 'note', updatedAt: note.updatedAt, note });
      }
    }

    if ((activeTab === 'recent' && !noteTypeFilter) || activeTab === 'highlights') {
      for (const hl of highlights) {
        const linkedRes = resourceMap.get(hl.resourceId);
        const effectiveSubjectId = linkedRes?.subjectId ?? null;

        if (subjectFilter && effectiveSubjectId !== subjectFilter) continue;
        if (resourceFilter && hl.resourceId !== resourceFilter) continue;

        if (q) {
          const matchesText =
            hl.selectedText.toLowerCase().includes(q) ||
            (hl.annotationNote?.toLowerCase().includes(q) ?? false) ||
            (getSubjectName(effectiveSubjectId)?.toLowerCase().includes(q) ?? false) ||
            (getResourceTitle(hl.resourceId)?.toLowerCase().includes(q) ?? false);
          if (!matchesText) continue;
        }

        list.push({ kind: 'highlight', updatedAt: hl.updatedAt, highlight: hl });
      }
    }

    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [
    activeTab,
    notes,
    highlights,
    noteTypeFilter,
    subjectFilter,
    resourceFilter,
    searchTerm,
    resourceMap,
    getSubjectName,
    getResourceTitle,
  ]);

  const filteredBookmarks = useMemo(() => {
    if (activeTab !== 'bookmarks') return [];
    const q = searchTerm.trim().toLowerCase();

    return bookmarks.filter((bm) => {
      const linkedRes = resourceMap.get(bm.resourceId);
      const effectiveSubjectId = linkedRes?.subjectId ?? null;
      if (subjectFilter && effectiveSubjectId !== subjectFilter) return false;
      if (resourceFilter && bm.resourceId !== resourceFilter) return false;
      if (!q) return true;
      return (
        (bm.title?.toLowerCase().includes(q) ?? false) ||
        (getSubjectName(effectiveSubjectId)?.toLowerCase().includes(q) ?? false) ||
        (getResourceTitle(bm.resourceId)?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    activeTab,
    bookmarks,
    subjectFilter,
    resourceFilter,
    searchTerm,
    resourceMap,
    getSubjectName,
    getResourceTitle,
  ]);

  const filteredHistory = useMemo(() => {
    if (activeTab !== 'history') return [];
    const q = searchTerm.trim().toLowerCase();

    return historyEntries.filter((entry) => {
      const linkedRes = resourceMap.get(entry.resourceId);
      if (!linkedRes) return false;
      if (subjectFilter && linkedRes.subjectId !== subjectFilter) return false;
      if (resourceFilter && entry.resourceId !== resourceFilter) return false;
      if (!q) return true;
      return (
        (getSubjectName(linkedRes.subjectId)?.toLowerCase().includes(q) ?? false) ||
        (getResourceTitle(entry.resourceId)?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    activeTab,
    historyEntries,
    subjectFilter,
    resourceFilter,
    searchTerm,
    resourceMap,
    getSubjectName,
    getResourceTitle,
  ]);

  const modalResourceOptions = useMemo(() => {
    if (!noteForm.subjectId) return resources;
    return resources.filter((r) => r.subjectId === noteForm.subjectId);
  }, [resources, noteForm.subjectId]);

  const openNewExternalModal = () => {
    setEditingNote(null);
    setNoteForm({
      ...emptyNoteForm,
      subjectId: subjectFilter || '',
      resourceId: resourceFilter || '',
    });
    setNoteErrors({});
    setNoteModalOpen(true);
  };

  const openEditNoteModal = (note: StudyNote) => {
    setEditingNote(note);
    setNoteForm({
      subjectId: note.subjectId ?? '',
      resourceId: note.resourceId ?? '',
      pageNumber: note.pageNumber ?? null,
      title: note.title,
      content: note.content,
      noteType: note.noteType,
    });
    setNoteErrors({});
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!studentProfile) return;

    const validated = validateStudyNoteInput(noteForm);
    if (!validated.ok || !validated.data) {
      setNoteErrors(validated.errors);
      return;
    }

    setSavingNote(true);
    setNoteErrors({});
    try {
      if (editingNote) {
        const updated = await studentStudyClient.updateNote(editingNote.id, validated.data);
        setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      } else {
        const created = await studentStudyClient.createNote(studentProfile.id, validated.data);
        setNotes((prev) => [created, ...prev]);
      }
      setNoteModalOpen(false);
      showToast(t.myNotes.savedExternal, 'success');
    } catch (err) {
      if (err instanceof DataAccessError && err.fieldErrors) {
        setNoteErrors(err.fieldErrors);
      }
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleSaveHighlight = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingHighlight) return;
    setSavingHl(true);
    try {
      const updated = await studentStudyClient.updateHighlight(editingHighlight.id, {
        annotationNote: hlNote,
        color: hlColor,
      });
      setHighlights((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
      setEditingHighlight(null);
      showToast(t.reader.updatedHighlight, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setSavingHl(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'note') {
        await studentStudyClient.deleteNote(deleteTarget.id);
        setNotes((prev) => prev.filter((n) => n.id !== deleteTarget.id));
      } else if (deleteTarget.kind === 'highlight') {
        await studentStudyClient.deleteHighlight(deleteTarget.id);
        setHighlights((prev) => prev.filter((h) => h.id !== deleteTarget.id));
      } else {
        await studentStudyClient.deleteBookmark(deleteTarget.id);
        setBookmarks((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      }
      setDeleteTarget(null);
      showToast(t.myNotes.deletedItem, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleClearHistory = async () => {
    setClearingHistory(true);
    try {
      await studentStudyClient.clearStudyHistory();
      clearLocalReadingProgress();
      setHistoryEntries([]);
      setClearHistoryOpen(false);
      showToast(t.myNotes.historyCleared, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setClearingHistory(false);
    }
  };

  const externalCount = useMemo(
    () => notes.filter((n) => n.noteType === 'external_note').length,
    [notes],
  );

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={t.myNotes.title}
        subtitle={t.myNotes.subtitle}
        actions={
          <Button
            variant="primary"
            onClick={openNewExternalModal}
            leadingIcon={<Plus className="h-4 w-4" />}
          >
            {t.myNotes.newExternalNote}
          </Button>
        }
      />

      {/* Workspace Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: t.myNotes.statsNotes,
            value: notes.length,
            icon: StickyNote,
            tone: 'bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-ink)]',
          },
          {
            label: t.myNotes.statsExternal,
            value: externalCount,
            icon: NotebookPen,
            tone: 'bg-[var(--pastel-sage-bg)] text-[var(--pastel-sage-ink)]',
          },
          {
            label: t.myNotes.statsHighlights,
            value: highlights.length,
            icon: Highlighter,
            tone: 'bg-[var(--pastel-butter-bg)] text-[var(--pastel-butter-ink)]',
          },
          {
            label: t.myNotes.statsBookmarks,
            value: bookmarks.length,
            icon: Bookmark,
            tone: 'bg-[var(--pastel-lavender-bg)] text-[var(--pastel-lavender-ink)]',
          },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)]"
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
              <span className="text-2xl font-bold text-[var(--text-primary)]">{value}</span>
            </div>
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] ${tone}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      {/* Tabs + Search & Filters */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-xs)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['recent', t.myNotes.tabs.recent],
                ['external', t.myNotes.tabs.external],
                ['pageNotes', t.myNotes.tabs.pageNotes],
                ['highlights', t.myNotes.tabs.highlights],
                ['bookmarks', t.myNotes.tabs.bookmarks],
                ['history', t.myNotes.tabs.history],
              ] as Array<[WorkspaceTab, string]>
            ).map(([tabKey, label]) => (
              <Button
                key={tabKey}
                variant={activeTab === tabKey ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setActiveTab(tabKey)}
              >
                {label}
              </Button>
            ))}
          </div>

          {activeTab === 'history' && historyEntries.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setClearHistoryOpen(true)}
              className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
              leadingIcon={<Trash2 className="h-4 w-4" />}
            >
              {t.myNotes.clearHistory}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <SearchInput
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClear={() => setSearchTerm('')}
            placeholder={t.myNotes.searchPlaceholder}
            ariaLabel={t.myNotes.searchPlaceholder}
            clearLabel={t.actions.clear}
          />

          <select
            aria-label={t.search.subjectFilter}
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm"
          >
            <option value="">{t.myNotes.allSubjects}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {language === 'ar' ? s.nameAr : s.nameEn}
              </option>
            ))}
          </select>

          <select
            aria-label={t.myNotes.allResources}
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm"
          >
            <option value="">{t.myNotes.allResources}</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {language === 'ar' ? r.titleAr : r.titleEn}
              </option>
            ))}
          </select>

          <select
            aria-label={t.myNotes.noteTypeFilterLabel}
            value={noteTypeFilter}
            disabled={activeTab !== 'recent'}
            onChange={(e) => setNoteTypeFilter(e.target.value as StudyNoteType | '')}
            className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm disabled:opacity-55"
          >
            <option value="">{t.myNotes.allNoteTypes}</option>
            <option value="external_note">{t.myNotes.tabs.external}</option>
            <option value="page_note">{t.myNotes.tabs.pageNotes}</option>
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-[var(--radius-xl)]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void loadWorkspace()}
        />
      ) : activeTab === 'bookmarks' ? (
        filteredBookmarks.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" aria-hidden="true" />}
            title={t.myNotes.noBookmarksTitle}
            description={t.myNotes.noBookmarksDescription}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredBookmarks.map((bm) => {
              const linkedRes = resourceMap.get(bm.resourceId);
              const subjectName = getSubjectName(linkedRes?.subjectId);
              const resourceTitle = getResourceTitle(bm.resourceId);
              const dateLabel = formatReadableDate(bm.updatedAt, language);

              return (
                <article
                  key={bm.id}
                  className="flex flex-col justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="primary">
                        {t.reader.pageOf} {bm.pageNumber}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'bookmark', id: bm.id })}
                        aria-label={t.reader.bookmarkRemove}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)] break-words">
                      {bm.title || resourceTitle || `${t.reader.pageOf} ${bm.pageNumber}`}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {subjectName ? `${subjectName} · ` : ''}
                      {resourceTitle ?? '—'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                    <span>{dateLabel ?? ''}</span>
                    <Link
                      to={`/resources/${bm.resourceId}?page=${bm.pageNumber}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t.myNotes.openPage} {bm.pageNumber}
                      </span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : activeTab === 'history' ? (
        filteredHistory.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" aria-hidden="true" />}
            title={t.myNotes.noHistoryTitle}
            description={t.myNotes.noHistoryDescription}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredHistory.map((entry) => {
              const linkedRes = resourceMap.get(entry.resourceId);
              const subjectName = getSubjectName(linkedRes?.subjectId);
              const resourceTitle = getResourceTitle(entry.resourceId);
              const dateLabel = formatReadableDate(entry.lastOpenedAt, language);

              return (
                <article
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="primary">
                        {t.reader.pageOf} {entry.lastPage}
                      </Badge>
                      {dateLabel && (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{dateLabel}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="bh-bidi-auto text-base font-semibold text-[var(--text-primary)] break-words">
                      {resourceTitle ?? '—'}
                    </h3>
                    {subjectName && (
                      <p className="text-xs text-[var(--text-muted)]">{subjectName}</p>
                    )}
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    <Link
                      to={`/resources/${entry.resourceId}?page=${entry.lastPage}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {t.myNotes.continueAtPage} {entry.lastPage}
                      </span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<NotebookPen className="h-6 w-6" aria-hidden="true" />}
          title={t.myNotes.emptyTitle}
          description={t.myNotes.emptyDescription}
          action={
            <Button
              variant="primary"
              onClick={openNewExternalModal}
              leadingIcon={<Plus className="h-4 w-4" />}
            >
              {t.myNotes.newExternalNote}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            if (item.kind === 'note') {
              const note = item.note;
              const linkedRes = note.resourceId ? resourceMap.get(note.resourceId) : undefined;
              const subjectName = getSubjectName(note.subjectId || linkedRes?.subjectId);
              const resourceTitle = getResourceTitle(note.resourceId);
              const dateLabel = formatReadableDate(note.updatedAt, language);
              const readerHref = note.resourceId
                ? `/resources/${note.resourceId}${note.pageNumber ? `?page=${note.pageNumber}` : ''}`
                : null;

              return (
                <article
                  key={`note-${note.id}`}
                  className="flex flex-col justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={note.noteType === 'page_note' ? 'primary' : 'success'}>
                          {note.noteType === 'page_note'
                            ? t.myNotes.tabs.pageNotes
                            : t.myNotes.tabs.external}
                        </Badge>
                        {note.pageNumber != null && (
                          <Badge tone="neutral">
                            {t.reader.pageOf} {note.pageNumber}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditNoteModal(note)}
                          aria-label={t.actions.edit}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'note', id: note.id })}
                          aria-label={t.actions.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-[var(--text-primary)] break-words">
                      {note.title}
                    </h3>

                    {note.content && (
                      <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)] line-clamp-4">
                        {note.content}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate">
                        {subjectName || t.myNotes.noSubject}
                        {resourceTitle ? ` · ${resourceTitle}` : ''}
                      </span>
                      {dateLabel && <span className="shrink-0">{dateLabel}</span>}
                    </div>

                    {readerHref && (
                      <Link
                        to={readerHref}
                        className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {note.pageNumber
                            ? `${t.myNotes.openPage} ${note.pageNumber}`
                            : t.myNotes.openInReader}
                        </span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            }

            const hl = item.highlight;
            const linkedRes = resourceMap.get(hl.resourceId);
            const subjectName = getSubjectName(linkedRes?.subjectId);
            const resourceTitle = getResourceTitle(hl.resourceId);
            const swatch = HIGHLIGHT_SWATCH_STYLES[hl.color];
            const dateLabel = formatReadableDate(hl.updatedAt, language);

            return (
              <article
                key={`hl-${hl.id}`}
                className="flex flex-col justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="warning">{t.myNotes.tabs.highlights}</Badge>
                      <Badge tone="neutral">
                        {t.reader.pageOf} {hl.pageNumber}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHighlight(hl);
                          setHlColor(hl.color);
                          setHlNote(hl.annotationNote ?? '');
                        }}
                        aria-label={t.actions.edit}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'highlight', id: hl.id })}
                        aria-label={t.actions.delete}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <blockquote
                    className="bh-bidi-auto rounded-[var(--radius-md)] border-s-4 p-3 text-sm font-medium text-[var(--text-primary)] line-clamp-4"
                    style={{
                      backgroundColor: swatch.overlay,
                      borderInlineStartColor: swatch.border,
                    }}
                  >
                    “{hl.selectedText}”
                  </blockquote>

                  {hl.annotationNote && (
                    <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                      {hl.annotationNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 truncate">
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {subjectName ? `${subjectName} · ` : ''}
                        {resourceTitle ?? '—'}
                      </span>
                    </span>
                    {dateLabel && <span className="shrink-0">{dateLabel}</span>}
                  </div>

                  <Link
                    to={`/resources/${hl.resourceId}?page=${hl.pageNumber}`}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {t.myNotes.openPage} {hl.pageNumber}
                    </span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Note Modal */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title={
          editingNote ? t.myNotes.editExternalNote : t.myNotes.newExternalNote
        }
        className="max-w-xl max-h-[90dvh] overflow-y-auto"
      >
        <form onSubmit={(e) => void handleSaveNote(e)} className="flex flex-col gap-4">
          <TextField
            label={t.myNotes.noteTitleLabel}
            value={noteForm.title}
            onChange={(e) => setNoteForm((p) => ({ ...p, title: e.target.value }))}
            error={noteErrors.title}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-primary)]">
              {t.myNotes.noteContentLabel}
            </label>
            <textarea
              rows={5}
              value={noteForm.content}
              onChange={(e) => setNoteForm((p) => ({ ...p, content: e.target.value }))}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm"
            />
            {noteErrors.content && (
              <p role="alert" className="text-xs text-[var(--status-danger-text)]">
                {noteErrors.content}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">
                {t.myNotes.subjectOptional}
              </label>
              <select
                value={noteForm.subjectId ?? ''}
                onChange={(e) =>
                  setNoteForm((p) => ({
                    ...p,
                    subjectId: e.target.value,
                    resourceId: '',
                  }))
                }
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
              >
                <option value="">{t.myNotes.noSubject}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {language === 'ar' ? s.nameAr : s.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">
                {t.myNotes.resourceOptional}
              </label>
              <select
                value={noteForm.resourceId ?? ''}
                disabled={noteForm.noteType === 'page_note'}
                onChange={(e) => {
                  const resId = e.target.value;
                  const res = resId ? resourceMap.get(resId) : undefined;
                  setNoteForm((p) => ({
                    ...p,
                    resourceId: resId,
                    subjectId: res ? res.subjectId : p.subjectId,
                  }));
                }}
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm disabled:opacity-60"
              >
                <option value="">{t.myNotes.noResource}</option>
                {modalResourceOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {language === 'ar' ? r.titleAr : r.titleEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {noteForm.resourceId && (
            <TextField
              label={t.myNotes.pageOptional}
              type="number"
              min={1}
              value={noteForm.pageNumber != null ? String(noteForm.pageNumber) : ''}
              onChange={(e) => {
                const raw = e.target.value.trim();
                setNoteForm((p) => ({
                  ...p,
                  pageNumber: raw ? Number.parseInt(raw, 10) || 1 : null,
                }));
              }}
              error={noteErrors.pageNumber}
            />
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setNoteModalOpen(false)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={savingNote}>
              {savingNote ? t.actions.saving : t.actions.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Highlight Modal */}
      <Modal
        open={Boolean(editingHighlight)}
        onClose={() => setEditingHighlight(null)}
        title={t.reader.highlightSelectionTitle}
      >
        <form onSubmit={(e) => void handleSaveHighlight(e)} className="flex flex-col gap-4">
          {editingHighlight && (
            <blockquote className="bh-bidi-auto rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)] p-3 text-xs text-[var(--text-primary)]">
              “{editingHighlight.selectedText}”
            </blockquote>
          )}

          <div className="flex items-center gap-2">
            {HIGHLIGHT_COLORS.map((colorKey) => {
              const c = HIGHLIGHT_SWATCH_STYLES[colorKey];
              return (
                <button
                  key={colorKey}
                  type="button"
                  aria-label={t.reader.colors[colorKey]}
                  onClick={() => setHlColor(colorKey)}
                  className={`h-7 w-7 rounded-full border cursor-pointer ${
                    hlColor === colorKey
                      ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1'
                      : ''
                  }`}
                  style={{ backgroundColor: c.swatch, borderColor: c.border }}
                />
              );
            })}
          </div>

          <textarea
            rows={3}
            value={hlNote}
            onChange={(e) => setHlNote(e.target.value)}
            placeholder={t.reader.highlightNotePlaceholder}
            className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditingHighlight(null)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={savingHl}>
              {t.actions.save}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={deleting}
      />

      <ConfirmationDialog
        open={clearHistoryOpen}
        onClose={() => setClearHistoryOpen(false)}
        onConfirm={() => void handleClearHistory()}
        description={t.myNotes.clearHistoryConfirm}
        isLoading={clearingHistory}
      />
    </div>
  );
}
