import React from 'react';
import { Employee, Template, TemplateField } from '../types';
import { getFieldPlaceholder, isTemplateComplete, renderTemplateHtml, sanitizeRenderedHtml } from '../utils/templateRenderer';
import { notify } from '../utils/notifications';
import backIcon from '../assets/icons/back.svg';

interface Props {
  template: Template;
  fields: TemplateField[];
  filledFields: Record<string, string>;
  employees: Employee[];
  selectedEmployee: Employee | null;
  onSelectEmployee: (employeeId: string) => void;
  onFinish: () => void;
  onBack: () => void;
}

const SignatureSelector: React.FC<Props> = ({
  template,
  fields,
  filledFields,
  employees,
  selectedEmployee,
  onSelectEmployee,
  onFinish,
  onBack
}) => {
  const employeeField = fields.find((f) => f.type === 'employee');
  const complete = isTemplateComplete(fields, filledFields, selectedEmployee?.id || null);
  const rendered = renderTemplateHtml(template, fields, filledFields, selectedEmployee?.name);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=1000,height=800');
    if (!printWindow) {
      notify('Não foi possível abrir a janela de impressão.', 'error');
      return;
    }
    const cssUrl = chrome.runtime.getURL('styles/print.css');
    const safeRendered = sanitizeRenderedHtml(rendered);
    printWindow.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>${template.name}</title><link rel="stylesheet" href="${cssUrl}" /></head><body>${safeRendered}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      onFinish();
    }, 400);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-header-main">
          <button className="back-button" onClick={onBack} aria-label="Voltar">
            <span className="back-icon-mask" style={{ maskImage: `url(${backIcon})`, WebkitMaskImage: `url(${backIcon})` }} aria-hidden="true" />
            <span>Voltar</span>
          </button>
          <h2 className="template-detail-title">Revisar e Finalizar</h2>
          <p className="template-detail-description">Confira o documento preenchido e gere a versão final.</p>
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">Pré-visualização do Documento</h3>
        <div className="preview-box" dangerouslySetInnerHTML={{ __html: sanitizeRenderedHtml(rendered) }} />
      </div>

      {!complete && (
        <div className="section">
          <div className="notice">Alguns campos obrigatórios ainda não foram preenchidos. Você pode voltar e continuar capturando o texto.</div>
        </div>
      )}

      {employeeField && (
        <div className="section">
          <h3 className="section-title">Responsável pela Assinatura</h3>
          {employees.length === 0 ? (
            <div className="empty-state">
              <h3>Nenhum funcionário cadastrado</h3>
              <p>Adicione funcionários nas configurações para assinar este documento.</p>
            </div>
          ) : (
            <div className="card-list">
              {employees.map((employee) => (
                <label key={employee.id} className={`card clickable ${selectedEmployee?.id === employee.id ? 'active' : ''}`} style={{ borderColor: selectedEmployee?.id === employee.id ? '#6b82ea' : undefined, background: selectedEmployee?.id === employee.id ? '#f8f8ff' : undefined }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <input
                      type="radio"
                      name="employee"
                      checked={selectedEmployee?.id === employee.id}
                      onChange={() => onSelectEmployee(employee.id)}
                      style={{ marginTop: 4, accentColor: '#6b82ea' }}
                    />
                    <div>
                      <div className="card-title">{employee.name}</div>
                      {employee.position && <div className="card-subtitle">{employee.position}</div>}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="section">
        <h3 className="section-title">Resumo dos campos</h3>
        <div className="card">
          <div className="field-list">
            {fields.map((field) => {
              let value = filledFields[field.id] || '';
              if (field.type === 'employee') value = selectedEmployee?.name || value;
              if (field.type === 'date' && !value) value = 'Data atual (automática)';
              return (
                <div key={field.id} className="field-row">
                  <span className="field-name">{field.label}</span>
                  <span className="field-value">{value || getFieldPlaceholder(field)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="section toolbar">
        <button className="primary-button" onClick={handlePrint} disabled={!complete || (Boolean(employeeField) && !selectedEmployee)}>Finalizar e Imprimir</button>
      </div>
    </div>
  );
};

export default SignatureSelector;
