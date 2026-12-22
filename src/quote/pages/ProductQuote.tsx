import { MessageCircle } from 'lucide-react';
import { Button, IconButton, Modal } from '@/shared/ui';
import { QuoteActions, QuoteConditions, QuoteOpened, WhatsAppLink } from '../components/QuoteSteps';
import { useProductQuote } from '../hooks';
import styles from './ProductQuote.module.css';

export type ProductQuoteProps = {
  product: { name: string; sku: string };
  /** full: botón de la ficha · icon: botón redondo de la tarjeta del catálogo */
  variant?: 'full' | 'icon';
};

/** Consulta individual por WhatsApp (RF-17): no agrega al carrito ni lo modifica. */
export function ProductQuote({ product, variant = 'full' }: ProductQuoteProps) {
  const quote = useProductQuote(product);

  return (
    <>
      {variant === 'icon' ? (
        <IconButton
          label={`Consultar ${product.name} por WhatsApp`}
          icon={<MessageCircle size={19} />}
          className={styles.icon}
          onClick={quote.open}
        />
      ) : (
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          className={styles.full}
          leftIcon={<MessageCircle size={20} aria-hidden="true" />}
          onClick={quote.open}
        >
          Consultar este repuesto por WhatsApp
        </Button>
      )}

      <Modal
        open={quote.step !== 'idle'}
        onClose={quote.close}
        title={quote.step === 'opened' ? 'Abrimos WhatsApp con tu mensaje' : 'Antes de continuar'}
        size="sm"
        focusKey={quote.step}
        closeOnBack
        footer={
          <QuoteActions>
            <Button variant="secondary" onClick={quote.close}>
              {quote.step === 'opened' ? 'Cerrar' : 'Cancelar'}
            </Button>
            <WhatsAppLink href={quote.whatsappHref} onOpen={quote.markOpened}>
              {quote.step === 'opened' ? 'Abrir de nuevo' : 'Abrir WhatsApp'}
            </WhatsAppLink>
          </QuoteActions>
        }
      >
        {quote.step === 'opened' ? <QuoteOpened /> : <QuoteConditions variant="product" />}
      </Modal>
    </>
  );
}
