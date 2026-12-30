import { AlertCircle, Archive, CheckCircle2, Clock, PackageCheck, Receipt, Store, Truck, Undo2, XCircle } from 'lucide-react';
import Thumb from '@/components/ui/Thumb';

/** Ícono y color por tipo de aviso (mismos eventos que apps/notifications/messages.py). */
const ICONS = {
  order_placed_transfer: { Icon: Receipt, tone: 'bg-coast-cream text-coast-ink' },
  order_placed_coordinate: { Icon: Receipt, tone: 'bg-coast-cream text-coast-ink' },
  order_paid: { Icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700' },
  order_shipped: { Icon: Truck, tone: 'bg-sky-50 text-sky-700' },
  order_ready_for_pickup: { Icon: Store, tone: 'bg-emerald-50 text-emerald-700' },
  order_delivered: { Icon: PackageCheck, tone: 'bg-uns-stage text-coast-ink' },
  order_transfer_rejected: { Icon: AlertCircle, tone: 'bg-coast-red-soft text-coast-red-dark' },
  order_cancelled: { Icon: XCircle, tone: 'bg-coast-red-soft text-coast-red-dark' },
  claim_ready: { Icon: Archive, tone: 'bg-coast-cream text-coast-ink' },
  claim_due: { Icon: Clock, tone: 'bg-amber-50 text-amber-800' },
  claim_paid: { Icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700' },
  claim_receipt_rejected: { Icon: AlertCircle, tone: 'bg-coast-red-soft text-coast-red-dark' },
  order_refunded: { Icon: Undo2, tone: 'bg-uns-stage text-coast-ink' },
};

/** Con fotos, las cartas del aviso en abanico y el ícono chiquito en la esquina; sin fotos, solo el ícono. */
export default function NotificationIcon({ event, images, unread = false, size = 36 }) {
  const { Icon, tone } = ICONS[event] || { Icon: Receipt, tone: 'bg-uns-stage text-coast-ink' };
  if (images?.length) {
    return (
      <span className={`notice-fan ${unread ? '' : 'is-read'}`} aria-hidden="true">
        {images.slice(0, 3).map((src, index, all) => (
          <span key={src} className="notice-fan__card" style={{ '--turn': index - (all.length - 1) / 2 }}><Thumb src={src} className="h-full w-full object-cover" /></span>
        ))}
        <span className={`notice-fan__badge ${tone}`}><Icon size={11} strokeWidth={2.4} /></span>
      </span>
    );
  }
  return (
    <span className="notice-icon">
      <span
        className={`flex shrink-0 items-center justify-center rounded-full ${tone} ${unread ? '' : 'opacity-70'}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <Icon size={Math.round(size * 0.47)} strokeWidth={2} />
      </span>
    </span>
  );
}
