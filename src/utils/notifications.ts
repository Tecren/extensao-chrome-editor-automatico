import { toast } from 'sonner';

export type NotificationKind = 'success' | 'error';

export const notify = (message: string, kind: NotificationKind = 'success') => {
  const id = `dta-${kind}-${message}`;
  if (kind === 'success') {
    toast.success(message, { id });
    return;
  }
  toast.error(message, { id });
};
