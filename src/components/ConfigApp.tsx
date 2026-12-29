import React, { useEffect, useRef, useState } from 'react';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import { AppData, DEFAULT_DATA, Employee, Template, TemplateField, FieldType } from '../types';
import { getAppData, setAppData } from '../utils/storage';
import { createBackupPayload, downloadBackup, parseBackupJson, restoreBackup } from '../utils/backup';
import { contentContainsPlaceholder, createId, generateFieldKey, isQuillEmpty, now, placeholderForKey, placeholderForContent } from '../utils/shared';
import { getFieldPlaceholder, renderTemplateContent, renderTemplateHtml, sanitizeRenderedHtml } from '../utils/templateRenderer';
import { notify } from '../utils/notifications';
import { NotificationToaster } from './NotificationToaster';
import { ConfirmationModal } from './ConfirmationModal';
import { FieldTypeSelect } from './FieldTypeSelect';
import { HomeGuide } from './HomeGuide';
import logoExtensao from '../assets/images/logo_extensao.png';
import homeIcon from '../assets/icons/home.svg';
import fieldIcon from '../assets/icons/field.svg';
import templateIcon from '../assets/icons/template.svg';
import employeeIcon from '../assets/icons/employe.svg';
import editIcon from '../assets/icons/edit.svg';
import deleteIcon from '../assets/icons/delete.svg';
import filesIcon from '../assets/icons/files.svg';

const FONT_WHITELIST = ['arial', 'georgia', 'times-new-roman', 'courier-new', 'verdana', 'trebuchet-ms'];
const SIZE_WHITELIST = ['10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'];
const LINE_HEIGHT_WHITELIST = ['1', '1.15', '1.5', '2'];

const QuillAny = Quill as any;
const FontAttributor = QuillAny.import('formats/font');
FontAttributor.whitelist = FONT_WHITELIST;
QuillAny.register('formats/font', FontAttributor, true);
const SizeAttributor = QuillAny.import('attributors/style/size');
SizeAttributor.whitelist = SIZE_WHITELIST;
QuillAny.register('formats/size', SizeAttributor, true);
const Parchment = QuillAny.import('parchment');
const LineHeightAttributor = new Parchment.Attributor.Style('lineheight', 'line-height', { scope: Parchment.Scope.BLOCK, whitelist: LINE_HEIGHT_WHITELIST });
QuillAny.register('formats/lineheight', LineHeightAttributor, true);

type Tab = 'home' | 'employees' | 'fields' | 'templates' | 'files';

const FIELD_TYPE_OPTIONS: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Texto' },
  { value: 'cpf', label: 'CPF' },
  { value: 'date', label: 'Data' },
  { value: 'employee', label: 'Funcionário' }
];

const emptyField = (): TemplateField => ({ id: '', key: '', label: '', placeholder: '', type: 'text', appendMode: false, required: true });
const emptyTemplate = (): Template => ({ id: '', name: '', description: '', content: '<p></p>', headerContent: '<p></p>', footerContent: '<p></p>', fieldIds: [], createdAt: now(), updatedAt: now() });
const emptyEmployee = (): Employee => ({ id: '', name: '', position: '' });

const getTemplateFieldIds = (content: string, fields: TemplateField[]) => {
  return fields.filter((field) => contentContainsPlaceholder(content, field)).map((field) => field.id);
};

