import {
  CalendarDays,
  Contact,
  Link as LinkIcon,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Phone,
  Type,
  Wifi,
  type LucideIcon,
} from "lucide-react";

import type { QrContentType } from "@/lib/qr/qrContent";

/** Ícone de cada tipo de conteúdo (seletor, cartões da lista e filtros). */
export const CONTENT_TYPE_ICONS: Record<QrContentType, LucideIcon> = {
  URL: LinkIcon,
  WHATSAPP: MessageCircle,
  WIFI: Wifi,
  VCARD: Contact,
  TEXT: Type,
  EMAIL: Mail,
  PHONE: Phone,
  SMS: MessageSquareText,
  LOCATION: MapPin,
  EVENT: CalendarDays,
};
