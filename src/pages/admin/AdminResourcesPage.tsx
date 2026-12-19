import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Info,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput, TextField } from '@/components/ui/Input';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useToast } from '@/components/ui/Toast';
import { envConfig } from '@/config/env';
import { useLanguage } from '@/i18n';
import { formatFileSize, formatReadableDate } from '@/lib/date';
import { extractFileFormatLabel } from '@/lib/resourceFiles';
import {
  validateResourceInput,
  validateResourceUploadFile,
  type ResourceInput,
} from '@/lib/validation';
import { useAuth } from '@/services/auth/AuthContext';
import { adminDataClient, DataAccessError } from '@/services/data';
import { storageAdapter } from '@/services/storage';
import {
  RESOURCE_CATEGORIES,
  type Resource,
  type ResourceCategory,
  type Subject,
} from '@/types/domain';

type PublishFilter = 'all' | 'published' | 'drafts';

const emptyResourceForm: ResourceInput = {
  subjectId: '',
  category: 'doctor_slides',
  titleAr: '',
  titleEn: '',
  descriptionAr: '',
  descriptionEn: '',
  storageBucket: 'batchhub-resources',
  storagePath: '',
  driveFileId: null,
  driveViewUrl: null,
  driveDownloadUrl: null,
  fileName: '',
  mimeType: '',
  fileSizeBytes: null,
  uploadedAt: null,
  isPublished: false,
  sortOrder: 0,
};

