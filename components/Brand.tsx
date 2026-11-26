import type { Settings } from "@/lib/types";
import { imageUrl } from "@/lib/utils";

/** The logo if one is set, otherwise the store name. */
export default function Brand({ settings }: { settings: Settings }) {
  const url = settings.logo ? imageUrl(settings.logo, 360) : null;
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={settings.name} /> : <>{settings.name}</>;
}
