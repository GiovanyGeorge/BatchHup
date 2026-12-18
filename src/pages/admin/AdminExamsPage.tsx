import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Clock, Edit3, Eye, EyeOff, MapPin, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import { formatExamTimeRange, formatReadableDate } from '@/lib/date';
import { validateExamEventInput, type ExamEventInput } from '@/lib/validation';
import { adminDataClient, DataAccessError } from '@/services/data';
import type { ExamEvent, Subject } from '@/types/domain';

type ExamTab = 'upcoming' | 'previous' | 'all';

const emptyExamForm: ExamEventInput = {
  subjectId: '',
  titleAr: '',
  titleEn: '',
  examDate: '',
  examTime: '',
  endTime: '',
  location: '',
  isPublished: true,
};

export function AdminExamsPage() {
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [exams, setExams] = useState<ExamEvent[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ExamTab>('upcoming');
  const [subjectFilter, setSubjectFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamEvent | null>(null);
  const [form, setForm] = useState<ExamEventInput>(emptyExamForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ExamEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [examRows, subjectRows] = await Promise.all([
        adminDataClient.listAllExamEvents(),
        adminDataClient.listAllSubjects(),
      ]);
      setExams(examRows);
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

  const subjectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of subjects) {
      map.set(s.id, language === 'ar' ? s.nameAr : s.nameEn);
    }
    return map;
  }, [subjects, language]);

  const filteredExams = useMemo(() => {
    return exams.filter((ev) => {
      if (subjectFilter && ev.subjectId !== subjectFilter) return false;
      if (activeTab === 'upcoming' && ev.examDate < todayIso) return false;
      if (activeTab === 'previous' && ev.examDate >= todayIso) return false;
      return true;
    });
  }, [exams, subjectFilter, activeTab, todayIso]);

  const openCreateModal = () => {
    setEditingExam(null);
    setForm({
      ...emptyExamForm,
      subjectId: subjectFilter || subjects[0]?.id || '',
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (ev: ExamEvent) => {
    setEditingExam(ev);
    setForm({
      subjectId: ev.subjectId,
      titleAr: ev.titleAr ?? '',
      titleEn: ev.titleEn ?? '',
      examDate: ev.examDate,
      examTime: ev.examTime ?? '',
      endTime: ev.endTime ?? '',
      location: ev.location ?? '',
      isPublished: ev.isPublished,
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const validated = validateExamEventInput(form);
    if (!validated.ok || !validated.data) {
      setFieldErrors(validated.errors);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    try {
      if (editingExam) {
        await adminDataClient.updateExamEvent(editingExam.id, validated.data);
      } else {
        await adminDataClient.createExamEvent(validated.data);
      }
      setModalOpen(false);
      showToast(t.admin.examsPage.saved, 'success');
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

  const handleTogglePublish = async (ev: ExamEvent) => {
    try {
      await adminDataClient.updateExamEvent(ev.id, {
        subjectId: ev.subjectId,
        titleAr: ev.titleAr,
        titleEn: ev.titleEn,
        examDate: ev.examDate,
        examTime: ev.examTime,
        endTime: ev.endTime,
        location: ev.location,
        isPublished: !ev.isPublished,
      });
      showToast(t.admin.examsPage.statusUpdated, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminDataClient.deleteExamEvent(deleteTarget.id);
      setDeleteTarget(null);
      showToast(t.admin.examsPage.deleted, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.examsPage.title}
        subtitle={t.admin.examsPage.subtitle}
        actions={
          <Button
            variant="primary"
            onClick={openCreateModal}
            disabled={subjects.length === 0}
            leadingIcon={<Plus className="h-4 w-4" />}
          >
            {t.admin.examsPage.addNew}
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5">
          {(['upcoming', 'previous', 'all'] as ExamTab[]).map((tab) => (
            <Button
              key={tab}
              variant={activeTab === tab ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'upcoming'
                ? t.admin.examsPage.upcomingTab
                : tab === 'previous'
                  ? t.admin.examsPage.previousTab
                  : t.admin.examsPage.allTab}
            </Button>
          ))}
        </div>

        <select
          aria-label={t.admin.examsPage.subject}
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm"
        >
          <option value="">{t.admin.resourcesPage.allSubjects}</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {language === 'ar' ? s.nameAr : s.nameEn}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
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
          icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
          title={t.admin.examsPage.needSubjectFirst}
          description={t.admin.subjectsPage.emptyDescription}
        />
      ) : filteredExams.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
          title={t.admin.examsPage.emptyTitle}
          description={t.admin.examsPage.emptyDescription}
          action={
            <Button variant="primary" onClick={openCreateModal} leadingIcon={<Plus className="h-4 w-4" />}>
              {t.admin.examsPage.addNew}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filteredExams.map((ev) => {
            const subjectName = subjectMap.get(ev.subjectId) ?? '—';
            const title =
              language === 'ar' ? ev.titleAr || ev.titleEn : ev.titleEn || ev.titleAr;
            const dateLabel = formatReadableDate(ev.examDate, language) ?? ev.examDate;
            const timeRange = formatExamTimeRange(ev.examTime, ev.endTime);

            return (
              <article
                key={ev.id}
                className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)] md:flex-row md:items-center md:justify-between"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[var(--text-primary)]">
                      {title || subjectName}
                    </h3>
                    <Badge tone="primary">{dateLabel}</Badge>
                    <Badge tone={ev.isPublished ? 'success' : 'neutral'}>
                      {ev.isPublished
                        ? t.admin.subjectsPage.statusPublished
                        : t.admin.subjectsPage.statusDraft}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                    {title && <span>{subjectName}</span>}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                      <span>{timeRange ?? t.calendar.tbd}</span>
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                        <span>{ev.location}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleTogglePublish(ev)}
                    leadingIcon={
                      ev.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />
                    }
                  >
                    {ev.isPublished ? t.actions.unpublish : t.actions.publish}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(ev)}
                    leadingIcon={<Edit3 className="h-4 w-4" />}
                  >
                    {t.actions.edit}
                  </Button>
                  <Button
                    variant="tertiary"
                    size="sm"
                    onClick={() => setDeleteTarget(ev)}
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

      {/* Create / Edit Exam Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExam ? t.admin.examsPage.editTitle : t.admin.examsPage.createTitle}
        className="max-w-xl max-h-[90dvh] overflow-y-auto"
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-primary)]">
              {t.admin.examsPage.subject}
            </label>
            <select
              value={form.subjectId}
              onChange={(e) => setForm((p) => ({ ...p, subjectId: e.target.value }))}
              className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
              required
            >
              <option value="">{t.admin.examsPage.subject}</option>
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label={t.admin.examsPage.titleAr}
              value={form.titleAr ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
              error={fieldErrors.titleAr}
            />
            <TextField
              label={t.admin.examsPage.titleEn}
              value={form.titleEn ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))}
              error={fieldErrors.titleEn}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TextField
              label={t.admin.examsPage.examDate}
              type="date"
              value={form.examDate}
              onChange={(e) => setForm((p) => ({ ...p, examDate: e.target.value }))}
              error={fieldErrors.examDate}
              required
            />
            <TextField
              label={t.admin.examsPage.startTime}
              type="time"
              value={form.examTime ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, examTime: e.target.value }))}
              error={fieldErrors.examTime}
            />
            <TextField
              label={t.admin.examsPage.endTime}
              type="time"
              value={form.endTime ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
              error={fieldErrors.endTime}
            />
          </div>

          <TextField
            label={t.admin.examsPage.location}
            value={form.location ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            error={fieldErrors.location}
          />

          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            <span>{t.admin.examsPage.isPublished}</span>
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
        isLoading={deleting}
      />
    </div>
  );
}