export function AdminResourcesPage() {
  const { language, t } = useLanguage();
  const { user, session } = useAuth();
  const { showToast } = useToast();

  const [resources, setResources] = useState<Resource[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | ''>('');
  const [publishFilter, setPublishFilter] = useState<PublishFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [form, setForm] = useState<ResourceInput>(emptyResourceForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [resourceRows, subjectRows] = await Promise.all([
        adminDataClient.listAllResources(),
        adminDataClient.listAllSubjects(),
      ]);
      setResources(resourceRows);
      setSubjects(subjectRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const subjectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of subjects) {
      map.set(s.id, language === 'ar' ? s.nameAr : s.nameEn);
    }
    return map;
  }, [subjects, language]);

  const filteredResources = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return resources.filter((res) => {
      if (subjectFilter && res.subjectId !== subjectFilter) return false;
      if (categoryFilter && res.category !== categoryFilter) return false;
      if (publishFilter === 'published' && !res.isPublished) return false;
      if (publishFilter === 'drafts' && res.isPublished) return false;
      if (!q) return true;
      return (
        res.titleAr.toLowerCase().includes(q) ||
        res.titleEn.toLowerCase().includes(q) ||
        (res.fileName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [resources, subjectFilter, categoryFilter, publishFilter, searchTerm]);

  const groupedBySubject = useMemo(() => {
    const bySubject = new Map<string, Resource[]>();
    for (const item of filteredResources) {
      const list = bySubject.get(item.subjectId) ?? [];
      list.push(item);
      bySubject.set(item.subjectId, list);
    }
    return Array.from(bySubject.entries());
  }, [filteredResources]);

  const openCreateModal = () => {
    setEditingResource(null);
    setForm({
      ...emptyResourceForm,
      subjectId: subjectFilter || subjects[0]?.id || '',
      category: categoryFilter || 'doctor_slides',
      sortOrder: resources.length,
    });
    setFieldErrors({});
    setUploadProgress(0);
    setModalOpen(true);
  };

  const openEditModal = (res: Resource) => {
    setEditingResource(res);
    setForm({
      subjectId: res.subjectId,
      category: res.category,
      titleAr: res.titleAr,
      titleEn: res.titleEn,
      descriptionAr: res.descriptionAr ?? '',
      descriptionEn: res.descriptionEn ?? '',
      storageBucket: res.storageBucket || 'batchhub-resources',
      storagePath: res.storagePath ?? '',
      driveFileId: res.driveFileId ?? null,
      driveViewUrl: res.driveViewUrl ?? null,
      driveDownloadUrl: res.driveDownloadUrl ?? null,
      fileName: res.fileName ?? '',
      mimeType: res.mimeType ?? '',
      fileSizeBytes: res.fileSizeBytes ?? null,
      uploadedAt: res.uploadedAt ?? null,
      isPublished: res.isPublished,
      sortOrder: res.sortOrder,
    });
    setFieldErrors({});
    setUploadProgress(0);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!form.subjectId) {
      setFieldErrors((prev) => ({
        ...prev,
        subjectId: t.admin.resourcesPage.subject,
      }));
      return;
    }

    const fileError = validateResourceUploadFile(file, envConfig.maxResourceSizeBytes);
    if (fileError) {
      setFieldErrors((prev) => ({ ...prev, storagePath: fileError }));
      showToast(fileError, 'error');
      return;
    }

    setUploadingFile(true);
    setUploadProgress(0);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.storagePath;
      return next;
    });

    try {
      const currentStoragePath = form.storagePath || editingResource?.storagePath;
      const meta = currentStoragePath
        ? await storageAdapter.replaceResourceFile(currentStoragePath, {
            file,
            subjectId: form.subjectId,
            category: form.category,
            accessToken: session?.access_token,
            onProgress: (pct) => setUploadProgress(pct),
          })
        : await storageAdapter.uploadResourceFile({
            file,
            subjectId: form.subjectId,
            category: form.category,
            accessToken: session?.access_token,
            onProgress: (pct) => setUploadProgress(pct),
          });

      setForm((prev) => ({
        ...prev,
        storageBucket: meta.storageBucket,
        storagePath: meta.storagePath,
        driveFileId: null,
        fileName: meta.fileName,
        mimeType: meta.mimeType,
        fileSizeBytes: meta.fileSizeBytes,
        uploadedAt: meta.uploadedAt,
      }));
      showToast(
        meta.storageMode === 'supabase'
          ? t.admin.resourcesPage.uploadSuccess
          : t.admin.resourcesPage.uploadDevSuccess,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const validated = validateResourceInput(form);
    if (!validated.ok || !validated.data) {
      setFieldErrors(validated.errors);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    try {
      if (editingResource) {
        await adminDataClient.updateResource(editingResource.id, validated.data);
      } else {
        await adminDataClient.createResource(validated.data, user?.id ?? null);
      }
      setModalOpen(false);
      showToast(t.admin.resourcesPage.saved, 'success');
      await loadData();
    } catch (err) {
      if (err instanceof DataAccessError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (res: Resource) => {
    try {
      await adminDataClient.updateResource(res.id, {
        subjectId: res.subjectId,
        category: res.category,
        titleAr: res.titleAr,
        titleEn: res.titleEn,
        descriptionAr: res.descriptionAr,
        descriptionEn: res.descriptionEn,
        storageBucket: res.storageBucket,
        storagePath: res.storagePath,
        driveFileId: res.driveFileId,
        driveViewUrl: res.driveViewUrl,
        driveDownloadUrl: res.driveDownloadUrl,
        fileName: res.fileName,
        mimeType: res.mimeType,
        fileSizeBytes: res.fileSizeBytes,
        uploadedAt: res.uploadedAt,
        isPublished: !res.isPublished,
        sortOrder: res.sortOrder,
      });
      showToast(t.admin.resourcesPage.statusUpdated, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminDataClient.deleteResource(deleteTarget.id);
      if (deleteTarget.storagePath) {
        await storageAdapter.deleteResourceFile(deleteTarget.storagePath).catch(() => {});
      }
      setDeleteTarget(null);
      showToast(t.admin.resourcesPage.deleted, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const attachedSizeLabel = formatFileSize(form.fileSizeBytes, language);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.resourcesPage.title}
        subtitle={t.admin.resourcesPage.subtitle}
        actions={
          <Button
            variant="primary"
            onClick={openCreateModal}
            disabled={subjects.length === 0}
            leadingIcon={<Plus className="h-4 w-4" />}
          >
            {t.admin.resourcesPage.addNew}
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-[var(--radius-lg)] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-info-text)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {storageAdapter.mode === 'supabase'
            ? t.admin.resourcesPage.fileUploadSupabaseNote
            : t.admin.resourcesPage.fileUploadDevNote}
        </span>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.3fr_1fr_1fr_auto]">
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onClear={() => setSearchTerm('')}
          placeholder={t.admin.resourcesPage.searchPlaceholder}
          ariaLabel={t.admin.resourcesPage.searchPlaceholder}
          clearLabel={t.actions.clear}
        />

        <select
          aria-label={t.admin.resourcesPage.subject}
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm"
        >
          <option value="">{t.admin.resourcesPage.allSubjects}</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {language === 'ar' ? s.nameAr : s.nameEn}
            </option>
          ))}
        </select>

        <select
          aria-label={t.admin.resourcesPage.category}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ResourceCategory | '')}
          className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm"
        >
          <option value="">{t.admin.resourcesPage.allCategories}</option>
          {RESOURCE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {t.categories[cat]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          {(['all', 'published', 'drafts'] as PublishFilter[]).map((filter) => (
            <Button
              key={filter}
              variant={publishFilter === filter ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setPublishFilter(filter)}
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
          onRetry={() => void loadData()}
        />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" aria-hidden="true" />}
          title={t.admin.resourcesPage.needSubjectFirst}
          description={t.admin.subjectsPage.emptyDescription}
        />
      ) : groupedBySubject.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" aria-hidden="true" />}
          title={t.admin.resourcesPage.emptyTitle}
          description={t.admin.resourcesPage.emptyDescription}
          action={
            <Button
              variant="primary"
              onClick={openCreateModal}
              leadingIcon={<Plus className="h-4 w-4" />}
            >
              {t.admin.resourcesPage.addNew}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {groupedBySubject.map(([subjId, subjResources]) => {
            const subjectTitle = subjectNameMap.get(subjId) ?? '—';
            return (
              <section
                key={subjId}
                className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
              >
                <h2 className="border-b border-[var(--border-subtle)] pb-2.5 text-base font-bold text-[var(--text-primary)]">
                  {subjectTitle}
                </h2>

                <div className="flex flex-col gap-4">
                  {RESOURCE_CATEGORIES.map((category) => {
                    const catItems = subjResources.filter((r) => r.category === category);
                    if (catItems.length === 0) return null;

                    return (
                      <div key={category} className="flex flex-col gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          {t.categories[category]}
                        </h3>

                        <div className="flex flex-col gap-2">
                          {catItems.map((res) => {
                            const title = language === 'ar' ? res.titleAr : res.titleEn;
                            const format = extractFileFormatLabel(res.fileName, res.mimeType);
                            const size = formatFileSize(res.fileSizeBytes, language);
                            const dateStr = formatReadableDate(res.uploadedAt, language);

                            return (
                              <article
                                key={res.id}
                                className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5 md:flex-row md:items-center md:justify-between"
                              >
                                <div className="flex flex-col gap-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-sm text-[var(--text-primary)]">
                                      {title}
                                    </span>
                                    <Badge tone={res.isPublished ? 'success' : 'neutral'}>
                                      {res.isPublished
                                        ? t.admin.subjectsPage.statusPublished
                                        : t.admin.subjectsPage.statusDraft}
                                    </Badge>
                                    {format && <Badge tone="primary">{format}</Badge>}
                                  </div>
                                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--text-muted)]">
                                    {res.fileName && <span className="bh-bidi-auto">{res.fileName}</span>}
                                    {size && <span>{size}</span>}
                                    {dateStr && <span>{dateStr}</span>}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => void handleTogglePublish(res)}
                                    leadingIcon={
                                      res.isPublished ? (
                                        <EyeOff className="h-4 w-4" />
                                      ) : (
                                        <Eye className="h-4 w-4" />
                                      )
                                    }
                                  >
                                    {res.isPublished ? t.actions.unpublish : t.actions.publish}
                                  </Button>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => openEditModal(res)}
                                    leadingIcon={<Edit3 className="h-4 w-4" />}
                                  >
                                    {t.actions.edit}
                                  </Button>
                                  <Button
                                    variant="tertiary"
                                    size="sm"
                                    onClick={() => setDeleteTarget(res)}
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
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Create / Edit Resource Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingResource
            ? t.admin.resourcesPage.editTitle
            : t.admin.resourcesPage.createTitle
        }
        className="max-w-2xl max-h-[90dvh] overflow-y-auto"
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">
                {t.admin.resourcesPage.subject}
              </label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm((p) => ({ ...p, subjectId: e.target.value }))}
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
                required
              >
                <option value="">{t.admin.resourcesPage.subject}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {language === 'ar' ? s.nameAr : s.nameEn}
                  </option>
                ))}
              </select>
              {fieldErrors.subjectId && (
                <p role="alert" className="text-xs text-[var(--status-danger-text)]">
                  {fieldErrors.subjectId}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">
                {t.admin.resourcesPage.category}
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as ResourceCategory }))
                }
                className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
                required
              >
                {RESOURCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categories[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label={t.admin.resourcesPage.titleAr}
              value={form.titleAr}
              onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
              error={fieldErrors.titleAr}
              required
            />
            <TextField
              label={t.admin.resourcesPage.titleEn}
              value={form.titleEn}
              onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))}
              error={fieldErrors.titleEn}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label={t.admin.resourcesPage.descAr}
              value={form.descriptionAr ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))}
            />
            <TextField
              label={t.admin.resourcesPage.descEn}
              value={form.descriptionEn ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))}
            />
          </div>

          {/* File Picker, Progress Bar & Attached Metadata */}
          <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--text-primary)]">
                {t.admin.resourcesPage.fileUploadLabel}
              </span>
              <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium hover:bg-[var(--bg-surface-muted)]">
                {form.storagePath ? (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {uploadingFile
                    ? t.admin.resourcesPage.uploadingProgress
                    : form.storagePath
                      ? t.admin.resourcesPage.replaceFile
                      : t.admin.resourcesPage.chooseFile}
                </span>
                <input
                  type="file"
                  accept=".pdf,.html,.htm,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.zip,.txt,.csv,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => void handleFileUpload(e)}
                  disabled={uploadingFile}
                  className="sr-only"
                />
              </label>
            </div>

            {uploadingFile && (
              <div className="flex flex-col gap-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                  <div
                    className="h-full bg-[var(--accent-primary)] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.admin.resourcesPage.uploadingProgress} {uploadProgress}%
                </span>
              </div>
            )}

            {form.storagePath || form.driveFileId ? (
              <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-xs text-[var(--status-success-text)]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="bh-bidi-auto break-all">
                      {form.fileName || form.storagePath || form.driveFileId}
                    </span>
                    {attachedSizeLabel && <span>({attachedSizeLabel})</span>}
                  </div>
                  {form.storagePath && (
                    <span className="bh-bidi-auto opacity-85 break-all">
                      {t.admin.resourcesPage.storagePathLabel}: {form.storagePath}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                {t.admin.resourcesPage.noFileAttached}
              </p>
            )}

            {fieldErrors.storagePath && (
              <p role="alert" className="text-xs text-[var(--status-danger-text)]">
                {fieldErrors.storagePath}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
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

            <label className="inline-flex items-center gap-2.5 pt-4 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>{t.admin.resourcesPage.isPublished}</span>
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} disabled={uploadingFile}>
              {saving ? t.actions.saving : t.actions.save}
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
    </div>
  );
}
