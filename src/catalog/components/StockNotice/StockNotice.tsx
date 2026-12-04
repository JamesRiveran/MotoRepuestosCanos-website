import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/shared/ui';
import { stockWarning, type StockStatus } from '../../model';

/** Advertencia de disponibilidad (RF-32). Sin advertencia, no pinta nada. */
export function StockNotice({ status }: { status: StockStatus }) {
  const warning = stockWarning(status);
  if (!warning) return null;
  return (
    <Badge tone="warning" icon={<AlertTriangle size={14} />}>
      {warning}
    </Badge>
  );
}
