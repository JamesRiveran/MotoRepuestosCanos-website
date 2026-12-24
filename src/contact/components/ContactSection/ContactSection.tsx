import type { BusinessInfo, ResponsivePhoto } from '@/shared/config';
import { SectionHeader } from '@/shared/ui';
import { ContactCards } from '../ContactCards/ContactCards';
import { ContactHighlights } from '../ContactHighlights/ContactHighlights';

export type ContactSectionProps = {
  info: BusinessInfo;
  whatsappHref: string;
  /** 1 en la página de Contacto, 2 como sección del inicio. */
  level?: 1 | 2;
  /** Incrusta el mapa de Google. Solo en /contacto: en el inicio pesaría demasiado. */
  showMap?: boolean;
  /**
   * Foto del local (inicio, AV2): los datos van en una columna y la foto al lado, con «Cómo
   * llegar» encima. Sin foto, las tarjetas de siempre.
   */
  photo?: ResponsivePhoto | null;
};

/** «Contacto» del inicio y de /contacto. Sin dirección no se invita a visitar el local. */
export function ContactSection({
  info,
  whatsappHref,
  level = 2,
  showMap = false,
  photo = null,
}: ContactSectionProps) {
  const title = info.address ? 'Visítanos o escríbenos' : 'Escríbenos';
  return (
    <section aria-labelledby="contacto-titulo">
      <SectionHeader title={title} titleId="contacto-titulo" level={level} />
      {photo && !showMap ? (
        <ContactHighlights info={info} whatsappHref={whatsappHref} photo={photo} />
      ) : (
        <ContactCards info={info} whatsappHref={whatsappHref} showMap={showMap} />
      )}
    </section>
  );
}
