# Editor Automático de Modelos
**Version:** v2  
**Language:** PT-BR

**Editor Automático de Modelos** is a Chrome extension for creating and filling reusable document templates. It lets you define custom fields, compose documents with placeholders, and populate them using text selected on webpages. By turning repetitive copy-and-paste into a guided workflow, it reduces manual work and speeds up document preparation.

## Features

- **Employee registration and management**: Register employees with name and position, and edit or remove them from the configuration page.
- **Custom field creation and management**: Define fields with a label, key, placeholder, type (`text`, `cpf`, `date`, or `employee`), required flag, and optional append mode.
- **Document template creation and editing**: Create templates with a name, description, header, body, and footer, and choose which fields belong to each template.
- **Quill-based text editing**: Format document content with font, size, bold, alignment, lists, indentation, and other toolbar options.
- **Placeholder insertion and automatic replacement**: Insert field placeholders such as `<<field_key>>` at the cursor and replace them automatically when values are filled.
- **Custom `Ctrl + Right-Click` workflow**: Select text on any webpage and open the field menu with `Ctrl + Right-Click` to assign the selection to a field of the active template.
- **Automatic date handling**: `date` fields are filled automatically with the current date formatted in full.
- **Employee selection and signing workflow**: Templates with an `employee` field let you select the responsible signer from the registered employees before generating the final document.
- **JSON data export and import**: Export employees, fields, and templates to a versioned JSON backup file and restore it on another browser or computer.

## Technologies

- **TypeScript**/**JavaScript**.
- **HTML**/**CSS**.
- **React 18**.
- **Quill.js**.
- **Sonner**.
- **Webpack 5**.

## Project Structure

```text
.
├── public/
│   ├── icons/                  Extension icons (16, 32, 48, 128 px)
│   ├── images/                 Interface screenshots used in this README
│   ├── styles/print.css        Print stylesheet for generated documents
│   └── manifest.json           Chrome Extension Manifest V3 configuration
├── src/
│   ├── assets/
│   │   ├── gifs/               Instructional GIFs for the Home screen
│   │   ├── icons/              SVG icons used in the interface
│   │   └── images/             Extension logo image
│   ├── components/             React UI components (popup and options screens)
│   ├── scripts/                Background service worker and content script
│   ├── styles/                 Global CSS and Sonner notification styles
│   ├── types/                  Shared TypeScript types and asset declarations
│   ├── utils/                  Storage, backup, formatting, and rendering helpers
│   ├── options.html            Options page HTML
│   ├── options.tsx             Options page entry point
│   ├── popup.html              Popup HTML
│   └── popup.tsx               Popup entry point
├── scripts/
│   └── package.js              Creates extension.zip from the production build
├── docs/                       Privacy policy page (index.html and index.md)
├── dist/                       Generated extension build (loaded into Chrome)
├── package.json                Dependencies and npm scripts
├── tsconfig.json               TypeScript configuration
└── webpack.config.js           Webpack build configuration
```

## Installation and Build

### Prerequisites

- Node.js and npm
- Google Chrome

### Install dependencies

```bash
git clone <repository-url>
npm install
```

### Development

Run Webpack in watch mode to rebuild on file changes:

```bash
npm run dev
```

### Production build

Generate the production extension in `dist/`:

```bash
npm run build
```

### Load the extension in Google Chrome

1. Open Chrome and go to `chrome://extensions/`.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the generated `dist/` folder.
5. The extension will appear in the toolbar and its options page will open on first install.

## Gallery

<table>
  <tr>
    <td colspan="2" align="center">
      <strong>Employee registration</strong><br>
      <img src="public/images/tela_funcionarios.png" alt="Employee registration screen"><br>
      Register the employees who can sign generated documents.
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>Custom fields</strong><br>
      <img src="public/images/tela_campos.png" alt="Custom field management screen"><br>
      Create fields and generate the placeholders used in templates.
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>Document templates</strong><br>
      <img src="public/images/tela_modelos.png" alt="Document template editor screen"><br>
      Compose formatted templates and insert placeholders at the cursor.
    </td>
  </tr>
  <tr>
    <td align="center">
      <strong>Extension popup</strong><br>
      <img src="public/images/extensao_1.png" alt="Extension popup screen"><br>
      Browse available templates and open the configuration page.
    </td>
    <td align="center">
      <strong>Popup document view</strong><br>
      <img src="public/images/extensao_2.png" alt="Popup document review screen"><br>
      Preview a template, start filling it, or review and print the finished document.
    </td>
  </tr>
</table>
