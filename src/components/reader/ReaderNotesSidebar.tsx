import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Edit3, Highlighter, LogIn, Plus, StickyNote, Trash2 } from 'lucide-react';
import { HIGHLIGHT_SWATCH_STYLES } from '@/components/reader/highlightColors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { ConfirmationDialog } from '@/components/ui/Modal';
import { useLanguage } from '@/i18n';
import { HIGHLIGHT_COLORS } from '@/lib/validation';
import type { HighlightColor, StudyBookmark, StudyHighlight, StudyNote } from '@/types/domain';

interface ReaderNotesSidebarProps {
  isStudent: boolean;
  isLoading: boolean;
  currentPage: number;
  isPdf: boolean;
  pageNotes: StudyNote[];
  pageHighlights: StudyHighlight[];
  documentBookmarks?: StudyBookmark[];
  onJumpToPage?: (page: number) => void;
  onDeleteBookmark?: (id: string) => Promise<void>;
  selectedHighlightId: string | null;
  onSelectHighlight: (id: string | null) => void;
  onCreatePageNote: (title: string, content: string) => Promise<void>;
  onUpdatePageNote: (id: string, title: string, content: string) => Promise<void>;
  onDeletePageNote: (id: string) => Promise<void>;
  onUpdateHighlight: (
    id: string,
    patch: { annotationNote?: string | null; color?: HighlightColor },
  ) => Promise<void>;
  onDeleteHighlight: (id: string) => Promise<void>;
}

