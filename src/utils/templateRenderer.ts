import { Template, TemplateField } from '../types';
import { escapeHtml, placeholderForKey, placeholderForContent, replaceFieldPlaceholder, isQuillEmpty } from './shared';
import { formatCPF } from './formatCPF';
import { formatDateLong } from './formatters';

export const getFieldPlaceholder = (field: TemplateField) => field.placeholder || placeholderForKey(field.key);

export const applyFieldValue = (field: TemplateField, value: string) => {
  if (field.type === 'cpf') return formatCPF(value);
  if (field.type === 'date') return formatDateLong(value);
  return value;
};

const replaceTemplatePlaceholders = (
  content: string,
  fields: TemplateField[],
  filledFields: Record<string, string>,
  employeeName?: string
) => {
  let result = content || '';
  fields.forEach((field) => {
    const rawValue = field.type === 'employee'
      ? (employeeName || filledFields[field.id] || '')
      : field.type === 'date'
        ? (filledFields[field.id] || formatDateLong())
        : (filledFields[field.id] || '');
    const value = rawValue ? escapeHtml(applyFieldValue(field, rawValue)) : placeholderForContent(field);
    result = replaceFieldPlaceholder(result, field, value);
  });
  return result;
};

export const renderTemplateContent = (
  template: Template,
  fields: TemplateField[],
  filledFields: Record<string, string>,
  employeeName?: string
) => {
  return replaceTemplatePlaceholders(template.content || '', fields, filledFields, employeeName);
};

export const renderTemplateHtml = (
  template: Template,
  fields: TemplateField[],
  filledFields: Record<string, string>,
  employeeName?: string
) => {
  const body = renderTemplateContent(template, fields, filledFields, employeeName);
  const header = replaceTemplatePlaceholders(template.headerContent || '<p></p>', fields, filledFields, employeeName);
  const footer = replaceTemplatePlaceholders(template.footerContent || '<p></p>', fields, filledFields, employeeName);
  const hasHeader = !isQuillEmpty(header);
  const hasFooter = !isQuillEmpty(footer);
  if (!hasHeader && !hasFooter) {
    return `<div class="model-document"><div class="document-body">${body}</div></div>`;
  }
  return `<div class="model-document">
    <table class="document-layout">
      ${hasHeader ? `<thead><tr><td><div class="document-header">${header}</div></td></tr></thead>` : ''}
      <tbody><tr><td><div class="document-body">${body}</div></td></tr></tbody>
      ${hasFooter ? `<tfoot><tr><td><div class="document-footer">${footer}</div></td></tr></tfoot>` : ''}
    </table>
  </div>`;
};

export const isTemplateComplete = (fields: TemplateField[], filledFields: Record<string, string>, selectedEmployeeId?: string | null) => {
  return fields.every((field) => {
    if (!field.required) return true;
    if (field.type === 'date') return true;
    if (field.type === 'employee') return Boolean(selectedEmployeeId || filledFields[field.id]);
    return Boolean((filledFields[field.id] || '').trim());
  });
};

export const sanitizeRenderedHtml = (content: string) => {
  const div = document.createElement('div');
  div.innerHTML = content;
  div.querySelectorAll('script, style').forEach((el) => el.remove());
  div.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.startsWith('on')) el.removeAttribute(attr.name);
    });
  });
  return div.innerHTML;
};
