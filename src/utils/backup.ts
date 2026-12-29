import { AppData, DEFAULT_STATE, Employee, Template, TemplateField } from '../types';
import { STORAGE_KEY, contentContainsPlaceholder, normalizeFieldType } from './shared';
import { sanitizeData, setAppData } from './storage';

export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_APP_ID = 'editor-automatico';

export interface BackupPayload {
  formatVersion: number;
  application: string;
  exportedAt: string;
  data: {
    employees: Employee[];
    fields: TemplateField[];
    templates: Template[];
    settings: { configured: boolean };
  };
}

const isRecord = (value: unknown): value is Record<string, any> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

const validateEmployees = (raw: unknown): Employee[] | string => {
  if (!Array.isArray(raw)) return 'A lista de funcionários é inválida.';
  const ids = new Set<string>();
  const employees: Employee[] = [];
  for (const item of raw) {
    if (!isRecord(item)) return 'Há funcionários inválidos no arquivo.';
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) return 'Há funcionários incompletos no arquivo.';
    if (typeof item.position !== 'string') return 'Há funcionários com cargo inválido.';
    if (ids.has(item.id)) return 'Há funcionários com identificadores duplicados.';
    ids.add(item.id);
    employees.push({ id: item.id, name: item.name.trim(), position: item.position.trim() });
  }
  return employees;
};

const validateFields = (raw: unknown): TemplateField[] | string => {
  if (!Array.isArray(raw)) return 'A lista de campos é inválida.';
  const ids = new Set<string>();
  const keys = new Set<string>();
  const fields: TemplateField[] = [];
  for (const item of raw) {
    if (!isRecord(item)) return 'Há campos inválidos no arquivo.';
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.key) || !isNonEmptyString(item.label)) {
      return 'Há campos incompletos no arquivo.';
    }
    if (typeof item.placeholder !== 'string' || typeof item.type !== 'string') return 'Há campos com tipo ou placeholder inválido.';
    if (typeof item.appendMode !== 'boolean' || typeof item.required !== 'boolean') return 'Há campos com configuração inválida.';
    if (ids.has(item.id)) return 'Há campos com identificadores duplicados.';
    if (keys.has(item.key)) return 'Há campos com chaves duplicadas.';
    ids.add(item.id);
    keys.add(item.key);
    fields.push({
      id: item.id,
      key: item.key,
      label: item.label.trim(),
      placeholder: item.placeholder,
      type: normalizeFieldType(item.type),
      appendMode: item.appendMode,
      required: item.required
    });
  }
  return fields;
};

const validateTemplates = (raw: unknown, fields: TemplateField[]): Template[] | string => {
  if (!Array.isArray(raw)) return 'A lista de modelos é inválida.';
  const fieldIdsSet = new Set(fields.map((field) => field.id));
  const ids = new Set<string>();
  const templates: Template[] = [];
  for (const item of raw) {
    if (!isRecord(item)) return 'Há modelos inválidos no arquivo.';
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) return 'Há modelos incompletos no arquivo.';
    if (typeof item.content !== 'string' || typeof item.description !== 'string') return 'Há modelos com conteúdo inválido.';
    const headerContent = typeof item.headerContent === 'string' ? item.headerContent : '<p></p>';
    const footerContent = typeof item.footerContent === 'string' ? item.footerContent : '<p></p>';
    if (typeof item.createdAt !== 'number' || typeof item.updatedAt !== 'number') return 'Há modelos com metadados inválidos.';
    if (!Array.isArray(item.fieldIds) || !item.fieldIds.every((id: unknown) => typeof id === 'string')) {
      return 'Há modelos com referências de campos inválidas.';
    }
    if (ids.has(item.id)) return 'Há modelos com identificadores duplicados.';
    if (new Set(item.fieldIds).size !== item.fieldIds.length) return 'Há modelos com referências de campos duplicadas.';
    const referenced = new Set<string>(item.fieldIds);
    for (const id of referenced) {
      if (!fieldIdsSet.has(id)) return 'Há modelos referenciando campos inexistentes.';
    }
    const combined = [item.content, headerContent, footerContent].join('');
    for (const field of fields) {
      if (contentContainsPlaceholder(combined, field) && !referenced.has(field.id)) {
        return 'Há modelos com placeholders sem referência de campo correspondente.';
      }
    }
    ids.add(item.id);
    templates.push({
      id: item.id,
      name: item.name.trim(),
      description: item.description,
      content: item.content,
      headerContent,
      footerContent,
      fieldIds: Array.from(referenced),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    });
  }
  return templates;
};

export const createBackupPayload = async (): Promise<BackupPayload> => {
  const result = await chrome.storage.local.get([STORAGE_KEY]);
  const stored = result[STORAGE_KEY];
  const data = sanitizeData(stored);
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    application: BACKUP_APP_ID,
    exportedAt: new Date().toISOString(),
    data: {
      employees: data.employees,
      fields: data.fields,
      templates: data.templates,
      settings: { configured: Boolean(stored?.settings?.configured ?? data.settings.configured) }
    }
  };
};

export const downloadBackup = (payload: BackupPayload): string => {
  const date = new Date().toISOString().slice(0, 10);
  const filename = `editor-automatico-backup-${date}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
};

export const parseBackupJson = (text: string): { data: AppData } | { error: string } => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: 'O arquivo não contém um JSON válido.' };
  }
  if (!isRecord(parsed)) return { error: 'O formato do arquivo de backup é inválido.' };
  if (parsed.formatVersion !== BACKUP_FORMAT_VERSION) return { error: 'A versão do arquivo de backup não é suportada.' };
  if (parsed.application !== BACKUP_APP_ID) return { error: 'Este arquivo não pertence à extensão Editor Automático.' };
  if (typeof parsed.exportedAt !== 'string' || Number.isNaN(Date.parse(parsed.exportedAt))) {
    return { error: 'A data de exportação do backup é inválida.' };
  }
  if (!isRecord(parsed.data)) return { error: 'Os dados do backup estão ausentes ou inválidos.' };

  const employees = validateEmployees(parsed.data.employees);
  if (typeof employees === 'string') return { error: employees };
  const fields = validateFields(parsed.data.fields);
  if (typeof fields === 'string') return { error: fields };
  const templates = validateTemplates(parsed.data.templates, fields);
  if (typeof templates === 'string') return { error: templates };
  const configured = parsed.data.settings === undefined
    ? true
    : isRecord(parsed.data.settings) && typeof parsed.data.settings.configured === 'boolean'
      ? parsed.data.settings.configured
      : null;
  if (configured === null) return { error: 'As configurações do backup são inválidas.' };

  return {
    data: {
      employees,
      fields,
      templates,
      state: { ...DEFAULT_STATE },
      settings: { configured }
    }
  };
};

export const restoreBackup = async (data: AppData): Promise<AppData> =>
  setAppData({ ...data, state: { ...DEFAULT_STATE }, settings: { configured: true } });