const QuillEditor = React.forwardRef<Quill | null, { value: string; onChange: (value: string) => void; resetKey: number; placeholder?: string; className?: string; onFocus?: () => void }>(({ value, onChange, resetKey, placeholder, className, onFocus }, ref) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const quillRef = useRef<Quill | null>(null);
  const onChangeRef = useRef(onChange);
  const onFocusRef = useRef(onFocus);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  useEffect(() => { onFocusRef.current = onFocus; }, [onFocus]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    wrapper.innerHTML = '';
    const editorContainer = document.createElement('div');
    wrapper.appendChild(editorContainer);
    const q = new Quill(editorContainer, {
      theme: 'snow',
      placeholder: placeholder || '',
      modules: {
        toolbar: [
          [{ font: FONT_WHITELIST }, { size: SIZE_WHITELIST }],
          [{ header: [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ align: [] }, { lineheight: LINE_HEIGHT_WHITELIST }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          [{ indent: '-1' }, { indent: '+1' }],
          ['blockquote', 'link'],
          ['clean']
        ],
        keyboard: {
          bindings: {
            tab: {
              key: 9,
              handler: function() {
                (this as any).quill.format('indent', '+1', 'user');
                return false;
              }
            },
            outdent: {
              key: 9,
              shiftKey: true,
              handler: function() {
                (this as any).quill.format('indent', '-1', 'user');
                return false;
              }
            }
          }
        }
      },
      formats: ['font', 'size', 'header', 'bold', 'italic', 'underline', 'strike', 'color', 'background', 'align', 'lineheight', 'list', 'indent', 'blockquote', 'link']
    });
    quillRef.current = q;
    if (typeof ref === 'function') ref(q);
    else if (ref) (ref as React.MutableRefObject<Quill | null>).current = q;
    q.root.innerHTML = value || '<p></p>';
    q.on('text-change', () => onChangeRef.current(q.root.innerHTML));
    q.on('selection-change', (range: any) => {
      if (range) onFocusRef.current?.();
    });
    return () => {
      quillRef.current = null;
      if (typeof ref === 'function') ref(null);
      else if (ref) (ref as React.MutableRefObject<Quill | null>).current = null;
      wrapper.innerHTML = '';
    };
  }, [resetKey, ref]);

  useEffect(() => {
    const q = quillRef.current;
    if (!q) return;
    const current = q.root.innerHTML;
    if ((value || '<p></p>') !== current) {
      const selection = q.getSelection();
      q.root.innerHTML = value || '<p></p>';
      if (selection) q.setSelection(Math.min(selection.index, q.getLength() - 1), 0);
    }
  }, [value]);

  return <div className={className ? `quill-wrap ${className}` : 'quill-wrap'} ref={wrapperRef}></div>;
});

const IconMask: React.FC<{ src: string }> = ({ src }) => (
  <span className="button-icon-mask" style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }} aria-hidden="true" />
);

