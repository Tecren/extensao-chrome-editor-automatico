import { SONNER_BASE_CSS } from './sonnerBaseStyles';

export const NOTIFICATION_CSS = `
${SONNER_BASE_CSS}

[data-sonner-toaster][data-sonner-theme="light"] {
  --normal-bg: #f8f8ff;
  --normal-border: #6b82ea;
  --normal-text: #000000;
  --success-bg: #f8f8ff;
  --success-border: #21c197;
  --success-text: #000000;
  --error-bg: #f8f8ff;
  --error-border: #e65a67;
  --error-text: #000000;
  --border-radius: 12px;
  font-family: Inter, "Segoe UI", Arial, sans-serif;
  z-index: 2147483646;
}
[data-sonner-toaster] [data-sonner-toast][data-styled="true"] {
  padding: 12px 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  transition: transform 0.25s ease, opacity 0.25s ease, height 0.25s ease, box-shadow 0.2s ease;
}
[data-sonner-toaster] [data-sonner-toast][data-styled="true"] [data-title] {
  font-size: 13px;
  font-weight: 600;
  color: #000000;
}
[data-sonner-toaster] [data-sonner-toast][data-styled="true"][data-type="success"] {
  border: 1px solid #21c197;
}
[data-sonner-toaster] [data-sonner-toast][data-styled="true"][data-type="success"] [data-icon] {
  color: #21c197;
}
[data-sonner-toaster] [data-sonner-toast][data-styled="true"][data-type="error"] {
  border: 1px solid #e65a67;
}
[data-sonner-toaster] [data-sonner-toast][data-styled="true"][data-type="error"] [data-icon] {
  color: #e65a67;
}
`;
