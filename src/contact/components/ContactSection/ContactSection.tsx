import type { BusinessInfo } from '@/shared/config';
import { SectionHeader } from '@/shared/ui';
import { ContactCards } from '../ContactCards/ContactCards';

export type ContactSectionProps = {
  info: BusinessInfo;
  whatsappHref: string;
  /** 1 en la página de Contacto, 2 como sección del inicio. */
  level?: 1 | 2;
  /** Incrusta el mapa de Google. Solo en /contacto: en el inicio pesaría demasiado. */
  showMap?: boolean;
};

/** «Contacto» del inicio y de /contacto. Sin dirección no se invita a visitar el local. */
export function ContactSection({
  info,
  whatsappHref,
  level = 2,
  showMap = false,
}: ContactSectionProps) {
  const title = info.address ? 'Visítanos o escríbenos' : 'Escríbenos';
  return (
    <section aria-labelledby="contacto-titulo">
      <SectionHeader eyebrow="Contacto" title={title} titleId="contacto-titulo" level={level} />
      <ContactCards info={info} whatsappHref={whatsappHref} showMap={showMap} />
    </section>
  );
}
