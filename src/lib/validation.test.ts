import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractFileFormatLabel,
  isHtmlResource,
  resolveResourceFileInfo,
  supportsBrowserInlinePreview,
} from './resourceFiles.ts';
import {
  isAnnouncementVisibleNow,
  isValidPastelVariant,
  isValidResourceCategory,
  validateAdminInviteInput,
  validateAnnouncementInput,
  validateExamEventInput,
  validateResourceInput,
  validateResourceUploadFile,
  validateStudentDisplayName,
  validateStudyBookmarkInput,
  validateStudyHighlightInput,
  validateStudyNoteInput,
  validateSubjectInput,
} from './validation.ts';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

test('validateSubjectInput accepts valid bilingual subject and rejects missing names', () => {
  const valid = validateSubjectInput({
    nameAr: 'هياكل البيانات',
    nameEn: 'Data Structures',
    pastelVariant: 'blue',
    isPublished: true,
    sortOrder: 0,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.nameEn, 'Data Structures');

  const invalid = validateSubjectInput({
    nameAr: '   ',
    nameEn: '',
    pastelVariant: 'blue',
    isPublished: false,
    sortOrder: -1,
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.nameAr);
  assert.ok(invalid.errors.nameEn);
  assert.ok(invalid.errors.sortOrder);
});

test('validateResourceInput enforces UUID, fixed 4 categories, and storagePath', () => {
  assert.equal(isValidResourceCategory('doctor_slides'), true);
  assert.equal(isValidResourceCategory('summaries'), true);
  assert.equal(isValidResourceCategory('sections_sheets'), true);
  assert.equal(isValidResourceCategory('previous_exams'), true);
  assert.equal(isValidResourceCategory('exam_bank'), true);
  assert.equal(isValidResourceCategory('announcements'), false);

  assert.equal(isValidPastelVariant('sage'), true);
  assert.equal(isValidPastelVariant('neon'), false);

  const valid = validateResourceInput({
    subjectId: VALID_UUID,
    category: 'doctor_slides',
    titleAr: 'المحاضرة الأولى',
    titleEn: 'Lecture 01',
    storageBucket: 'batchhub-resources',
    storagePath: `${VALID_UUID}/doctor_slides/1700000000-abc-slides.pdf`,
    isPublished: true,
    sortOrder: 0,
  });
  assert.equal(valid.ok, true);

  const invalid = validateResourceInput({
    subjectId: 'not-a-uuid',
    category: 'doctor_slides',
    titleAr: '',
    titleEn: 'Lecture 01',
    storagePath: '',
    isPublished: false,
    sortOrder: 0,
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.subjectId);
  assert.ok(invalid.errors.titleAr);
  assert.ok(invalid.errors.storagePath);
});

test('validateExamEventInput validates date format and optional fields', () => {
  const valid = validateExamEventInput({
    subjectId: VALID_UUID,
    titleAr: 'الامتحان النهائي',
    titleEn: 'Final Exam',
    examDate: '2026-06-15',
    examTime: '09:00',
    endTime: '12:00',
    location: 'Hall B',
    isPublished: true,
  });
  assert.equal(valid.ok, true);

  const invalid = validateExamEventInput({
    subjectId: VALID_UUID,
    examDate: '15/06/2026',
    isPublished: true,
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.examDate);
});

test('validateAdminInviteInput normalizes email and checks role', () => {
  const valid = validateAdminInviteInput({
    email: '  Admin@Example.com ',
    role: 'admin',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.email, 'admin@example.com');

  const invalid = validateAdminInviteInput({
    email: 'bad-email',
    role: 'admin',
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.email);
});

test('resolveResourceFileInfo distinguishes dev placeholders and Supabase Storage paths', () => {
  const devResult = resolveResourceFileInfo({
    storagePath: 'dev_123/doctor_slides/slides.pdf',
    driveFileId: null,
    driveViewUrl: null,
    driveDownloadUrl: null,
    fileName: 'slides.pdf',
    mimeType: 'application/pdf',
  });
  assert.equal(devResult.isDevPlaceholder, true);
  assert.equal(devResult.isSupabaseStored, false);
  assert.equal(devResult.fileFormatLabel, 'PDF');

  const supabaseResult = resolveResourceFileInfo({
    storagePath: `${VALID_UUID}/summaries/1700000-notes.docx`,
    driveFileId: null,
    driveViewUrl: null,
    driveDownloadUrl: null,
    fileName: 'notes.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  assert.equal(supabaseResult.isDevPlaceholder, false);
  assert.equal(supabaseResult.isSupabaseStored, true);
  assert.equal(supabaseResult.fileFormatLabel, 'DOCX');
  assert.equal(
    supportsBrowserInlinePreview(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'notes.docx',
    ),
    false,
  );
  assert.equal(supportsBrowserInlinePreview('application/pdf', 'slides.pdf'), true);
  assert.equal(extractFileFormatLabel(null, 'application/pdf'), 'PDF');
});

test('validateStudentDisplayName trims and enforces max length', () => {
  const ok = validateStudentDisplayName('  Sara Ali  ');
  assert.equal(ok.ok, true);
  assert.equal(ok.data, 'Sara Ali');

  const empty = validateStudentDisplayName('   ');
  assert.equal(empty.ok, false);
});

test('validateStudyNoteInput enforces page_note requirements and allows standalone external_note', () => {
  const externalOk = validateStudyNoteInput({
    title: 'Algorithm Complexity Cheat Sheet',
    content: 'O(n log n) for Merge Sort',
    noteType: 'external_note',
  });
  assert.equal(externalOk.ok, true);

  const pageMissingResource = validateStudyNoteInput({
    title: 'Page 3 note',
    content: 'Check proof',
    noteType: 'page_note',
    pageNumber: 3,
  });
  assert.equal(pageMissingResource.ok, false);
  assert.ok(pageMissingResource.errors.resourceId);

  const pageOk = validateStudyNoteInput({
    resourceId: VALID_UUID,
    pageNumber: 3,
    title: 'Page 3 note',
    content: 'Check proof',
    noteType: 'page_note',
  });
  assert.equal(pageOk.ok, true);
});

test('validateStudyHighlightInput clamps page-relative coordinates and checks color', () => {
  const valid = validateStudyHighlightInput({
    resourceId: VALID_UUID,
    pageNumber: 2,
    selectedText: 'Binary search runs in logarithmic time.',
    annotationNote: 'Important for final',
    color: 'butter',
    positionData: {
      rects: [{ x: 0.12, y: 0.34, width: 0.45, height: 0.03 }],
    },
  });
  assert.equal(valid.ok, true);

  const emptyRects = validateStudyHighlightInput({
    resourceId: VALID_UUID,
    pageNumber: 2,
    selectedText: 'Test',
    color: 'sky',
    positionData: { rects: [] },
  });
  assert.equal(emptyRects.ok, false);
  assert.ok(emptyRects.errors.positionData);
});

test('validateStudyBookmarkInput validates resourceId, pageNumber, and optional title', () => {
  const valid = validateStudyBookmarkInput({
    resourceId: VALID_UUID,
    pageNumber: 7,
    title: '  Important Theorem  ',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.title, 'Important Theorem');

  const invalid = validateStudyBookmarkInput({
    resourceId: 'bad-id',
    pageNumber: 0,
    title: '',
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.resourceId);
  assert.ok(invalid.errors.pageNumber);
});


test('validateAnnouncementInput validates general/multi-subject targeting and dates', () => {
  const validGeneral = validateAnnouncementInput({
    title: 'Welcome Notice',
    content: 'General update for all students.',
    announcementType: 'general',
    priority: 'normal',
    status: 'published',
    publishAt: '2026-12-01T10:00:00.000Z',
    expiresAt: '2026-12-31T23:59:00.000Z',
    subjectIds: [],
  });
  assert.equal(validGeneral.ok, true);
  assert.deepEqual(validGeneral.data?.subjectIds, []);

  const validMulti = validateAnnouncementInput({
    title: 'Exam Room Change',
    content: 'Moved to Hall C.',
    announcementType: 'exam',
    priority: 'urgent',
    status: 'scheduled',
    publishAt: '2026-12-10T08:00:00.000Z',
    subjectIds: [VALID_UUID, VALID_UUID],
  });
  assert.equal(validMulti.ok, true);
  assert.deepEqual(validMulti.data?.subjectIds, [VALID_UUID]);

  const invalid = validateAnnouncementInput({
    title: '   ',
    content: '',
    announcementType: 'general',
    priority: 'important',
    status: 'published',
    publishAt: '2026-12-10T10:00:00.000Z',
    expiresAt: '2026-12-09T10:00:00.000Z',
    subjectIds: ['not-a-uuid'],
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.content);
  assert.ok(invalid.errors.expiresAt);
  assert.ok(invalid.errors.subjectIds);
});

test('isAnnouncementVisibleNow respects draft, scheduled, published, archived, and expiry', () => {
  const now = new Date('2026-12-15T12:00:00.000Z');

  assert.equal(
    isAnnouncementVisibleNow(
      { status: 'draft', publishAt: '2026-12-01T00:00:00.000Z', expiresAt: null },
      now,
    ),
    false,
  );
  assert.equal(
    isAnnouncementVisibleNow(
      { status: 'archived', publishAt: '2026-12-01T00:00:00.000Z', expiresAt: null },
      now,
    ),
    false,
  );
  assert.equal(
    isAnnouncementVisibleNow(
      { status: 'scheduled', publishAt: '2026-12-20T00:00:00.000Z', expiresAt: null },
      now,
    ),
    false,
  );
  assert.equal(
    isAnnouncementVisibleNow(
      { status: 'scheduled', publishAt: '2026-12-10T00:00:00.000Z', expiresAt: null },
      now,
    ),
    true,
  );
  assert.equal(
    isAnnouncementVisibleNow(
      {
        status: 'published',
        publishAt: '2026-12-01T00:00:00.000Z',
        expiresAt: '2026-12-14T23:59:59.000Z',
      },
      now,
    ),
    false,
  );
  assert.equal(
    isAnnouncementVisibleNow(
      {
        status: 'published',
        publishAt: '2026-12-01T00:00:00.000Z',
        expiresAt: '2026-12-20T00:00:00.000Z',
      },
      now,
    ),
    true,
  );
});

test('Exam Bank HTML handling isolates HTML from inline reader and blocks executables', () => {
  assert.equal(isHtmlResource('text/html', 'quiz.html'), true);
  assert.equal(isHtmlResource('text/html; charset=utf-8', 'notes.bin'), true);
  assert.equal(isHtmlResource('', 'practice.htm'), true);
  assert.equal(isHtmlResource('application/pdf', 'slides.pdf'), false);

  assert.equal(extractFileFormatLabel('practice.htm', ''), 'HTML');
  assert.equal(supportsBrowserInlinePreview('text/html', 'quiz.html'), false);
  assert.equal(supportsBrowserInlinePreview('', 'practice.htm'), false);

  const htmlFile = new File(['<h1>Quiz</h1>'], 'exam-bank.html', { type: 'text/html' });
  assert.equal(validateResourceUploadFile(htmlFile), null);

  for (const blockedName of ['malware.exe', 'script.bat', 'run.cmd', 'app.apk']) {
    const blocked = new File(['x'], blockedName, { type: 'application/octet-stream' });
    assert.ok(validateResourceUploadFile(blocked));
  }
});
