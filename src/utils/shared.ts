import { FieldType, TemplateField } from '../types';

export const STORAGE_KEY = 'appData';

export const FIELD_TYPES: FieldType[] = ['text', 'cpf', 'date', 'employee'];
export const FILLABLE_FIELD_TYPES: FieldType[] = ['text', 'cpf'];

export const normalizeFieldType = (value: unknown): FieldType =>
  FIELD_TYPES.includes(value as FieldType) ? (value as FieldType) : 'text';

export const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const now = () => Date.now();

export const normalizeKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);

export const generateFieldKey = (
  label: string,
  existingFields: Array<Pick<TemplateField, 'id' | 'key' | 'label'>>,
  editingFieldId?: string | null
): string => {
  const base = normalizeKey(label);
  if (!base) return '';
  const editingField = editingFieldId ? existingFields.find((field) => field.id === editingFieldId) : null;
  if (editingField && editingField.label.trim() === label.trim()) return editingField.key;
  const taken = new Set(existingFields.filter((field) => field.id !== editingFieldId).map((field) => field.key));
  if (!taken.has(base)) return base;
  let suffix = 2;
  let candidate = withSuffix(base, suffix);
  while (taken.has(candidate)) {
    suffix += 1;
    candidate = withSuffix(base, suffix);
  }
  return candidate;
};

const withSuffix = (base: string, suffix: number) => {
  const tail = `_${suffix}`;
  return `${base.slice(0, Math.max(1, 40 - tail.length))}${tail}`;
};

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const placeholderForKey = (key: string) => `<<${key}>>`;

export const legacyPlaceholderForKey = (key: string) => `{{${key}}}`;

export const escapeHtmlPlaceholder = (placeholder: string) =>
  placeholder.replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const placeholderForContent = (field: Pick<TemplateField, 'key' | 'placeholder'>) =>
  escapeHtmlPlaceholder(field.placeholder || placeholderForKey(field.key));

export const placeholderVariants = (field: Pick<TemplateField, 'key' | 'placeholder'>) => {
  const canonical = field.placeholder || placeholderForKey(field.key);
  const escaped = escapeHtmlPlaceholder(canonical);
  const legacy = legacyPlaceholderForKey(field.key);
  return Array.from(new Set([escaped, canonical, legacy]));
};

export const contentContainsPlaceholder = (content: string, field: Pick<TemplateField, 'key' | 'placeholder'>) =>
  placeholderVariants(field).some((variant) => content.includes(variant));

export const replaceFieldPlaceholder = (
  content: string,
  field: Pick<TemplateField, 'key' | 'placeholder'>,
  value: string
) => placeholderVariants(field).reduce((result, variant) => result.split(variant).join(value), content);

export const isQuillEmpty = (html: string) => {
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim();
  return text.length === 0;
};
