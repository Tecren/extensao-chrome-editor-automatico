import React from 'react';
import { createRoot } from 'react-dom/client';
import { NotificationToaster } from '../components/NotificationToaster';
import { notify, NotificationKind } from '../utils/notifications';
import type { FieldType } from '../types';
import { FILLABLE_FIELD_TYPES, normalizeFieldType } from '../utils/shared';

interface DropdownField {
  id: string;
  label: string;
  placeholder: string;
  type: FieldType;
}

interface RuntimeCache {
  isEditing: boolean;
  selectedTemplateId: string | null;
  fields: DropdownField[];
}

const STORAGE_KEY = 'appData';

let lastSelection = '';
let lastSelectionRange: Range | null = null;
let dropdownHost: HTMLDivElement | null = null;
let toastHost: HTMLDivElement | null = null;
let runtimeCache: RuntimeCache = { isEditing: false, selectedTemplateId: null, fields: [] };

const ensureToaster = () => {
  if (toastHost) return;
  const host = document.createElement('div');
  host.id = 'dta-toast-host';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
  const shadow = host.attachShadow({ mode: 'open' });
  (document.body || document.documentElement).appendChild(host);
  createRoot(shadow).render(React.createElement(NotificationToaster));
  toastHost = host;
};

const syncRuntimeCache = async () => {
  try {
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    const data = result[STORAGE_KEY];
    const template = data?.templates?.find((item: any) => item.id === data?.state?.selectedTemplateId) || null;
    const fields: DropdownField[] = template
      ? (data.fields || [])
          .filter((field: any) => template.fieldIds.includes(field.id) && FILLABLE_FIELD_TYPES.includes(normalizeFieldType(field.type)))
          .map((field: any) => ({
            id: field.id,
            label: field.label,
            placeholder: field.placeholder || `<<${field.key}>>`,
            type: field.type
          }))
      : [];
    runtimeCache = {
      isEditing: Boolean(data?.state?.isEditing && template),
      selectedTemplateId: template ? template.id : null,
      fields
    };
  } catch {
    runtimeCache = { isEditing: false, selectedTemplateId: null, fields: [] };
  }
};

syncRuntimeCache();

const captureSelection = () => {
  const selection = window.getSelection();
  const text = selection?.toString().trim() || '';
  if (text) {
    lastSelection = text;
    if (selection && selection.rangeCount > 0) {
      lastSelectionRange = selection.getRangeAt(0).cloneRange();
    }
  }
  return text;
};

const getSelectedText = () => {
  const text = window.getSelection()?.toString().trim() || '';
  if (text) captureSelection();
  return text;
};

const removeDropdown = () => {
  if (dropdownHost) {
    dropdownHost.remove();
    dropdownHost = null;
  }
};

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[STORAGE_KEY]) {
    removeDropdown();
    syncRuntimeCache();
  }
});

const showNotification = (message: string, kind: NotificationKind = 'success') => {
  ensureToaster();
  notify(message, kind);
};

const highlightSelection = () => {
  const selection = window.getSelection();
  let range: Range | null = null;
  if (selection && selection.rangeCount > 0 && selection.toString().trim()) {
    range = selection.getRangeAt(0).cloneRange();
  } else if (lastSelectionRange) {
    range = lastSelectionRange.cloneRange();
  }
  if (!range) return;
  const mark = document.createElement('mark');
  mark.style.backgroundColor = 'rgba(107,130,234,0.25)';
  mark.style.color = 'inherit';
  mark.style.borderRadius = '2px';
  try {
    range.surroundContents(mark);
    setTimeout(() => {
      const parent = mark.parentNode;
      if (!parent) return;
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
      parent.removeChild(mark);
      parent.normalize();
    }, 700);
  } catch {
  }
  window.getSelection()?.removeAllRanges();
  lastSelectionRange = null;
};

