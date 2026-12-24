import type { ReactNode } from 'react';
import { AboutSummary } from '@/about';
import { useRecentProducts, type CatalogProduct } from '@/catalog';
import { ContactSection } from '@/contact';
import { business, content, routes, whatsappUrl } from '@/shared/config';
import { BenefitsStrip } from '../components/BenefitsStrip/BenefitsStrip';
import { BrandsStrip } from '../components/BrandsStrip/BrandsStrip';
import { HeroCarousel } from '../components/HeroCarousel/HeroCarousel';
import { HowItWorks } from '../components/HowItWorks/HowItWorks';
import { RecentProducts } from '../components/RecentProducts/RecentProducts';
import { SectionGrid } from '../components/SectionGrid/SectionGrid';
import { useHomeSections } from '../hooks';
import styles from './HomePage.module.css';

export type HomePageProps = {
  /** Acciones de cada producto (las pone la app: carrito y consulta por WhatsApp). */
  renderProductActions?: (product: CatalogProduct) => ReactNode;
};

/** Inicio (RF-49). Lo que el negocio aún no entrega (`null` en la configuración) no se muestra. */
export function HomePage({ renderProductActions }: HomePageProps) {
  const sections = useHomeSections(content.featuredSectionSlugs, content.sectionPhotos);
  const recent = useRecentProducts(4);
  const whatsappHref = whatsappUrl();

  return (
    <>
      <title>Motorepuestos Canos · Repuestos y accesorios para tu moto</title>
      <h1 className="visually-hidden">
        {business.name}: {business.tagline}
      </h1>
      <HeroCarousel slides={content.heroSlides} whatsappHref={whatsappHref} />
      <BenefitsStrip benefits={content.benefits} />
      <div className={styles.stack}>
        <SectionGrid
          sections={sections.sections}
          isLoading={sections.isLoading}
          catalogHref={routes.catalog}
        />
        <RecentProducts
          products={recent.data ?? []}
          isLoading={recent.isPending}
          catalogHref={routes.catalog}
          renderProductActions={renderProductActions}
        />
      </div>
      <HowItWorks steps={content.howItWorks} />
      <div className={styles.stack}>
        <BrandsStrip brands={content.brands} />
      </div>
      <AboutSummary about={content.about} href={routes.about} />
      <div className={`container ${styles.contact}`}>
        <ContactSection
          info={business}
          whatsappHref={whatsappHref}
          photo={content.about.photos[0] ?? null}
        />
      </div>
    </>
  );
}
