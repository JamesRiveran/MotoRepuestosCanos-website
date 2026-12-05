import { MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './QuoteSteps.module.css';

export type WhatsAppLinkProps = {
  href: string;
  onOpen: () => void;
  children: ReactNode;
};

/** Enlace real a WhatsApp: lo pulsa el cliente, así el navegador no lo bloquea como ventana emergente. */
export function WhatsAppLink({ href, onOpen, children }: WhatsAppLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.whatsapp}
      onClick={onOpen}
    >
      <MessageCircle size={18} aria-hidden="true" />
      {children}
    </a>
  );
}
