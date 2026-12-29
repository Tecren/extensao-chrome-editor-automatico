import React from 'react';
import { Template } from '../types';
import configIcon from '../assets/icons/config.svg';

interface Props {
  templates: Template[];
  onSelect: (template: Template) => void;
  onOpenSettings: () => void;
}

const TemplateList: React.FC<Props> = ({ templates, onSelect, onOpenSettings }) => {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-header-main">
          <h1>Modelos de Documento</h1>
          <p>Selecione um modelo para começar a preencher um documento.</p>
        </div>
        <div className="header-actions">
          <button className="icon-button with-icon config-button" onClick={onOpenSettings} title="Configurações" aria-label="Configurações">
            <span className="button-icon-mask" style={{ maskImage: `url(${configIcon})`, WebkitMaskImage: `url(${configIcon})` }} aria-hidden="true" />
            <span>Configurações</span>
          </button>
        </div>
      </div>

      {templates.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhum modelo configurado</h3>
          <p>Crie campos e modelos na área de configuração para começar.</p>
          <button className="primary-button" onClick={onOpenSettings}>Abrir Configuração</button>
        </div>
      ) : (
        <div className="card-list">
          {templates.map((template) => (
            <div key={template.id} className="card clickable" onClick={() => onSelect(template)}>
              <h3 className="card-title">{template.name}</h3>
              <p className="card-subtitle">{template.description || 'Sem descrição'}</p>
              <div className="card-meta">{template.fieldIds.length} campo{template.fieldIds.length === 1 ? '' : 's'}</div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default TemplateList;