export const ConfigApp: React.FC = () => {
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [tab, setTab] = useState<Tab>('home');
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; onConfirm: () => void; confirmLabel?: string; confirmTone?: 'primary' | 'danger' } | null>(null);

  const [fieldDraft, setFieldDraft] = useState<TemplateField>(emptyField());
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);

  const [employeeDraft, setEmployeeDraft] = useState<Employee>(emptyEmployee());
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);

  const [templateDraft, setTemplateDraft] = useState<Template>(emptyTemplate());
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [validatedBackup, setValidatedBackup] = useState<{ fileName: string; data: AppData } | null>(null);
  const [importFileKey, setImportFileKey] = useState(0);
  const quillRef = useRef<Quill | null>(null);
  const headerQuillRef = useRef<Quill | null>(null);
  const footerQuillRef = useRef<Quill | null>(null);
  const activeQuillRef = useRef<Quill | null>(null);

  const load = async () => {
    const next = await getAppData();
    setData(next);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'local' && changes.appData) load();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  const persist = async (next: AppData, successMessage?: string) => {
    const saved = await setAppData(next);
    setData(saved);
    if (successMessage) notify(successMessage, 'success');
  };

  const resetFieldForm = () => {
    setFieldDraft(emptyField());
    setEditingFieldId(null);
  };

  const resetEmployeeForm = () => {
    setEmployeeDraft(emptyEmployee());
    setEditingEmployeeId(null);
  };

  const resetTemplateForm = () => {
    setTemplateDraft(emptyTemplate());
    setEditingTemplateId(null);
    activeQuillRef.current = null;
    setEditorResetKey((v) => v + 1);
  };

  const startEditField = (field: TemplateField) => {
    setFieldDraft(field);
    setEditingFieldId(field.id);
  };

  const startEditEmployee = (employee: Employee) => {
    setEmployeeDraft(employee);
    setEditingEmployeeId(employee.id);
  };

  const startEditTemplate = (template: Template) => {
    setTemplateDraft(template);
    setEditingTemplateId(template.id);
    activeQuillRef.current = null;
    setEditorResetKey((v) => v + 1);
  };

  const fieldKey = generateFieldKey(fieldDraft.label, data.fields, editingFieldId);
  const fieldPlaceholder = fieldKey ? placeholderForKey(fieldKey) : '';

  const saveField = async () => {
    const label = fieldDraft.label.trim();
    const key = generateFieldKey(label, data.fields, editingFieldId);
    if (!label) { notify('O nome do campo é obrigatório.', 'error'); return; }
    if (!key) { notify('O nome do campo deve conter letras ou números.', 'error'); return; }
    const field: TemplateField = {
      ...fieldDraft,
      id: editingFieldId || createId('field'),
      key,
      label,
      placeholder: placeholderForKey(key)
    };
    const fields = editingFieldId ? data.fields.map((f) => f.id === editingFieldId ? field : f) : [...data.fields, field];
    await persist({ ...data, fields, settings: { ...data.settings, configured: true } }, editingFieldId ? 'Campo atualizado com sucesso.' : 'Campo salvo com sucesso.');
    resetFieldForm();
  };

  const deleteField = (fieldId: string) => {
    const field = data.fields.find((f) => f.id === fieldId);
    setConfirmAction({
      title: 'Excluir campo',
      message: `Deseja excluir o campo "${field?.label || ''}"? Ele será removido dos modelos.`,
      confirmLabel: 'Excluir',
      confirmTone: 'danger',
      onConfirm: async () => {
        const fields = data.fields.filter((f) => f.id !== fieldId);
        const templates = data.templates.map((t) => ({ ...t, fieldIds: t.fieldIds.filter((id) => id !== fieldId), updatedAt: now() }));
        const filledFields = { ...data.state.filledFields };
        delete filledFields[fieldId];
        await persist({
          ...data,
          fields,
          templates,
          state: { ...data.state, filledFields },
          settings: { ...data.settings, configured: fields.length > 0 || templates.length > 0 || data.employees.length > 0 }
        }, 'Campo excluído com sucesso.');
        if (editingFieldId === fieldId) resetFieldForm();
      }
    });
  };

  const saveEmployee = async () => {
    const name = employeeDraft.name.trim();
    const position = employeeDraft.position.trim();
    if (!name) { notify('O nome do funcionário é obrigatório.', 'error'); return; }
    const employee: Employee = { id: editingEmployeeId || createId('employee'), name, position };
    const employees = editingEmployeeId ? data.employees.map((e) => e.id === editingEmployeeId ? employee : e) : [...data.employees, employee];
    await persist({ ...data, employees, settings: { ...data.settings, configured: true } }, editingEmployeeId ? 'Funcionário atualizado com sucesso.' : 'Funcionário salvo com sucesso.');
    resetEmployeeForm();
  };

  const deleteEmployee = (employeeId: string) => {
    const employee = data.employees.find((e) => e.id === employeeId);
    setConfirmAction({
      title: 'Excluir funcionário',
      message: `Deseja excluir o funcionário "${employee?.name || ''}"?`,
      confirmLabel: 'Excluir',
      confirmTone: 'danger',
      onConfirm: async () => {
        const employees = data.employees.filter((e) => e.id !== employeeId);
        const state = data.state.selectedEmployeeId === employeeId ? { ...data.state, selectedEmployeeId: null } : data.state;
        await persist({ ...data, employees, state, settings: { ...data.settings, configured: data.fields.length > 0 || data.templates.length > 0 || employees.length > 0 } }, 'Funcionário excluído com sucesso.');
        if (editingEmployeeId === employeeId) resetEmployeeForm();
      }
    });
  };

  const saveTemplate = async () => {
    const name = templateDraft.name.trim();
    if (!name) { notify('O nome do modelo é obrigatório.', 'error'); return; }
    if (isQuillEmpty(templateDraft.content)) { notify('O conteúdo do modelo é obrigatório.', 'error'); return; }
    const content = templateDraft.content || '<p></p>';
    const headerContent = templateDraft.headerContent || '<p></p>';
    const footerContent = templateDraft.footerContent || '<p></p>';
    const fieldIds = getTemplateFieldIds([content, headerContent, footerContent].join(''), data.fields);
    const template: Template = {
      ...templateDraft,
      id: editingTemplateId || createId('template'),
      name,
      description: templateDraft.description.trim(),
      content,
      headerContent,
      footerContent,
      fieldIds,
      updatedAt: now(),
      createdAt: editingTemplateId ? templateDraft.createdAt : now()
    };
    const templates = editingTemplateId ? data.templates.map((t) => t.id === editingTemplateId ? template : t) : [...data.templates, template];
    await persist({ ...data, templates, settings: { ...data.settings, configured: true } }, editingTemplateId ? 'Modelo atualizado com sucesso.' : 'Modelo salvo com sucesso.');
    resetTemplateForm();
  };

  const deleteTemplate = (templateId: string) => {
    const template = data.templates.find((t) => t.id === templateId);
    setConfirmAction({
      title: 'Excluir modelo',
      message: `Deseja excluir o modelo "${template?.name || ''}"?`,
      confirmLabel: 'Excluir',
      confirmTone: 'danger',
      onConfirm: async () => {
        const templates = data.templates.filter((t) => t.id !== templateId);
        const state = data.state.selectedTemplateId === templateId ? { ...data.state, selectedTemplateId: null, filledFields: {}, isEditing: false } : data.state;
        await persist({ ...data, templates, state, settings: { ...data.settings, configured: data.fields.length > 0 || templates.length > 0 || data.employees.length > 0 } }, 'Modelo excluído com sucesso.');
        if (editingTemplateId === templateId) resetTemplateForm();
      }
    });
  };

  const insertPlaceholder = (field: TemplateField) => {
    const placeholder = getFieldPlaceholder(field);
    const quill = activeQuillRef.current || quillRef.current;
    if (quill) {
      const range = quill.getSelection(true);
      const index = range ? range.index : 0;
      if (range && range.length > 0) quill.deleteText(index, range.length, 'user');
      quill.insertText(index, placeholder, 'user');
      quill.setSelection(index + placeholder.length, 0, 'user');
      quill.focus();
      return;
    }
    setTemplateDraft((prev) => {
      const content = prev.content || '<p></p>';
      if (content.endsWith('</p>')) return { ...prev, content: content.replace(/<\/p>$/, ` ${placeholderForContent(field)}</p>`) };
      return { ...prev, content: `${content}<p>${placeholderForContent(field)}</p>` };
    });
  };

  const hasExportableData = data.employees.length > 0 || data.fields.length > 0 || data.templates.length > 0;

  const handleExport = async () => {
    if (!hasExportableData) return;
    try {
      const payload = await createBackupPayload();
      downloadBackup(payload);
      notify('Backup exportado com sucesso.', 'success');
    } catch {
      notify('Não foi possível exportar os dados.', 'error');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setValidatedBackup(null);
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseBackupJson(text);
      if ('error' in result) {
        notify(`Arquivo inválido: ${result.error}`, 'error');
        return;
      }
      setValidatedBackup({ fileName: file.name, data: result.data });
      notify('Arquivo de backup validado com sucesso.', 'success');
    } catch {
      notify('Não foi possível ler o arquivo selecionado.', 'error');
    }
  };

  const handleImport = () => {
    if (!validatedBackup) return;
    const backup = validatedBackup;
    setConfirmAction({
      title: 'Importar dados',
      message: `O arquivo "${backup.fileName}" substituirá todos os funcionários, campos e modelos atualmente salvos neste navegador. Deseja continuar?`,
      onConfirm: async () => {
        try {
          const saved = await restoreBackup(backup.data);
          setData(saved);
          setValidatedBackup(null);
          setImportFileKey((key) => key + 1);
          resetFieldForm();
          resetEmployeeForm();
          resetTemplateForm();
          notify('Dados importados com sucesso.', 'success');
        } catch {
          notify('Não foi possível importar os dados.', 'error');
        }
      }
    });
  };

  const templateFields = data.fields.filter((f) => getTemplateFieldIds([templateDraft.content, templateDraft.headerContent || '<p></p>', templateDraft.footerContent || '<p></p>'].join(''), data.fields).includes(f.id));

  if (loading) return <div className="config-root"><div className="config-shell"><div className="config-content">Carregando...</div></div></div>;
  return (
    <div className="config-root">
      <NotificationToaster />
      <ConfirmationModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.confirmLabel}
        confirmTone={confirmAction?.confirmTone}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction?.onConfirm;
          setConfirmAction(null);
          if (action) void action();
        }}
      />
      <div className="config-shell">
        <div className="config-topbar">
          <div className="config-topbar-content">
            <h1>Configuração da Extensão</h1>
            <p>Gerencie campos, modelos e funcionários usados no preenchimento de documentos.</p>
            <p className="topbar-note">*Os dados são armazenados localmente neste navegador. Utilize a funcionalidade 'Arquivos' para exportar/importar dados.</p>
          </div>
          <img className="config-topbar-logo" src={logoExtensao} alt="" aria-hidden="true" />
          <img className="config-topbar-logo-2" src={logoExtensao} alt="" aria-hidden="true" />
        </div>

        <div className="config-body">
          <aside className="config-sidebar">
            <div className="nav-list">
              <button className={`nav-item ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
                <span className="nav-icon-mask" style={{ maskImage: `url(${homeIcon})`, WebkitMaskImage: `url(${homeIcon})` }} aria-hidden="true" />
                <span>Início</span>
              </button>
              <button className={`nav-item ${tab === 'employees' ? 'active' : ''}`} onClick={() => setTab('employees')}>
                <span className="nav-icon-mask" style={{ maskImage: `url(${employeeIcon})`, WebkitMaskImage: `url(${employeeIcon})` }} aria-hidden="true" />
                <span>Funcionários</span>
              </button>
              <button className={`nav-item ${tab === 'fields' ? 'active' : ''}`} onClick={() => setTab('fields')}>
                <span className="nav-icon-mask" style={{ maskImage: `url(${fieldIcon})`, WebkitMaskImage: `url(${fieldIcon})` }} aria-hidden="true" />
                <span>Campos</span>
              </button>
              <button className={`nav-item ${tab === 'templates' ? 'active' : ''}`} onClick={() => setTab('templates')}>
                <span className="nav-icon-mask" style={{ maskImage: `url(${templateIcon})`, WebkitMaskImage: `url(${templateIcon})` }} aria-hidden="true" />
                <span>Modelos</span>
              </button>
              <button className={`nav-item ${tab === 'files' ? 'active' : ''}`} onClick={() => setTab('files')}>
                <span className="nav-icon-mask" style={{ maskImage: `url(${filesIcon})`, WebkitMaskImage: `url(${filesIcon})` }} aria-hidden="true" />
                <span>Arquivos</span>
              </button>
            </div>
          </aside>

          <main className="config-content">
            {tab === 'home' && <HomeGuide />}

            {tab === 'fields' && (
              <>
                <div className="content-header">
                  <h2>Campos Personalizados</h2>
                  <p>Crie campos reutilizáveis para inserir nos modelos e preencher durante a edição dos documentos.</p>
                </div>
                <div className="split">
                  <div className="detail-pane">
                    <div className="pane-header">
                      <h3>{editingFieldId ? 'Editar Campo' : 'Novo Campo'}</h3>
                    </div>
                    <div className="form-grid">
                      <div className="form-field full">
                        <label htmlFor="field-name">Nome do campo</label>
                        <input id="field-name" value={fieldDraft.label} onChange={(e) => setFieldDraft((prev) => ({ ...prev, label: e.target.value }))} placeholder="Nome do campo" />
                      </div>
                      <div className="form-field full">
                        <label htmlFor="field-placeholder">Placeholder</label>
                        <input id="field-placeholder" value={fieldPlaceholder} readOnly placeholder="<<identificador_do_campo>>" />
                        <div className="form-help">Gerado automaticamente a partir do nome do campo.</div>
                      </div>
                      <div className="form-field full">
                        <label htmlFor="field-type">Tipo do campo</label>
                        <FieldTypeSelect id="field-type" value={fieldDraft.type} options={FIELD_TYPE_OPTIONS} onChange={(type) => setFieldDraft((prev) => ({ ...prev, type }))} />
                        {fieldDraft.type === 'text' && <div className="form-help">Campo genérico.</div>}
                        {fieldDraft.type === 'cpf' && <div className="form-help">O sistema formata em modelo de CPF "000.000.000-00".</div>}
                        {fieldDraft.type === 'date' && <div className="form-help">O sistema usa a data atual automaticamente.</div>}
                        {fieldDraft.type === 'employee' && <div className="form-help">Campo preenchido apenas com os funcionários cadastrados.</div>}
                      </div>
                      <div className="form-field full">
                        <label>Opções</label>
                        <div className="checkbox-group">
                          <label className="inline-check"><input type="checkbox" checked={fieldDraft.required} onChange={(e) => setFieldDraft((prev) => ({ ...prev, required: e.target.checked }))} /> Campo obrigatório</label>
                          <label className="inline-check"><input type="checkbox" checked={fieldDraft.appendMode} onChange={(e) => setFieldDraft((prev) => ({ ...prev, appendMode: e.target.checked }))} /> Permitir adicionar vários valores</label>
                        </div>
                      </div>
                    </div>
                    <div className="section toolbar">
                      <button className="primary-button" onClick={saveField}>{editingFieldId ? 'Salvar Alterações' : 'Salvar Campo'}</button>
                      {editingFieldId && <button className="secondary-button" onClick={resetFieldForm}>Cancelar Edição</button>}
                    </div>
                  </div>

                  <div className="list-pane">
                    <div className="pane-header">
                      <h3>Campos Salvos</h3>
                    </div>
                    <div className="stack">
                      {data.fields.length === 0 && <div className="empty-state"><h3>Nenhum campo cadastrado</h3><p>Preencha o formulário ao lado para criar o primeiro campo.</p></div>}
                      {data.fields.map((field) => (
                        <div key={field.id} className={`item-row ${editingFieldId === field.id ? 'active' : ''}`}>
                          <div className="item-main">
                            <p className="item-title">{field.label}</p>
                            <p className="item-sub">{getFieldPlaceholder(field)} · {FIELD_TYPE_OPTIONS.find((t) => t.value === field.type)?.label || 'Texto'}</p>
                          </div>
                          <div className="item-actions">
                            <button className="secondary-button with-icon" onClick={() => startEditField(field)}><IconMask src={editIcon} /><span>Editar</span></button>
                            <button className="danger-button with-icon" onClick={() => deleteField(field.id)}><IconMask src={deleteIcon} /><span>Excluir</span></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'templates' && (
              <>
                <div className="content-header">
                  <h2>Modelos</h2>
                  <p>Crie modelos com texto formatado e insira os placeholders dos campos cadastrados.</p>
                </div>
                <div className="split">
                  <div className="detail-pane">
                    <div className="pane-header">
                      <h3>{editingTemplateId ? 'Editar Modelo' : 'Novo Modelo'}</h3>
                    </div>
                    <div className="form-grid">
                      <div className="form-field full">
                        <label htmlFor="template-name">Nome do modelo</label>
                        <input id="template-name" value={templateDraft.name} onChange={(e) => setTemplateDraft((prev) => ({ ...prev, name: e.target.value }))} placeholder="Nome do modelo" />
                      </div>
                      <div className="form-field full">
                        <label htmlFor="template-description">Descrição</label>
                        <input id="template-description" value={templateDraft.description} onChange={(e) => setTemplateDraft((prev) => ({ ...prev, description: e.target.value }))} placeholder="Descrição simples do modelo" />
                      </div>
                    </div>

                    <div className="section">
                      <div className="form-field full">
                        <label>Cabeçalho do documento</label>
                        <QuillEditor ref={headerQuillRef} value={templateDraft.headerContent || '<p></p>'} onChange={(headerContent) => setTemplateDraft((prev) => ({ ...prev, headerContent }))} resetKey={editorResetKey} placeholder="Cabeçalho opcional" className="quill-wrap-small" onFocus={() => { activeQuillRef.current = headerQuillRef.current; }} />
                        <div className="form-help">Opcional. Aparece no topo do documento.</div>
                      </div>
                    </div>

                    <div className="section">
                      <div className="form-field full">
                        <label>Conteúdo do documento</label>
                        <QuillEditor ref={quillRef} value={templateDraft.content} onChange={(content) => setTemplateDraft((prev) => ({ ...prev, content }))} resetKey={editorResetKey} onFocus={() => { activeQuillRef.current = quillRef.current; }} />
                        <div className="form-help">Insira os placeholders no texto para definir onde cada campo será preenchido.</div>
                      </div>
                    </div>

                    <div className="section">
                      <h3 className="section-title">Placeholders disponíveis</h3>
                      {data.fields.length === 0 ? (
                        <p className="small">Nenhum campo personalizado cadastrado. Crie campos na seção Campos para inserir placeholders.</p>
                      ) : (
                        <div className="placeholder-list">
                          {data.fields.map((field) => (
                            <button key={field.id} type="button" className="placeholder-chip" onClick={() => insertPlaceholder(field)} title={`Inserir ${getFieldPlaceholder(field)}`}>
                              <span className="placeholder-token">{getFieldPlaceholder(field)}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="section">
                      <div className="form-field full">
                        <label>Rodapé do documento</label>
                        <QuillEditor ref={footerQuillRef} value={templateDraft.footerContent || '<p></p>'} onChange={(footerContent) => setTemplateDraft((prev) => ({ ...prev, footerContent }))} resetKey={editorResetKey} placeholder="Rodapé opcional" className="quill-wrap-small" onFocus={() => { activeQuillRef.current = footerQuillRef.current; }} />
                        <div className="form-help">Opcional. Aparece no final do documento.</div>
                      </div>
                    </div>

                    <div className="section">
                      <div className="pane-header">
                        <h3>Pré-visualização</h3>
                      </div>
                      <div className="preview-box" dangerouslySetInnerHTML={{ __html: sanitizeRenderedHtml(renderTemplateHtml({ ...templateDraft, fieldIds: templateFields.map((f) => f.id) }, templateFields, {}, '')) }} />
                    </div>

                    <div className="section toolbar">
                      <button className="primary-button" onClick={saveTemplate}>{editingTemplateId ? 'Salvar Alterações' : 'Salvar Modelo'}</button>
                      {editingTemplateId && <button className="secondary-button" onClick={resetTemplateForm}>Cancelar Edição</button>}
                    </div>
                  </div>

                  <div className="list-pane">
                    <div className="pane-header">
                      <h3>Modelos Salvos</h3>
                    </div>
                    <div className="stack">
                      {data.templates.length === 0 && <div className="empty-state"><h3>Nenhum modelo cadastrado</h3><p>Preencha o formulário ao lado para criar o primeiro modelo.</p></div>}
                      {data.templates.map((template) => (
                        <div key={template.id} className={`item-row ${editingTemplateId === template.id ? 'active' : ''}`}>
                          <div className="item-main">
                            <p className="item-title">{template.name}</p>
                            <p className="item-sub">{template.fieldIds.length} campo{template.fieldIds.length === 1 ? '' : 's'} associado{template.fieldIds.length === 1 ? '' : 's'}</p>
                          </div>
                          <div className="item-actions">
                            <button className="secondary-button with-icon" onClick={() => startEditTemplate(template)}><IconMask src={editIcon} /><span>Editar</span></button>
                            <button className="danger-button with-icon" onClick={() => deleteTemplate(template.id)}><IconMask src={deleteIcon} /><span>Excluir</span></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'employees' && (
              <>
                <div className="content-header">
                  <h2>Funcionários</h2>
                  <p>Cadastre localmente os funcionários que poderão assinar os documentos gerados.</p>
                </div>
                <div className="split">
                  <div className="detail-pane">
                    <div className="pane-header">
                      <h3>{editingEmployeeId ? 'Editar Funcionário' : 'Novo Funcionário'}</h3>
                    </div>
                    <div className="form-grid">
                      <div className="form-field full">
                        <label htmlFor="employee-name">Nome</label>
                        <input id="employee-name" value={employeeDraft.name} onChange={(e) => setEmployeeDraft((prev) => ({ ...prev, name: e.target.value }))} placeholder="Nome do funcionário" />
                      </div>
                      <div className="form-field full">
                        <label htmlFor="employee-position">Cargo</label>
                        <input id="employee-position" value={employeeDraft.position} onChange={(e) => setEmployeeDraft((prev) => ({ ...prev, position: e.target.value }))} placeholder="Cargo" />
                      </div>
                    </div>
                    <div className="section toolbar">
                      <button className="primary-button" onClick={saveEmployee}>{editingEmployeeId ? 'Salvar Alterações' : 'Salvar Funcionário'}</button>
                      {editingEmployeeId && <button className="secondary-button" onClick={resetEmployeeForm}>Cancelar Edição</button>}
                    </div>
                  </div>

                  <div className="list-pane">
                    <div className="pane-header">
                      <h3>Funcionários Cadastrados</h3>
                    </div>
                    <div className="stack">
                      {data.employees.length === 0 && <div className="empty-state"><h3>Nenhum funcionário cadastrado</h3><p>Preencha o formulário ao lado para adicionar um funcionário.</p></div>}
                      {data.employees.map((employee) => (
                        <div key={employee.id} className={`item-row ${editingEmployeeId === employee.id ? 'active' : ''}`}>
                          <div className="item-main">
                            <p className="item-title">{employee.name}</p>
                            <p className="item-sub">{employee.position || 'Sem cargo informado'}</p>
                          </div>
                          <div className="item-actions">
                            <button className="secondary-button with-icon" onClick={() => startEditEmployee(employee)}><IconMask src={editIcon} /><span>Editar</span></button>
                            <button className="danger-button with-icon" onClick={() => deleteEmployee(employee.id)}><IconMask src={deleteIcon} /><span>Excluir</span></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'files' && (
              <>
                <div className="content-header">
                  <h2>Arquivos</h2>
                  <p>Exporte ou importe os dados da extensão para transferi-los entre computadores.</p>
                </div>
                <div className="files-grid">
                  <div className="files-card">
                    <h3>Exportar dados</h3>
                    <p>Baixe um arquivo JSON com todos os funcionários, campos personalizados, modelos, formatação e configurações salvos neste navegador.</p>
                    <div className="files-action">
                      <button className="primary-button" onClick={handleExport} disabled={!hasExportableData}>Exportar dados</button>
                    </div>
                  </div>
                  <div className="files-card">
                    <h3>Importar dados</h3>
                    <p>Restaure os dados a partir de um arquivo JSON exportado anteriormente. O arquivo é validado antes de qualquer alteração.</p>
                    <div className="files-action">
                      <label className="file-picker">
                        <span className="file-picker-label">Selecionar arquivo de backup</span>
                        <input key={importFileKey} type="file" accept=".json,application/json" onChange={handleFileChange} />
                        <span className="file-picker-hint">Formato aceito: .json</span>
                      </label>
                      {validatedBackup && <span className="small">Arquivo validado: {validatedBackup.fileName}</span>}
                      <button className="primary-button" onClick={handleImport} disabled={!validatedBackup}>Importar dados</button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
