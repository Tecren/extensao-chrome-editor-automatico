import React, { useEffect, useMemo, useState } from 'react';
import TemplateList from './TemplateList';
import TemplatePreview from './TemplatePreview';
import SignatureSelector from './SignatureSelector';
import { NotificationToaster } from './NotificationToaster';
import { AppData, DEFAULT_DATA, Template } from '../types';
import { getAppData, setAppData } from '../utils/storage';

type View = 'list' | 'preview' | 'signature';

const App: React.FC = () => {
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [view, setView] = useState<View>('list');
  const [loaded, setLoaded] = useState(false);

  const refresh = async () => {
    const next = await getAppData();
    setData(next);
    if (!next.settings.configured) {
      await chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' });
    }
    if (next.state.selectedTemplateId) {
      const hasValues = Object.keys(next.state.filledFields || {}).length > 0;
      setView(hasValues ? 'signature' : 'preview');
    } else {
      setView('list');
    }
    setLoaded(true);
  };

  useEffect(() => {
    refresh();
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'local' && changes.appData) {
        refresh();
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  const selectedTemplate = useMemo(
    () => data.templates.find((t) => t.id === data.state.selectedTemplateId) || null,
    [data]
  );

  const selectedEmployee = useMemo(
    () => data.employees.find((e) => e.id === data.state.selectedEmployeeId) || null,
    [data]
  );

  const openSettings = async () => {
    await chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' });
  };

  const handleTemplateSelect = async (template: Template) => {
    const next: AppData = {
      ...data,
      state: {
        ...data.state,
        selectedTemplateId: template.id,
        filledFields: {},
        isEditing: false,
        selectedEmployeeId: null
      }
    };
    setData(await setAppData(next));
    setView('preview');
  };

  const handleStartEditing = async () => {
    if (!selectedTemplate) return;
    const next: AppData = {
      ...data,
      state: {
        ...data.state,
        isEditing: true
      }
    };
    await setAppData(next);
    window.close();
  };

  const handleBackToList = async () => {
    const next: AppData = {
      ...data,
      state: {
        selectedTemplateId: null,
        filledFields: {},
        isEditing: false,
        selectedEmployeeId: null
      }
    };
    setData(await setAppData(next));
    setView('list');
  };

  const handleEmployeeSelect = async (employeeId: string) => {
    if (!selectedTemplate) return;
    const employee = data.employees.find((e) => e.id === employeeId);
    if (!employee) return;
    const employeeField = data.fields.find((f) => selectedTemplate.fieldIds.includes(f.id) && f.type === 'employee');
    const filledFields = { ...data.state.filledFields };
    if (employeeField) filledFields[employeeField.id] = employee.name;
    const next: AppData = {
      ...data,
      state: {
        ...data.state,
        selectedEmployeeId: employeeId,
        filledFields
      }
    };
    setData(await setAppData(next));
  };

  const handleFinish = async () => {
    const next: AppData = {
      ...data,
      state: {
        selectedTemplateId: null,
        filledFields: {},
        isEditing: false,
        selectedEmployeeId: null
      }
    };
    setData(await setAppData(next));
    setView('list');
  };

  if (!loaded) {
    return <div className="app-shell"><div className="panel"><p className="muted">Carregando...</p></div></div>;
  }

  return (
    <div className="app-shell">
      <NotificationToaster />
      {view === 'list' && (
        <TemplateList templates={data.templates} onSelect={handleTemplateSelect} onOpenSettings={openSettings} />
      )}
      {view === 'preview' && selectedTemplate && (
        <TemplatePreview
          template={selectedTemplate}
          fields={data.fields.filter((f) => selectedTemplate.fieldIds.includes(f.id))}
          onBack={handleBackToList}
          onStart={handleStartEditing}
        />
      )}
      {view === 'signature' && selectedTemplate && (
        <SignatureSelector
          template={selectedTemplate}
          fields={data.fields.filter((f) => selectedTemplate.fieldIds.includes(f.id))}
          filledFields={data.state.filledFields}
          employees={data.employees}
          selectedEmployee={selectedEmployee}
          onSelectEmployee={handleEmployeeSelect}
          onFinish={handleFinish}
          onBack={handleBackToList}
        />
      )}
    </div>
  );
};

export default App;
