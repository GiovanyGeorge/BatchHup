import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { BookOpen, Edit3, Eye, EyeOff, Plus, Trash2, Upload } from 'lucide-react';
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
  PASTEL_VARIANTS,
  validateCoverImageFile,
  validateSubjectInput,
  type SubjectInput,
} from '@/lib/validation';
import { adminDataClient, coverStorageService, DataAccessError } from '@/services/data';
import type { PastelVariant, Subject } from '@/types/domain';

type StatusFilter = 'all' | 'published' | 'drafts';

const emptyForm: SubjectInput = {
  nameAr: '',
  nameEn: '',
  descriptionAr: '',
  descriptionEn: '',
  instructorName: '',
  coverImage: '',
  pastelVariant: 'blue',
  isPublished: false,
  sortOrder: 0,
};

const pastelSwatchClasses: Record<PastelVariant, string> = {
  blue: 'bg-[var(--pastel-blue-bg)] border-[var(--pastel-blue-border)]',
  lavender: 'bg-[var(--pastel-lavender-bg)] border-[var(--pastel-lavender-border)]',
  sage: 'bg-[var(--pastel-sage-bg)] border-[var(--pastel-sage-border)]',
  peach: 'bg-[var(--pastel-peach-bg)] border-[var(--pastel-peach-border)]',
  butter: 'bg-[var(--pastel-butter-bg)] border-[var(--pastel-butter-border)]',
};

