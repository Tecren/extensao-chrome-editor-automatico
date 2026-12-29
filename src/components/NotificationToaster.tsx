import React from 'react';
import { Toaster } from 'sonner';
import { NOTIFICATION_CSS } from '../styles/notificationStyles';

export const NotificationToaster: React.FC = () => (
  <>
    <style>{NOTIFICATION_CSS}</style>
    <Toaster
      position="bottom-right"
      theme="light"
      duration={2600}
      visibleToasts={3}
      gap={8}
      offset={12}
      mobileOffset={{ left: 12, right: 12, bottom: 12 }}
      closeButton
      style={{ '--width': '320px' } as React.CSSProperties}
      toastOptions={{ className: 'dta-toast' }}
    />
  </>
);
