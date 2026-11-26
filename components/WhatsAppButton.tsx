import { waLink } from "@/lib/utils";
import { getSettings } from "@/lib/db";

export default async function WhatsAppButton() {
  const { whatsapp } = await getSettings();
  if (!whatsapp) return null;
  return (
    <a className="wa-float" href={waLink(whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
      <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M3 21l1.6-5A8.5 8.5 0 1 1 8 19.4L3 21z" />
        <path d="M8.5 8.5c0 4 3 7 7 7l1-1.7-2.3-1.1-.9 1c-1.4-.6-2.4-1.6-3-3l1-.9L10.2 7.5z" />
      </svg>
    </a>
  );
}
