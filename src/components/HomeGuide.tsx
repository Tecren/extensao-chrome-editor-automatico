import React from 'react';
import employeeIcon from '../assets/icons/employe.svg';
import fieldIcon from '../assets/icons/field.svg';
import templateIcon from '../assets/icons/template.svg';
import filesIcon from '../assets/icons/files.svg';
import mouseIcon from '../assets/icons/mouse.svg';
import gif1 from '../assets/gifs/gif_1.gif';
import gif2 from '../assets/gifs/gif_2.gif';
import gif3 from '../assets/gifs/gif_3.gif';
import gif4 from '../assets/gifs/gif_4.gif';

interface GuideSection {
  number: number;
  title: string;
  icon: string;
  paragraphs?: string[];
  steps?: string[];
  gif?: string;
  gifAlt?: string;
  wide?: boolean;
  textOnly?: boolean;
  notice?: string;
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    number: 1,
    title: 'Cadastro de funcionários',
    icon: employeeIcon,
    paragraphs: [
      'Acesse Funcionários no menu lateral. Cadastre ali as pessoas que vão assinar os documentos.',
      'Preencha o nome e o cargo e clique em Salvar Funcionário.'
    ],
    gif: gif1,
    gifAlt: 'Demonstração do cadastro de funcionários na tela Funcionários'
  },
  {
    number: 2,
    title: 'Criação dos campos',
    icon: fieldIcon,
    paragraphs: [
      'Acesse Campos no menu lateral. Crie um campo para cada informação que será preenchida depois nos modelos de documento.',
      'Informe o nome e o tipo do campo e clique em Salvar Campo. Cada campo cria um placeholder, como <<nome_do_campo>>, para marcar onde a informação vai aparecer no documento.'
    ],
    gif: gif2,
    gifAlt: 'Demonstração da criação de campos personalizados na tela Campos'
  },
  {
    number: 3,
    title: 'Criação de modelo',
    icon: templateIcon,
    paragraphs: [
      'Acesse Modelos no menu lateral, clique em Novo Modelo e informe o nome do documento.',
      'Escreva e formate o texto usando a barra de ferramentas. Na lista de placeholders, clique no campo desejado para inseri-lo no documento.',
      'Clique em Salvar Modelo para deixar o documento pronto para uso.'
    ],
    gif: gif3,
    gifAlt: 'Demonstração da criação de um modelo com placeholders na tela Modelos'
  },
  {
    number: 4,
    title: 'Exportando e importando dados',
    icon: filesIcon,
    paragraphs: [
      'Acesse Arquivos no menu lateral para transferir toda a configuração para outro computador sem precisar cadastrar funcionários, campos e modelos novamente.'
    ],
    steps: [
      'Clique em Exportar dados para baixar um arquivo JSON com os funcionários, os campos personalizados e os modelos salvos neste navegador.',
      'Guarde o arquivo baixado e transfira-o para o outro computador.',
      'No computador de destino, acesse Arquivos, selecione o arquivo JSON em Selecionar arquivo de backup e clique em Importar dados.',
      'IMPORTANTE: A importação substitui os dados atualmente salvos, então leia atentamente a mensagem.'
    ],
    textOnly: true
  },
  {
    number: 5,
    title: 'Usando a extensão',
    icon: mouseIcon,
    paragraphs: [
      'Com os modelos configurados, siga estas etapas para preencher um documento na página da web:'
    ],
    steps: [
      'Abra uma página da web que contenha as informações necessárias para o documento.',
      'Clique no ícone da extensão na barra de ferramentas do Chrome.',
      'Selecione o modelo de documento desejado e confira a pré-visualização.',
      'Clique em Iniciar Preenchimento para iniciar a sessão de edição.',
      'Selecione na página o texto que deve ser atribuído a um campo.',
      'Pressione Ctrl + botão direito do mouse sobre o texto selecionado para abrir o menu de campos personalizados.',
      'Escolha o campo correspondente. O menu exibe apenas os campos que pertencem ao modelo ativo.',
      'O texto selecionado preenche todas as ocorrências do placeholder correspondente no documento.',
      'Os campos do tipo Data são preenchidos automaticamente com a data atual e os campos do tipo Funcionário são definidos na seleção do responsável pela assinatura.',
      'Reabra a extensão para revisar o documento preenchido, selecione o funcionário responsável quando houver campo de assinatura e clique em Finalizar e Imprimir.'
    ],
    notice: 'O menu de campos é aberto com Ctrl + botão direito do mouse e somente aparece quando há um modelo ativo com campos preenchíveis.',
    gif: gif4,
    gifAlt: 'Demonstração do preenchimento de um documento usando a extensão no navegador',
    wide: true
  }
];

export const HomeGuide: React.FC = () => (
  <div className="home-guide">
    <div className="content-header">
      <h2>Início</h2>
      <p>Siga as etapas abaixo para configurar a extensão e preencher seus documentos automaticamente.</p>
    </div>
    <div className="guide-sections">
      {GUIDE_SECTIONS.map((section) => (
        <section
          key={section.number}
          className={[
            'guide-section',
            section.wide ? 'wide' : '',
            section.textOnly ? 'text-only' : ''
          ].filter(Boolean).join(' ')}
        >
          <div className="guide-header">
            <span className="badge">{section.number}</span>
            <span
              className="button-icon-mask"
              style={{ maskImage: `url(${section.icon})`, WebkitMaskImage: `url(${section.icon})` }}
              aria-hidden="true"
            />
            <h3>{section.title}</h3>
          </div>
          <div className="guide-body">
            <div className="guide-content">
              {section.paragraphs?.map((text, index) => <p key={index}>{text}</p>)}
              {section.steps && (
                <ol className="guide-steps">
                  {section.steps.map((step, index) => <li key={index}>{step}</li>)}
                </ol>
              )}
            </div>
            {section.gif && (
              <figure className="guide-media">
                <img className="guide-gif" src={section.gif} alt={section.gifAlt} />
                {section.wide && section.notice && (
                  <figcaption className="guide-caption">{section.notice}</figcaption>
                )}
              </figure>
            )}
          </div>
        </section>
      ))}
    </div>
  </div>
);