export function AdminSubjectsPage() {
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [form, setForm] = useState<SubjectInput>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSubjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminDataClient.listAllSubjects();
      setSubjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  const filteredSubjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return subjects.filter((s) => {
      if (statusFilter === 'published' && !s.isPublished) return false;
      if (statusFilter === 'drafts' && s.isPublished) return false;
      if (!q) return true;
      return (
        s.nameAr.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        (s.instructorName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [subjects, searchTerm, statusFilter]);

  const openCreateModal = () => {
    setEditingSubject(null);
    setForm({ ...emptyForm, sortOrder: subjects.length });
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (subject: Subject) => {
    setEditingSubject(subject);
    setForm({
      nameAr: subject.nameAr,
      nameEn: subject.nameEn,
      descriptionAr: subject.descriptionAr ?? '',
      descriptionEn: subject.descriptionEn ?? '',
      instructorName: subject.instructorName ?? '',
      coverImage: subject.coverImage ?? '',
      pastelVariant: subject.pastelVariant,
      isPublished: subject.isPublished,
      sortOrder: subject.sortOrder,
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateCoverImageFile(file);
    if (validationError) {
      setFieldErrors((prev) => ({ ...prev, coverImage: validationError }));
      return;
    }

    setUploadingCover(true);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.coverImage;
      return next;
    });

    try {
      const url = await coverStorageService.uploadSubjectCover(
        file,
        editingSubject?.id || 'subject',
      );
      setForm((prev) => ({ ...prev, coverImage: url }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const validated = validateSubjectInput(form);
    if (!validated.ok || !validated.data) {
      setFieldErrors(validated.errors);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    try {
      if (editingSubject) {
        await adminDataClient.updateSubject(editingSubject.id, validated.data);
      } else {
        await adminDataClient.createSubject(validated.data);
      }
      setModalOpen(false);
      showToast(t.admin.subjectsPage.saved, 'success');
      await loadSubjects();
    } catch (err) {
      if (err instanceof DataAccessError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (subject: Subject) => {
    try {
      await adminDataClient.updateSubject(subject.id, {
        nameAr: subject.nameAr,
        nameEn: subject.nameEn,
        descriptionAr: subject.descriptionAr,
        descriptionEn: subject.descriptionEn,
        instructorName: subject.instructorName,
        coverImage: subject.coverImage,
        pastelVariant: subject.pastelVariant,
        isPublished: !subject.isPublished,
        sortOrder: subject.sortOrder,
      });
      showToast(t.admin.subjectsPage.statusUpdated, 'success');
      await loadSubjects();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.coverImage) {
        await coverStorageService.deleteSubjectCover(deleteTarget.coverImage).catch(() => {});
      }
      await adminDataClient.deleteSubject(deleteTarget.id);
      setDeleteTarget(null);
      showToast(t.admin.subjectsPage.deleted, 'success');
      await loadSubjects();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.subjectsPage.title}
        subtitle={t.admin.subjectsPage.subtitle}
        actions={
          <Button
            variant="primary"
            onClick={openCreateModal}
            leadingIcon={<Plus className="h-4 w-4" />}
          >
            {t.admin.subjectsPage.addNew}
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 max-w-md">
          <SearchInput
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClear={() => setSearchTerm('')}
            placeholder={t.admin.subjectsPage.searchPlaceholder}
            ariaLabel={t.admin.subjectsPage.searchPlaceholder}
            clearLabel={t.actions.clear}
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'published', 'drafts'] as StatusFilter[]).map((filter) => (
            <Button
              key={filter}
              variant={statusFilter === filter ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setStatusFilter(filter)}
            >
              {filter === 'all'
                ? t.admin.subjectsPage.filterAll
                : filter === 'published'
                  ? t.admin.subjectsPage.filterPublished
                  : t.admin.subjectsPage.filterDrafts}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void loadSubjects()}
        />
      ) : filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
          title={t.admin.subjectsPage.emptyTitle}
          description={t.admin.subjectsPage.emptyDescription}
          action={
            <Button variant="primary" onClick={openCreateModal} leadingIcon={<Plus className="h-4 w-4" />}>
              {t.admin.subjectsPage.addNew}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filteredSubjects.map((subject) => {
            const primaryName = language === 'ar' ? subject.nameAr : subject.nameEn;
            const secondaryName = language === 'ar' ? subject.nameEn : subject.nameAr;

            return (
              <article
                key={subject.id}
                className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)] md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`h-11 w-11 shrink-0 rounded-[var(--radius-md)] border ${pastelSwatchClasses[subject.pastelVariant]}`}
                  />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[var(--text-primary)] truncate">
                        {primaryName}
                      </h3>
                      <Badge tone={subject.isPublished ? 'success' : 'neutral'}>
                        {subject.isPublished
                          ? t.admin.subjectsPage.statusPublished
                          : t.admin.subjectsPage.statusDraft}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {secondaryName}
                      {subject.instructorName ? ` · ${subject.instructorName}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleTogglePublish(subject)}
                    leadingIcon={
                      subject.isPublished ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )
                    }
                  >
                    {subject.isPublished ? t.actions.unpublish : t.actions.publish}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(subject)}
                    leadingIcon={<Edit3 className="h-4 w-4" />}
                  >
                    {t.actions.edit}
                  </Button>
                  <Button
                    variant="tertiary"
                    size="sm"
                    onClick={() => setDeleteTarget(subject)}
                    aria-label={`${t.actions.delete} ${primaryName}`}
                    className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
                    leadingIcon={<Trash2 className="h-4 w-4" />}
                  >
                    {t.actions.delete}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Subject Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingSubject
            ? t.admin.subjectsPage.editTitle
            : t.admin.subjectsPage.createTitle
        }
        className="max-w-2xl max-h-[90dvh] overflow-y-auto"
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label={t.admin.subjectsPage.nameAr}
              value={form.nameAr}
              onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))}
              error={fieldErrors.nameAr}
              required
            />
            <TextField
              label={t.admin.subjectsPage.nameEn}
              value={form.nameEn}
              onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
              error={fieldErrors.nameEn}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">
                {t.admin.subjectsPage.descAr}
              </label>
              <textarea
                rows={2}
                value={form.descriptionAr ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">
                {t.admin.subjectsPage.descEn}
              </label>
              <textarea
                rows={2}
                value={form.descriptionEn ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label={t.admin.subjectsPage.instructor}
              value={form.instructorName ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, instructorName: e.target.value }))}
            />
            <TextField
              label={t.admin.subjectsPage.sortOrder}
              type="number"
              min={0}
              value={String(form.sortOrder)}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  sortOrder: Number.parseInt(e.target.value || '0', 10) || 0,
                }))
              }
              error={fieldErrors.sortOrder}
            />
          </div>

          {/* Pastel Variant Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[var(--text-primary)]">
              {t.admin.subjectsPage.pastel}
            </span>
            <div className="flex flex-wrap gap-2.5">
              {PASTEL_VARIANTS.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, pastelVariant: variant }))}
                  aria-pressed={form.pastelVariant === variant}
                  className={`inline-flex items-center gap-2 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${pastelSwatchClasses[variant]} ${
                    form.pastelVariant === variant
                      ? 'ring-2 ring-[var(--accent-primary)]'
                      : ''
                  }`}
                >
                  <span>{variant}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Cover Upload / URL */}
          <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4">
            <span className="text-sm font-medium text-[var(--text-primary)]">
              {t.admin.subjectsPage.coverSection}
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium hover:bg-[var(--bg-surface-muted)]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  {uploadingCover ? t.states.loading : t.admin.subjectsPage.uploadCover}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleCoverUpload(e)}
                  disabled={uploadingCover}
                  className="sr-only"
                />
              </label>
              {form.coverImage && (
                <Button
                  variant="tertiary"
                  size="sm"
                  onClick={() => setForm((p) => ({ ...p, coverImage: '' }))}
                >
                  {t.admin.subjectsPage.removeCover}
                </Button>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)]">{t.admin.subjectsPage.coverHint}</p>
            <TextField
              label={t.admin.subjectsPage.coverUrlLabel}
              value={form.coverImage ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, coverImage: e.target.value }))}
              error={fieldErrors.coverImage}
            />
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            <span>{t.admin.subjectsPage.isPublished}</span>
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              {saving ? t.actions.saving : t.actions.save}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        description={t.admin.subjectsPage.deleteConfirm}
        isLoading={deleting}
      />
    </div>
  );
}
