export type PageAnnotationTool = 'select' | 'pen' | 'highlight' | 'text' | 'eraser';

export interface DrawPoint {
  x: number; // Normalized 0..1 relative to page width
  y: number; // Normalized 0..1 relative to page height
}

export interface DrawStroke {
  id: string;
  color: string;
  width: number; // Normalized thickness relative to base 1000px width
  points: DrawPoint[];
}

export interface AreaHighlight {
  id: string;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextAnnotation {
  id: string;
  color: string;
  x: number;
  y: number;
  text: string;
}

export interface PageAnnotationData {
  strokes: DrawStroke[];
  boxes: AreaHighlight[];
  texts: TextAnnotation[];
}

export const EMPTY_PAGE_ANNOTATIONS: PageAnnotationData = {
  strokes: [],
  boxes: [],
  texts: [],
};

export const ANNOTATION_COLORS: Array<{ key: string; hex: string; label: string }> = [
  { key: 'ink', hex: '#18212f', label: 'Ink' },
  { key: 'royal', hex: '#3858d6', label: 'Royal Blue' },
  { key: 'butter', hex: '#f2c94c', label: 'Butter' },
  { key: 'mint', hex: '#2f9e6f', label: 'Mint' },
  { key: 'peach', hex: '#e07a3c', label: 'Peach' },
  { key: 'lavender', hex: '#7c62d6', label: 'Lavender' },
];

function getStorageKey(resourceId: string, pageNumber: number): string {
  return `batchhub.page_annotations.${resourceId}.${pageNumber}`;
}

export function loadPageAnnotations(
  resourceId: string,
  pageNumber: number,
): PageAnnotationData {
  try {
    const raw = window.localStorage.getItem(getStorageKey(resourceId, pageNumber));
    if (!raw) return EMPTY_PAGE_ANNOTATIONS;
    const parsed = JSON.parse(raw) as Partial<PageAnnotationData>;
    return {
      strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
      boxes: Array.isArray(parsed.boxes) ? parsed.boxes : [],
      texts: Array.isArray(parsed.texts) ? parsed.texts : [],
    };
  } catch {
    return EMPTY_PAGE_ANNOTATIONS;
  }
}

export function savePageAnnotations(
  resourceId: string,
  pageNumber: number,
  data: PageAnnotationData,
): void {
  try {
    const key = getStorageKey(resourceId, pageNumber);
    if (data.strokes.length === 0 && data.boxes.length === 0 && data.texts.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return `rgba(242, 201, 76, ${alpha})`;
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
