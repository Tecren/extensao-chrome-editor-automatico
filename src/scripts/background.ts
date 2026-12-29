import { getAppData, getTemplateFields, setAppData } from '../utils/storage';
import { FILLABLE_FIELD_TYPES } from '../utils/shared';

const getActiveConfig = async () => {
  const data = await getAppData();
  const template = data.templates.find((t) => t.id === data.state.selectedTemplateId) || null;
  const fields = template ? getTemplateFields(data, template) : [];
  return { data, template, fields };
};

chrome.runtime.onInstalled.addListener(async () => {
  const data = await getAppData();
  if (!data.settings.configured) {
    await chrome.runtime.openOptionsPage();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case 'GET_RUNTIME_CONFIG': {
        const { data, fields } = await getActiveConfig();
        sendResponse({
          isEditing: data.state.isEditing,
          selectedTemplateId: data.state.selectedTemplateId,
          fields: fields.filter((field) => FILLABLE_FIELD_TYPES.includes(field.type))
        });
        break;
      }
      case 'FILL_FIELD': {
        const ok = await handleFillField(message.payload.fieldId, message.payload.text);
        sendResponse({ ok });
        break;
      }
      case 'UPDATE_STATE': {
        const data = await getAppData();
        const next = { ...data, state: { ...data.state, ...message.payload } };
        await setAppData(next);
        sendResponse({ ok: true });
        break;
      }
      case 'OPEN_OPTIONS': {
        await chrome.runtime.openOptionsPage();
        sendResponse({ ok: true });
        break;
      }
      default:
        sendResponse({ ok: false });
    }
  })();
  return true;
});

async function handleFillField(fieldId: string, text: string): Promise<boolean> {
  const data = await getAppData();
  if (!data.state.isEditing || !data.state.selectedTemplateId) return false;
  const template = data.templates.find((t) => t.id === data.state.selectedTemplateId);
  if (!template || !template.fieldIds.includes(fieldId)) return false;
  const field = data.fields.find((f) => f.id === fieldId);
  if (!field || !FILLABLE_FIELD_TYPES.includes(field.type)) return false;
  const cleanText = (text || '').trim();
  if (!cleanText) return false;

  const nextFilled = { ...data.state.filledFields };
  if (field.appendMode) {
    const values = (nextFilled[fieldId] || '').split(',').map((v) => v.trim()).filter(Boolean);
    if (!values.includes(cleanText)) values.push(cleanText);
    nextFilled[fieldId] = values.join(', ');
  } else {
    nextFilled[fieldId] = cleanText;
  }

  await setAppData({ ...data, state: { ...data.state, filledFields: nextFilled } });
  return true;
}

export {};