const showDropdown = (x: number, y: number, text: string, fields: DropdownField[]) => {
  removeDropdown();
  const host = document.createElement('div');
  host.id = 'dta-field-dropdown';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;z-index:2147483647;';
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; position: fixed; z-index: 2147483647; }
    .menu {
      box-sizing: border-box;
      background: #f8f8ff;
      border: 1px solid #6b82ea;
      border-radius: 12px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.18);
      padding: 8px;
      min-width: 240px;
      max-width: 320px;
      max-height: min(70vh, 460px);
      overflow-y: auto;
      font-family: Inter, "Segoe UI", Arial, sans-serif;
      color: #000000;
      scrollbar-width: thin;
      scrollbar-color: #6b82ea #f8f8ff;
    }
    .menu::-webkit-scrollbar { width: 8px; }
    .menu::-webkit-scrollbar-track { background: #f8f8ff; }
    .menu::-webkit-scrollbar-thumb { background: rgba(107, 130, 234, 0.6); border-radius: 999px; border: 2px solid #f8f8ff; }
    .menu::-webkit-scrollbar-thumb:hover { background: #6b82ea; }
    .title { padding: 8px 10px 10px; font-size: 12px; font-weight: 700; color: #6b82ea; text-transform: uppercase; letter-spacing: 0.04em; }
    .preview { padding: 0 10px 10px; font-size: 12px; color: #000000; line-height: 1.4; border-bottom: 1px solid rgba(107, 130, 234, 0.35); margin-bottom: 6px; word-break: break-word; }
    .item { display: block; width: 100%; text-align: left; padding: 10px; border: none; background: transparent; border-radius: 8px; cursor: pointer; font: inherit; color: #000000; }
    .item:hover, .item:focus-visible { background: #6b82ea; color: #f8f8ff; outline: none; }
    .item-label { font-weight: 600; line-height: 1.3; }
    .item-hint { font-size: 11px; color: rgba(0, 0, 0, 0.6); margin-top: 3px; }
    .item:hover .item-hint, .item:focus-visible .item-hint { color: #f8f8ff; }
  `;
  shadow.appendChild(style);

  const menu = document.createElement('div');
  menu.className = 'menu';

  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = 'Preencher campo';
  menu.appendChild(title);

  const preview = document.createElement('div');
  preview.className = 'preview';
  preview.textContent = text.length > 70 ? `${text.slice(0, 70)}...` : text;
  menu.appendChild(preview);

  fields.forEach((field) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'item';

    const label = document.createElement('div');
    label.className = 'item-label';
    label.textContent = field.label;

    const hint = document.createElement('div');
    hint.className = 'item-hint';
    hint.textContent = field.placeholder;

    item.appendChild(label);
    item.appendChild(hint);
    item.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    item.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      removeDropdown();
      try {
        const response = await chrome.runtime.sendMessage({ type: 'FILL_FIELD', payload: { fieldId: field.id, text } });
        if (response?.ok) {
          showNotification('Texto copiado com sucesso.', 'success');
          highlightSelection();
        } else {
          showNotification('Não foi possível preencher o campo.', 'error');
        }
      } catch {
        showNotification('A sessão de edição não está ativa.', 'error');
      }
    });
    menu.appendChild(item);
  });

  shadow.appendChild(menu);
  (document.body || document.documentElement).appendChild(host);
  dropdownHost = host;

  const rect = menu.getBoundingClientRect();
  let left = x;
  let top = y;
  if (rect.right > window.innerWidth - 8) left = Math.max(8, window.innerWidth - rect.width - 8);
  if (rect.bottom > window.innerHeight - 8) top = Math.max(8, window.innerHeight - rect.height - 8);
  host.style.left = `${left}px`;
  host.style.top = `${top}px`;
};

document.addEventListener('selectionchange', () => {
  captureSelection();
});

document.addEventListener('mouseup', () => {
  captureSelection();
});

window.addEventListener('contextmenu', (event) => {
  if (!event.ctrlKey || event.button !== 2) return;
  const config = runtimeCache;
  if (!config.isEditing || !config.selectedTemplateId || config.fields.length === 0) return;
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
  const selectedText = getSelectedText() || lastSelection;
  if (!selectedText) {
    removeDropdown();
    showNotification('Selecione um texto antes de escolher o campo.', 'error');
    return;
  }
  showDropdown(event.clientX, event.clientY, selectedText, config.fields);
}, true);

window.addEventListener('mousedown', (event) => {
  if (dropdownHost && !event.composedPath().includes(dropdownHost)) removeDropdown();
}, true);

document.addEventListener('scroll', () => removeDropdown(), true);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') removeDropdown();
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'SHOW_NOTIFICATION') {
    showNotification(message.payload?.message || '', message.payload?.kind || 'success');
  }
});

export {};
