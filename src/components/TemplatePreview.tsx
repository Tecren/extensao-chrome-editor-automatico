import React from 'react';
import { Template, TemplateField } from '../types';
import { getFieldPlaceholder, renderTemplateHtml, sanitizeRenderedHtml } from '../utils/templateRenderer';
import backIcon from '../assets/icons/back.svg';

interface Props {
  template: Template;
  fields: TemplateField[];
  onBack: () => void;
  onStart: () => void;
}

const TemplatePreview: React.FC<Props> = ({ template, fields, onBack, onStart }) => {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-header-main">
          <button className="back-button" onClick={onBack} aria-label="Voltar">
            <span className="back-icon-mask" style={{ maskImage: `url(${backIcon})`, WebkitMaskImage: `url(${backIcon})` }} aria-hidden="true" />
            <span>Voltar</span>
          </button>
          <h2 className="template-detail-title">{template.name}</h2>
          <p className="template-detail-description">{template.description || 'Revise o modelo antes de iniciar o preenchimento.'}</p>
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">Pré-visualização do Modelo</h3>
        <div className="preview-box" dangerouslySetInnerHTML={{ __html: sanitizeRenderedHtml(renderTemplateHtml(template, fields, {}, '')) }} />
      </div>

      <div className="section">
        <h3 className="section-title">Campos</h3>
        <div className="card">
          {fields.length === 0 ? (
            <p className="muted">Nenhum campo está associado a este modelo.</p>
          ) : (
            <div className="field-list">
              {fields.map((field) => (
                <div key={field.id} className="field-row">
                  <span className="field-name">{field.label}</span>
                  <span className="field-value">{getFieldPlaceholder(field)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="section toolbar">
        <button className="primary-button" onClick={onStart} disabled={fields.length === 0}>Iniciar Preenchimento</button>
      </div>

      <div className="section">
        <div className="notice">
          Após iniciar, selecione um texto em qualquer página da web e pressione <strong>Ctrl + botão direito mouse</strong> para escolher o campo que receberá o valor.
        </div>
      </div>
    </div>
  );
};

export default TemplatePreview;