export function ReaderNotesSidebar({
  isStudent,
  isLoading,
  currentPage,
  isPdf,
  pageNotes,
  pageHighlights,
  documentBookmarks = [],
  onJumpToPage,
  onDeleteBookmark,
  selectedHighlightId,
  onSelectHighlight,
  onCreatePageNote,
  onUpdatePageNote,
  onDeletePageNote,
  onUpdateHighlight,
  onDeleteHighlight,
}: ReaderNotesSidebarProps) {
  const { t } = useLanguage();
  const location = useLocation();

  const [addingNote, setAddingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [editingHighlightId, setEditingHighlightId] = useState<string | null>(null);
  const [highlightNoteDraft, setHighlightNoteDraft] = useState('');
  const [highlightColorDraft, setHighlightColorDraft] = useState<HighlightColor>('butter');
  const [savingHighlight, setSavingHighlight] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    { kind: 'note' | 'highlight'; id: string } | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  if (!isStudent) {
    return (
      <aside className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]">
        <div className="flex items-center gap-2 text-[var(--accent-primary)]">
          <StickyNote className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-semibold text-[var(--text-primary)]">
            {t.reader.signInPromptTitle}
          </h2>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          {t.reader.signInPromptDescription}
        </p>
        <Link
          to="/student/login"
          state={{ from: `${location.pathname}${location.search}` }}
        >
          <Button variant="primary" size="sm" leadingIcon={<LogIn className="h-4 w-4" />}>
            {t.reader.signInAction}
          </Button>
        </Link>
      </aside>
    );
  }

  const startNewNote = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
    setAddingNote(true);
  };

  const startEditNote = (note: StudyNote) => {
    setAddingNote(false);
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
  };

  const handleNoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    setSavingNote(true);
    try {
      if (editingNoteId) {
        await onUpdatePageNote(editingNoteId, noteTitle, noteContent);
        setEditingNoteId(null);
      } else {
        await onCreatePageNote(noteTitle, noteContent);
        setAddingNote(false);
      }
      setNoteTitle('');
      setNoteContent('');
    } finally {
      setSavingNote(false);
    }
  };

  const startEditHighlight = (hl: StudyHighlight) => {
    setEditingHighlightId(hl.id);
    setHighlightNoteDraft(hl.annotationNote ?? '');
    setHighlightColorDraft(hl.color);
    onSelectHighlight(hl.id);
  };

  const handleHighlightSave = async (id: string) => {
    setSavingHighlight(true);
    try {
      await onUpdateHighlight(id, {
        annotationNote: highlightNoteDraft,
        color: highlightColorDraft,
      });
      setEditingHighlightId(null);
    } finally {
      setSavingHighlight(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'note') {
        await onDeletePageNote(deleteTarget.id);
      } else {
        await onDeleteHighlight(deleteTarget.id);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <aside className="flex flex-col gap-5 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-xs)]">
      {/* Page Notes */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <StickyNote className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.reader.pageNotesTitle}
            </h2>
            {isPdf && (
              <Badge tone="primary">
                {t.reader.pageOf} {currentPage}
              </Badge>
            )}
          </div>
          {!addingNote && !editingNoteId && (
            <Button
              variant="secondary"
              size="sm"
              onClick={startNewNote}
              leadingIcon={<Plus className="h-3.5 w-3.5" />}
            >
              {t.reader.addPageNote}
            </Button>
          )}
        </div>

        {(addingNote || editingNoteId) && (
          <form
            onSubmit={(e) => void handleNoteSubmit(e)}
            className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--accent-primary-border)] bg-[var(--bg-surface-subtle)] p-3.5"
          >
            <TextField
              placeholder={t.reader.noteTitlePlaceholder}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              required
            />
            <textarea
              rows={3}
              placeholder={t.reader.noteContentPlaceholder}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAddingNote(false);
                  setEditingNoteId(null);
                }}
              >
                {t.actions.cancel}
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={savingNote}>
                {t.actions.save}
              </Button>
            </div>
          </form>
        )}

        {isLoading ? (
          <p className="text-xs text-[var(--text-muted)]">{t.states.loading}</p>
        ) : pageNotes.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">{t.reader.noPageNotes}</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {pageNotes.map((note) => (
              <li
                key={note.id}
                className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] break-words">
                    {note.title}
                  </h3>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditNote(note)}
                      aria-label={t.actions.edit}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'note', id: note.id })}
                      aria-label={t.actions.delete}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {note.content && (
                  <p className="whitespace-pre-wrap text-xs sm:text-sm text-[var(--text-secondary)]">
                    {note.content}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* PDF Highlights for Current Page */}
      {isPdf && (
        <section className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center gap-2">
            <Highlighter className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.reader.pageHighlightsTitle}
            </h2>
          </div>

          {isLoading ? (
            <p className="text-xs text-[var(--text-muted)]">{t.states.loading}</p>
          ) : pageHighlights.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t.reader.noPageHighlights}</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {pageHighlights.map((hl) => {
                const swatch = HIGHLIGHT_SWATCH_STYLES[hl.color];
                const isSelected = selectedHighlightId === hl.id;
                const isEditing = editingHighlightId === hl.id;

                return (
                  <li
                    key={hl.id}
                    onClick={() => onSelectHighlight(hl.id)}
                    className={`flex flex-col gap-2 rounded-[var(--radius-md)] border p-3 transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]/50'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="mt-1 h-3 w-3 shrink-0 rounded-full border"
                          style={{
                            backgroundColor: swatch.swatch,
                            borderColor: swatch.border,
                          }}
                        />
                        <blockquote className="bh-bidi-auto text-xs font-medium text-[var(--text-primary)] line-clamp-3">
                          “{hl.selectedText}”
                        </blockquote>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditHighlight(hl);
                          }}
                          aria-label={t.actions.edit}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ kind: 'highlight', id: hl.id });
                          }}
                          aria-label={t.actions.delete}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div
                        className="flex flex-col gap-2 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-wrap gap-1.5">
                          {HIGHLIGHT_COLORS.map((colorKey) => {
                            const c = HIGHLIGHT_SWATCH_STYLES[colorKey];
                            return (
                              <button
                                key={colorKey}
                                type="button"
                                aria-label={t.reader.colors[colorKey]}
                                onClick={() => setHighlightColorDraft(colorKey)}
                                className={`h-6 w-6 rounded-full border cursor-pointer ${
                                  highlightColorDraft === colorKey
                                    ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1'
                                    : ''
                                }`}
                                style={{
                                  backgroundColor: c.swatch,
                                  borderColor: c.border,
                                }}
                              />
                            );
                          })}
                        </div>
                        <textarea
                          rows={2}
                          value={highlightNoteDraft}
                          onChange={(e) => setHighlightNoteDraft(e.target.value)}
                          placeholder={t.reader.highlightNotePlaceholder}
                          className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditingHighlightId(null)}
                          >
                            {t.actions.cancel}
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            isLoading={savingHighlight}
                            onClick={() => void handleHighlightSave(hl.id)}
                          >
                            {t.actions.save}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      hl.annotationNote && (
                        <p className="whitespace-pre-wrap text-xs text-[var(--text-secondary)]">
                          {hl.annotationNote}
                        </p>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Bookmarks in Document */}
      {isPdf && (
        <section className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.reader.bookmarksSectionTitle}
            </h2>
          </div>

          {documentBookmarks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t.reader.noBookmarksInDoc}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {documentBookmarks.map((bm) => (
                <li
                  key={bm.id}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onJumpToPage?.(bm.pageNumber)}
                    className="flex items-center gap-2 min-w-0 text-start hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <Badge tone={bm.pageNumber === currentPage ? 'primary' : 'neutral'}>
                      {t.reader.pageOf} {bm.pageNumber}
                    </Badge>
                    {bm.title && (
                      <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {bm.title}
                      </span>
                    )}
                  </button>
                  {onDeleteBookmark && (
                    <button
                      type="button"
                      onClick={() => void onDeleteBookmark(bm.id)}
                      aria-label={t.reader.bookmarkRemove}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={deleting}
      />
    </aside>
  );
}
