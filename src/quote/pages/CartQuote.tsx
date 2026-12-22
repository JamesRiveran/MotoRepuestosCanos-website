import { MessageCircle } from 'lucide-react';
import { formatColones } from '@/shared/format';
import { Button, Modal } from '@/shared/ui';
import {
  QuoteActions,
  QuoteChanges,
  QuoteChecking,
  QuoteConditions,
  QuoteError,
  QuoteOpened,
  WhatsAppLink,
} from '../components/QuoteSteps';
import { useCartQuote } from '../hooks';
import styles from './CartQuote.module.css';

const TITLES = {
  checking: 'Verificando precios actuales…',
  error: 'No pudimos verificar los precios',
  changes: 'Actualizamos tu carrito',
  conditions: 'Antes de continuar',
  opened: 'Abrimos WhatsApp con tu mensaje',
} as const;

/** «Consultar disponibilidad» del carrito: revalidación, cambios, condiciones y WhatsApp (fase 4). */
export function CartQuote() {
  const quote = useCartQuote();
  const { step } = quote;

  return (
    <>
      <Button
        size="lg"
        fullWidth
        className={styles.button}
        leftIcon={<MessageCircle size={20} aria-hidden="true" />}
        disabled={!quote.canQuote}
        onClick={quote.start}
      >
        Consultar disponibilidad
      </Button>

      <Modal
        open={step.name !== 'idle'}
        onClose={quote.close}
        title={step.name === 'idle' ? '' : TITLES[step.name]}
        dismissible={step.name !== 'checking'}
        focusKey={step.name}
        closeOnBack
        size="sm"
        footer={
          step.name === 'error' ? (
            <QuoteActions>
              <Button variant="secondary" onClick={quote.close}>
                Cancelar
              </Button>
              <Button onClick={quote.start}>Reintentar</Button>
            </QuoteActions>
          ) : step.name === 'changes' ? (
            <QuoteActions>
              <Button variant="secondary" onClick={quote.close}>
                Revisar carrito
              </Button>
              {!step.allRemoved && <Button onClick={quote.toConditions}>Continuar</Button>}
            </QuoteActions>
          ) : step.name === 'conditions' ? (
            <QuoteActions>
              <Button variant="secondary" onClick={quote.close}>
                Cancelar
              </Button>
              <WhatsAppLink href={quote.whatsappHref} onOpen={quote.markOpened}>
                Abrir WhatsApp
              </WhatsAppLink>
            </QuoteActions>
          ) : step.name === 'opened' ? (
            <QuoteActions>
              <Button variant="secondary" onClick={quote.close}>
                Cerrar
              </Button>
              <WhatsAppLink href={quote.whatsappHref} onOpen={quote.markOpened}>
                Abrir de nuevo
              </WhatsAppLink>
            </QuoteActions>
          ) : undefined
        }
      >
        {step.name === 'checking' && <QuoteChecking />}
        {step.name === 'error' && <QuoteError />}
        {step.name === 'changes' && (
          <QuoteChanges changes={step.changes} total={quote.total} isEmpty={step.allRemoved} />
        )}
        {step.name === 'conditions' && (
          <QuoteConditions
            variant="cart"
            summary={{ label: quote.countLabel, total: formatColones(quote.total) }}
          />
        )}
        {step.name === 'opened' && <QuoteOpened />}
      </Modal>
    </>
  );
}
