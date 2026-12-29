import { AppData, DEFAULT_DATA, DEFAULT_STATE, Employee, Template, TemplateField } from '../types';
import {
  STORAGE_KEY,
  createId,
  escapeHtmlPlaceholder,
  generateFieldKey,
  legacyPlaceholderForKey,
  normalizeFieldType,
  normalizeKey,
  now,
  placeholderForKey
} from './shared';

const ensureField = (field: any, index: number): TemplateField | null => {
  if (!field || typeof field !== 'object') return null;
  const label = String(field.label || field.name || `Campo ${index + 1}`).trim();
  const keyBase = normalizeKey(field.key || field.id || label) || `campo_${index + 1}`;
  const type = normalizeFieldType(field.type);
  return {
    id: typeof field.id === 'string' && field.id ? field.id : createId('field'),
    key: keyBase,
    label,
    placeholder: placeholderForKey(keyBase),
    type,
    appendMode: Boolean(field.appendMode),
    required: field.required !== false
  };
};

const collectLegacyPlaceholders = (field: any, key: string): string[] => {
  const sources = [field?.key, field?.id, field?.placeholder];
  const variants: string[] = [];
  sources.forEach((source) => {
    if (typeof source !== 'string' || !source) return;
    const extracted = source
      .replace(/^&lt;&lt;/, '')
      .replace(/&gt;&gt;$/, '')
      .replace(/^\{\{/, '')
      .replace(/\}\}$/, '')
      .replace(/^<</, '')
      .replace(/>>$/, '');
    const normalized = normalizeKey(extracted);
    if (!normalized) return;
    variants.push(legacyPlaceholderForKey(normalized));
    variants.push(placeholderForKey(normalized));
    variants.push(escapeHtmlPlaceholder(placeholderForKey(normalized)));
  });
  variants.push(legacyPlaceholderForKey(key));
  variants.push(placeholderForKey(key));
  variants.push(escapeHtmlPlaceholder(placeholderForKey(key)));
  return Array.from(new Set(variants));
};

const migrateContent = (content: string, replacements: Map<string, string>): string => {
  let next = content;
  Array.from(replacements.entries())
    .sort((a, b) => b[0].length - a[0].length)
    .forEach(([from, to]) => {
      if (next.includes(from)) next = next.split(from).join(to);
    });
  return next;
};

const ensureTemplate = (template: any, index: number, validFieldIds: Set<string>): Template | null => {
  if (!template || typeof template !== 'object') return null;
  const name = String(template.name || `Modelo ${index + 1}`).trim();
  const content = typeof template.content === 'string' ? template.content : '<p></p>';
  const headerContent = typeof template.headerContent === 'string' ? template.headerContent : '<p></p>';
  const footerContent = typeof template.footerContent === 'string' ? template.footerContent : '<p></p>';
  const fieldIds = Array.isArray(template.fieldIds)
    ? template.fieldIds.filter((id: any) => typeof id === 'string' && validFieldIds.has(id))
    : Array.isArray(template.fields)
      ? template.fields.map((f: any) => f?.id).filter((id: any) => typeof id === 'string' && validFieldIds.has(id))
      : [];
  return {
    id: typeof template.id === 'string' && template.id ? template.id : createId('template'),
    name,
    description: typeof template.description === 'string' ? template.description : '',
    content,
    headerContent,
    footerContent,
    fieldIds,
    createdAt: typeof template.createdAt === 'number' ? template.createdAt : now(),
    updatedAt: typeof template.updatedAt === 'number' ? template.updatedAt : now()
  };
};

const ensureEmployee = (employee: any): Employee | null => {
  if (!employee || typeof employee !== 'object') return null;
  const name = String(employee.name || '').trim();
  const position = String(employee.position || '').trim();
  if (!name) return null;
  return {
    id: typeof employee.id === 'string' && employee.id ? employee.id : createId('employee'),
    name,
    position
  };
};

