import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Megaphone,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  getAnnouncementPriorityTone,
  getAnnouncementTypeIcon,
  getAnnouncementTypeTone,
} from '@/components/announcements/announcementMeta';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput, TextField } from '@/components/ui/Input';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import {
  formatReadableDateTime,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/lib/date';
import {
  isAnnouncementVisibleNow,
  validateAnnouncementInput,
  type AnnouncementInput,
} from '@/lib/validation';
import { useAuth } from '@/services/auth/AuthContext';
import { adminDataClient } from '@/services/data';
import {
  ANNOUNCEMENT_PRIORITIES,
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_TYPES,
  type Announcement,
  type AnnouncementPriority,
  type AnnouncementStatus,
  type AnnouncementType,
  type Subject,
} from '@/types/domain';

type AudienceMode = 'general' | 'subjects';

interface FormState {
  title: string;
  content: string;
  announcementType: AnnouncementType;
  priority: AnnouncementPriority;
  status: AnnouncementStatus;
  audienceMode: AudienceMode;
  subjectIds: string[];
  publishAtLocal: string;
  expiresAtLocal: string;
}

function createInitialFormState(): FormState {
  return {
    title: '',
    content: '',
    announcementType: 'general',
    priority: 'normal',
    status: 'draft',
    audienceMode: 'general',
    subjectIds: [],
    publishAtLocal: toDateTimeLocalValue(new Date().toISOString()),
    expiresAtLocal: '',
  };
}

function getStatusBadgeTone(
  status: AnnouncementStatus,
): 'neutral' | 'primary' | 'success' | 'warning' {
  switch (status) {
    case 'published':
      return 'success';
    case 'scheduled':
      return 'primary';
    case 'archived':
      return 'warning';
    case 'draft':
    default:
      return 'neutral';
  }
}

export function AdminAnnouncementsPage() {
  const { language, t } = useLanguage();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  // Editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);
  const [form, setForm] = useState<FormState>(createInitialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Preview modal state
  const [previewItem, setPreviewItem] = useState<Announcement | null>(null);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [annList, subjList] = await Promise.all([
        adminDataClient.listAllAnnouncements(),
        adminDataClient.listAllSubjects(),
      ]);
      setAnnouncements(annList);
      setSubjects(subjList);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const subjectsById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects],
  );

  const filteredAnnouncements = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return announcements.filter((item) => {
      if (query && !item.title.toLowerCase().includes(query)) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.announcementType !== typeFilter) return false;
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
      if (subjectFilter === 'general' && item.subjectIds.length > 0) return false;
      if (
        subjectFilter !== 'all' &&
        subjectFilter !== 'general' &&
        !item.subjectIds.includes(subjectFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [announcements, searchTerm, statusFilter, typeFilter, priorityFilter, subjectFilter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(createInitialFormState());
    setFormErrors({});
    setEditorOpen(true);
  };

  const openEditModal = (item: Announcement) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      content: item.content,
      announcementType: item.announcementType,
      priority: item.priority,
      status: item.status,
      audienceMode: item.subjectIds.length > 0 ? 'subjects' : 'general',
      subjectIds: [...item.subjectIds],
      publishAtLocal: toDateTimeLocalValue(item.publishAt),
      expiresAtLocal: toDateTimeLocalValue(item.expiresAt),
    });
    setFormErrors({});
    setEditorOpen(true);
  };

  const toggleSubjectSelection = (subjectId: string) => {
    setForm((prev) => ({
      ...prev,
      subjectIds: prev.subjectIds.includes(subjectId)
        ? prev.subjectIds.filter((id) => id !== subjectId)
        : [...prev.subjectIds, subjectId],
    }));
  };

  const handleSave = async (overrideStatus?: AnnouncementStatus, publishImmediately?: boolean) => {
    setFormErrors({});

    if (form.audienceMode === 'subjects' && form.subjectIds.length === 0) {
      setFormErrors({ subjectIds: t.announcements.adminPage.validationSubjectsRequired });
      return;
    }

    const nextStatus = overrideStatus ?? form.status;
    const rawPublishIso = publishImmediately
      ? new Date().toISOString()
      : fromDateTimeLocalValue(form.publishAtLocal) ?? '';
    const rawExpiresIso = form.expiresAtLocal.trim()
      ? fromDateTimeLocalValue(form.expiresAtLocal)
      : null;

    if (form.expiresAtLocal.trim() && !rawExpiresIso) {
      setFormErrors({ expiresAt: 'Expiration date must be a valid date and time.' });
      return;
    }

    const payload: AnnouncementInput = {
      title: form.title,
      content: form.content,
      announcementType: form.announcementType,
      priority: form.priority,
      status: nextStatus,
      publishAt: rawPublishIso,
      expiresAt: rawExpiresIso,
      subjectIds: form.audienceMode === 'general' ? [] : form.subjectIds,
    };

    const parsed = validateAnnouncementInput(payload);
    if (!parsed.ok || !parsed.data) {
      setFormErrors(parsed.errors);
      return;
    }

    setIsSaving(true);
    try {
      if (editingItem) {
        await adminDataClient.updateAnnouncement(editingItem.id, parsed.data);
      } else {
        await adminDataClient.createAnnouncement(parsed.data, profile?.id ?? null);
      }
      showToast(t.announcements.adminPage.saved, 'success');
      setEditorOpen(false);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.states.errorDescription,
        'error',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatusChange = async (
    item: Announcement,
    newStatus: AnnouncementStatus,
    setPublishNow = false,
  ) => {
    try {
      await adminDataClient.updateAnnouncement(item.id, {
        title: item.title,
        content: item.content,
        announcementType: item.announcementType,
        priority: item.priority,
        status: newStatus,
        publishAt: setPublishNow ? new Date().toISOString() : item.publishAt,
        expiresAt: item.expiresAt ?? null,
        subjectIds: item.subjectIds,
      });
      showToast(t.announcements.adminPage.statusUpdated, 'success');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.states.errorDescription,
        'error',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminDataClient.deleteAnnouncement(deleteTarget.id);
      showToast(t.announcements.adminPage.deleted, 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.states.errorDescription,
        'error',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const getVisibilityHint = (item: Announcement) => {
    const now = new Date();
    const isExpired = Boolean(item.expiresAt && Date.parse(item.expiresAt) <= now.getTime());
    if (isExpired) {
      return (
        <Badge tone="danger">
          <Clock className="me-1 h-3 w-3" aria-hidden="true" />
          {t.announcements.adminPage.expiredBadge}
        </Badge>
      );
    }
    if (isAnnouncementVisibleNow(item, now)) {
      return (
        <Badge tone="success">
          <CheckCircle2 className="me-1 h-3 w-3" aria-hidden="true" />
          {t.announcements.adminPage.visibleNowBadge}
        </Badge>
      );
    }
    if (item.status === 'scheduled' || (item.status === 'published' && Date.parse(item.publishAt) > now.getTime())) {
      return (
        <Badge tone="info">
          <CalendarClock className="me-1 h-3 w-3" aria-hidden="true" />
          {t.announcements.adminPage.scheduledHiddenBadge}
        </Badge>
      );
    }
    return null;
  };

  const previewSubjectNames = (item: Announcement) =>
    item.subjectIds
      .map((id) => subjectsById.get(id))
      .filter((s): s is Subject => Boolean(s))
      .map((s) => (language === 'ar' ? s.nameAr : s.nameEn));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.announcements.adminPage.title}
        subtitle={t.announcements.adminPage.subtitle}
        actions={
          <Button
            variant="primary"
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            {t.announcements.adminPage.addNew}
          </Button>
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.8fr)_repeat(4,minmax(0,1fr))]">
        <div className="min-w-0 sm:col-span-2 xl:col-span-1">
          <SearchInput
            ariaLabel={t.announcements.adminPage.searchPlaceholder}
            clearLabel={t.actions.clear}
            placeholder={t.announcements.adminPage.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClear={() => setSearchTerm('')}
            className="min-h-10"
          />
        </div>

        <select
          aria-label={t.announcements.adminPage.statusLabel}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-10 w-full min-w-0 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t.announcements.adminPage.allStatuses}</option>
          {ANNOUNCEMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t.announcements.statuses[status]}
            </option>
          ))}
        </select>

        <select
          aria-label={t.announcements.adminPage.typeLabel}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="min-h-10 w-full min-w-0 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t.announcements.allTypes}</option>
          {ANNOUNCEMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t.announcements.types[type]}
            </option>
          ))}
        </select>

        <select
          aria-label={t.announcements.adminPage.priorityLabel}
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="min-h-10 w-full min-w-0 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t.announcements.adminPage.allPriorities}</option>
          {ANNOUNCEMENT_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {t.announcements.priorities[priority]}
            </option>
          ))}
        </select>

        <select
          aria-label={t.announcements.filterSubject}
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="min-h-10 w-full min-w-0 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t.announcements.allSubjects}</option>
          <option value="general">{t.announcements.generalAudience}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {language === 'ar' ? subject.nameAr : subject.nameEn}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void loadData()}
        />
      ) : filteredAnnouncements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" aria-hidden="true" />}
          title={t.announcements.adminPage.emptyTitle}
          description={t.announcements.adminPage.emptyDescription}
          action={
            <Button
              variant="primary"
              leadingIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateModal}
            >
              {t.announcements.adminPage.addNew}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filteredAnnouncements.map((item) => {
            const TypeIcon = getAnnouncementTypeIcon(item.announcementType);
            const names = previewSubjectNames(item);

            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-xs)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getStatusBadgeTone(item.status)}>
                        {t.announcements.statuses[item.status]}
                      </Badge>
                      <Badge tone={getAnnouncementTypeTone(item.announcementType)} className="gap-1">
                        <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.announcements.types[item.announcementType]}</span>
                      </Badge>
                      {item.priority !== 'normal' && (
                        <Badge tone={getAnnouncementPriorityTone(item.priority)}>
                          {t.announcements.priorities[item.priority]}
                        </Badge>
                      )}
                      {getVisibilityHint(item)}
                    </div>

                    <h3 className="bh-card-title bh-bidi-auto text-[var(--text-primary)]">
                      {item.title}
                    </h3>

                    <p className="bh-bidi-auto text-sm text-[var(--text-secondary)] line-clamp-2">
                      {item.content}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                      <span>
                        {t.announcements.publishedOn}:{' '}
                        {formatReadableDateTime(item.publishAt, language) ?? item.publishAt}
                      </span>
                      {item.expiresAt && (
                        <span>
                          {t.announcements.expiresOn}:{' '}
                          {formatReadableDateTime(item.expiresAt, language) ?? item.expiresAt}
                        </span>
                      )}
                      <span>
                        {t.announcements.targetSubjects}:{' '}
                        {names.length === 0 ? t.announcements.generalAudience : names.join(', ')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPreviewItem(item)}
                      leadingIcon={<Eye className="h-3.5 w-3.5" />}
                    >
                      {t.announcements.adminPage.previewAction}
                    </Button>

                    {item.status !== 'published' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleQuickStatusChange(item, 'published', true)}
                        leadingIcon={<Send className="h-3.5 w-3.5" />}
                      >
                        {t.announcements.adminPage.publishNow}
                      </Button>
                    )}

                    {item.status !== 'archived' && (
                      <Button
                        variant="tertiary"
                        size="sm"
                        onClick={() => void handleQuickStatusChange(item, 'archived', false)}
                        leadingIcon={<Archive className="h-3.5 w-3.5" />}
                      >
                        {t.announcements.adminPage.archive}
                      </Button>
                    )}

                    <Button
                      variant="tertiary"
                      size="sm"
                      onClick={() => openEditModal(item)}
                      aria-label={t.actions.edit}
                      leadingIcon={<Pencil className="h-3.5 w-3.5" />}
                    >
                      {t.actions.edit}
                    </Button>

                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={t.actions.delete}
                      leadingIcon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      {t.actions.delete}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={
          editingItem
            ? t.announcements.adminPage.editTitle
            : t.announcements.adminPage.createTitle
        }
        className="max-w-2xl max-h-[90dvh] overflow-y-auto"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditorOpen(false)} disabled={isSaving}>
              {t.actions.cancel}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void handleSave('draft', false)}
              disabled={isSaving}
            >
              {t.announcements.adminPage.saveDraft}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void handleSave('published', true)}
              disabled={isSaving}
              leadingIcon={<Send className="h-4 w-4" />}
            >
              {t.announcements.adminPage.publishNow}
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleSave()}
              disabled={isSaving}
            >
              {isSaving ? t.actions.saving : t.actions.save}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <TextField
            name="title"
            label={t.announcements.adminPage.titleLabel}
            placeholder={t.announcements.adminPage.titlePlaceholder}
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            error={formErrors.title}
            maxLength={200}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="announcement-content"
              className="text-sm font-medium text-[var(--text-primary)]"
            >
              {t.announcements.adminPage.contentLabel}
            </label>
            <textarea
              id="announcement-content"
              rows={5}
              placeholder={t.announcements.adminPage.contentPlaceholder}
              value={form.content}
              onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
            />
            {formErrors.content && (
              <p role="alert" className="text-xs text-[var(--status-danger-text)]">
                {formErrors.content}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="announcement-type"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                {t.announcements.adminPage.typeLabel}
              </label>
              <select
                id="announcement-type"
                value={form.announcementType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    announcementType: e.target.value as AnnouncementType,
                  }))
                }
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {ANNOUNCEMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t.announcements.types[type]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="announcement-priority"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                {t.announcements.adminPage.priorityLabel}
              </label>
              <select
                id="announcement-priority"
                value={form.priority}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    priority: e.target.value as AnnouncementPriority,
                  }))
                }
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {ANNOUNCEMENT_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {t.announcements.priorities[priority]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="announcement-status"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                {t.announcements.adminPage.statusLabel}
              </label>
              <select
                id="announcement-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as AnnouncementStatus,
                  }))
                }
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {ANNOUNCEMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t.announcements.statuses[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Target Audience */}
          <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5">
            <span className="text-sm font-medium text-[var(--text-primary)]">
              {t.announcements.adminPage.audienceLabel}
            </span>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="audienceMode"
                  checked={form.audienceMode === 'general'}
                  onChange={() =>
                    setForm((prev) => ({ ...prev, audienceMode: 'general', subjectIds: [] }))
                  }
                />
                <span>{t.announcements.adminPage.audienceGeneral}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="audienceMode"
                  checked={form.audienceMode === 'subjects'}
                  onChange={() => setForm((prev) => ({ ...prev, audienceMode: 'subjects' }))}
                />
                <span>{t.announcements.adminPage.audienceSubjects}</span>
              </label>
            </div>

            {form.audienceMode === 'subjects' && (
              <div className="mt-1 flex flex-col gap-2">
                {subjects.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.announcements.adminPage.noSubjectsAvailable}
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-[var(--text-muted)]">
                      {t.announcements.adminPage.selectSubjectsHint}
                    </p>
                    <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 sm:grid-cols-2">
                      {subjects.map((subject) => {
                        const checked = form.subjectIds.includes(subject.id);
                        return (
                          <label
                            key={subject.id}
                            className="flex items-center gap-2 rounded-[var(--radius-xs)] px-2 py-1.5 text-sm hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSubjectSelection(subject.id)}
                            />
                            <span className="truncate">
                              {language === 'ar' ? subject.nameAr : subject.nameEn}
                            </span>
                            {!subject.isPublished && (
                              <Badge tone="neutral" className="ms-auto text-[10px]">
                                {t.admin.subjectsPage.statusDraft}
                              </Badge>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {formErrors.subjectIds && (
              <p role="alert" className="text-xs text-[var(--status-danger-text)]">
                {formErrors.subjectIds}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              type="datetime-local"
              name="publishAt"
              label={t.announcements.adminPage.publishAtLabel}
              value={form.publishAtLocal}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, publishAtLocal: e.target.value }))
              }
              error={formErrors.publishAt}
            />

            <TextField
              type="datetime-local"
              name="expiresAt"
              label={t.announcements.adminPage.expiresAtLabel}
              hint={t.announcements.adminPage.expiresAtHint}
              value={form.expiresAtLocal}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, expiresAtLocal: e.target.value }))
              }
              error={formErrors.expiresAt}
            />
          </div>
        </div>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={t.announcements.adminPage.previewTitle}
        className="max-w-xl"
        footer={
          <Button variant="secondary" onClick={() => setPreviewItem(null)}>
            {t.actions.close}
          </Button>
        }
      >
        {previewItem && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getAnnouncementTypeTone(previewItem.announcementType)}>
                {t.announcements.types[previewItem.announcementType]}
              </Badge>
              {previewItem.priority !== 'normal' && (
                <Badge tone={getAnnouncementPriorityTone(previewItem.priority)}>
                  {t.announcements.priorities[previewItem.priority]}
                </Badge>
              )}
              <span className="ms-auto text-xs text-[var(--text-muted)]">
                {formatReadableDateTime(previewItem.publishAt, language)}
              </span>
            </div>
            <h3 className="bh-section-title bh-bidi-auto text-[var(--text-primary)]">
              {previewItem.title}
            </h3>
            <p className="bh-bidi-auto whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
              {previewItem.content}
            </p>
            <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3">
              {previewSubjectNames(previewItem).length === 0 ? (
                <Badge tone="neutral">{t.announcements.generalAudience}</Badge>
              ) : (
                previewSubjectNames(previewItem).map((name) => (
                  <Badge key={name} tone="neutral">
                    {name}
                  </Badge>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title={t.admin.confirmDeleteTitle}
        description={t.announcements.adminPage.deleteConfirm}
        confirmLabel={t.actions.delete}
        isLoading={isDeleting}
      />
    </div>
  );
}