export const sanitizeData = (input: any): AppData => {
  const raw = input && typeof input === 'object' ? input : {};
  const rawFields = Array.isArray(raw.fields) ? raw.fields : [];
  const fields: TemplateField[] = [];
  const replacements = new Map<string, string>();

  rawFields.forEach((field: any, index: number) => {
    const normalized = ensureField(field, index);
    if (!normalized) return;
    const key = generateFieldKey(normalized.label, fields, null) || `campo_${index + 1}`;
    normalized.key = key;
    normalized.placeholder = placeholderForKey(key);
    fields.push(normalized);
    collectLegacyPlaceholders(field, key).forEach((variant) => {
      replacements.set(variant, escapeHtmlPlaceholder(normalized.placeholder));
    });
  });

  const fieldIds = new Set(fields.map((f) => f.id));

  const templates = (Array.isArray(raw.templates) ? raw.templates : [])
    .map((t: any, i: number) => {
      const template = ensureTemplate(t, i, fieldIds);
      if (!template) return null;
      template.content = migrateContent(template.content, replacements);
      template.headerContent = migrateContent(template.headerContent, replacements);
      template.footerContent = migrateContent(template.footerContent, replacements);
      return template;
    })
    .filter((t: Template | null): t is Template => Boolean(t));

  const employees = (Array.isArray(raw.employees) ? raw.employees : [])
    .map(ensureEmployee)
    .filter((e: Employee | null): e is Employee => Boolean(e));

  const stateRaw = raw.state && typeof raw.state === 'object' ? raw.state : {};
  const selectedTemplateId = typeof stateRaw.selectedTemplateId === 'string' && templates.some((t) => t.id === stateRaw.selectedTemplateId)
    ? stateRaw.selectedTemplateId
    : null;
  const selectedEmployeeId = typeof stateRaw.selectedEmployeeId === 'string' && employees.some((e) => e.id === stateRaw.selectedEmployeeId)
    ? stateRaw.selectedEmployeeId
    : null;
  const filledFieldsRaw = stateRaw.filledFields && typeof stateRaw.filledFields === 'object' ? stateRaw.filledFields : {};
  const filledFields: Record<string, string> = {};
  Object.keys(filledFieldsRaw).forEach((key) => {
    if (fieldIds.has(key) && typeof filledFieldsRaw[key] === 'string') filledFields[key] = filledFieldsRaw[key];
  });

  const configured = Boolean(raw.settings?.configured || templates.length > 0 || fields.length > 0 || employees.length > 0);

  return {
    fields,
    templates,
    employees,
    state: {
      selectedTemplateId,
      filledFields,
      isEditing: Boolean(stateRaw.isEditing && selectedTemplateId),
      selectedEmployeeId
    },
    settings: {
      configured
    }
  };
};

export const getAppData = async (): Promise<AppData> => {
  const result = await chrome.storage.local.get([STORAGE_KEY]);
  const stored = result[STORAGE_KEY];
  if (stored) return sanitizeData(stored);

  const legacy = await chrome.storage.local.get(['extensionState', 'employees']);
  if (legacy.extensionState || legacy.employees) {
    const migrated = sanitizeData({
      ...DEFAULT_DATA,
      employees: Array.isArray(legacy.employees) ? legacy.employees : [],
      state: {
        ...DEFAULT_STATE,
        filledFields: {},
        isEditing: false,
        selectedTemplateId: null,
        selectedEmployeeId: null
      },
      settings: { configured: Array.isArray(legacy.employees) && legacy.employees.length > 0 }
    });
    await chrome.storage.local.set({ [STORAGE_KEY]: migrated });
    return migrated;
  }

  await chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_DATA });
  return DEFAULT_DATA;
};

export const setAppData = async (data: AppData): Promise<AppData> => {
  const sanitized = sanitizeData(data);
  await chrome.storage.local.set({ [STORAGE_KEY]: sanitized });
  return sanitized;
};

export const updateAppData = async (updater: (current: AppData) => AppData): Promise<AppData> => {
  const current = await getAppData();
  return setAppData(updater(current));
};

export const getTemplateById = (data: AppData, id: string | null) => data.templates.find((t) => t.id === id) || null;
export const getEmployeeById = (data: AppData, id: string | null) => data.employees.find((e) => e.id === id) || null;
export const getFieldById = (data: AppData, id: string) => data.fields.find((f) => f.id === id) || null;
export const getTemplateFields = (data: AppData, template: Template) => template.fieldIds.map((id) => data.fields.find((f) => f.id === id)).filter((f): f is TemplateField => Boolean(f));
