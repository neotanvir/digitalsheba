export type Landing = {
  tag: string; // small label beside the brand name
  kicker: string;
  headline: string;
  headlineHighlight: string; // shown in red after the headline
  lead: string;
  leadBold: string;
  learn: string[];
  badge: string;
  cta: string;
  facts: string[];
  why: { eyebrow: string; title: string; titleHighlight: string; cards: string[] };
  audience: { eyebrow: string; title: string; items: string[]; cta: string; note: string };
};

export type Product = {
  id: string; // permanent; the link name (slug) can be reused after a delete, this cannot
  slug: string;
  name: string;
  categories: string[];
  price: number;
  oldPrice: number;
  image?: string; // Cloudinary public ID, full URL or /public path
  gallery?: string[]; // extra pictures on the landing page
  color: string; // accent used by the generated artwork
  special?: boolean; // appears in the "Today Special" box
  hidden?: boolean; // kept in the dashboard but not shown on the store
  physical?: boolean; // shipped by courier, so checkout asks for an address
  landing?: Landing; // omit to use the automatic landing page
};

export type NewProduct = Omit<Product, "id">;

/** The only product fields sent to the browser. Never add file locations or other private data. */
export type ProductCard = Pick<Product, "slug" | "name" | "categories" | "price" | "oldPrice" | "image" | "color" | "physical">;
export const toCard = ({ slug, name, categories, price, oldPrice, image, color, physical }: Product): ProductCard => ({
  slug, name, categories, price, oldPrice, image, color, physical,
});

export type Category = { name: string; icon: string };
export type Service = { icon: string; title: string; text: string; popular?: boolean };

export type Settings = {
  name: string;
  domain: string;
  description: string;
  whatsapp: string; // international format, digits only
  phone: string;
  logo?: string; // replaces the name in the store header
  heroTitle: string;
  heroHighlight: string;
  categories: Category[];
  services: Service[];
};

export type Pages = Record<string, { title: string; body: string[] }>;

export const ORDER_STATUSES = ["new", "paid", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItem = { productId?: string; slug: string; name: string; price: number; qty: number };

export type Order = {
  id: number;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  address: string; // empty for digital-only orders
  courier: string; // courier name at the time of shipping
  tracking: string;
};

export type OrderEvent = { orderId: number; createdAt: string; actorName: string; from: OrderStatus; to: OrderStatus };

/** trackingUrl may contain {code}, replaced by the tracking number. */
export type Courier = { id: string; name: string; trackingUrl: string };

export const discount = (p: Pick<Product, "price" | "oldPrice">) => (p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

export function getLanding(p: Pick<Product, "landing" | "name" | "categories">): Landing {
  return (
    p.landing ?? {
      tag: "ORIGINAL",
      kicker: p.categories.join(" • "),
      headline: p.name,
      headlineHighlight: "এখন অফার মূল্যে",
      lead: "অর্ডার করুন অনলাইনে—",
      leadBold: "দ্রুত ডেলিভারি।",
      learn: ["সহজ অর্ডার প্রক্রিয়া", "ডিজিটাল ডেলিভারি", "হোয়াটসঅ্যাপে সাপোর্ট", "সাশ্রয়ী মূল্য"],
      badge: "বর্তমান অফার",
      cta: "সংগ্রহ করুন",
      facts: ["Digital Product", "অফার মূল্য"],
      why: { eyebrow: "কেন কিনবেন?", title: p.name, titleHighlight: "কেন আপনার দরকার?", cards: ["সময় বাঁচান", "খরচ কমান", "সহজে ব্যবহার করুন"] },
      audience: {
        eyebrow: "কারা কিনবেন?",
        title: "পণ্যটি আপনার জন্য",
        items: ["দ্রুত শুরু করতে চান", "কম খরচে ভালো সমাধান চান"],
        cta: "এখনই অর্ডার করুন",
        note: "অর্ডার নিশ্চিত হলে পণ্যটি পাঠিয়ে দেওয়া হবে।",
      },
    }
  );
}

export type Media = { id: number; src: string; source: "cloudinary" | "local" | "link"; name: string; alt: string; bytes: number; createdAt: string };

export const ROLES = ["SUPER_ADMIN", "ADMIN", "MANAGER"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = { SUPER_ADMIN: "Super Admin", ADMIN: "Admin", MANAGER: "Manager" };
const RANK: Record<Role, number> = { SUPER_ADMIN: 3, ADMIN: 2, MANAGER: 1 };
export type SessionUser = { id: number; name: string; email: string; role: Role };
export type User = SessionUser & { password: string; active: boolean; version: number; createdAt: string };
export const hasRole = (user: { role: Role }, minimum: Role) => RANK[user.role] >= RANK[minimum];
/** Only a Super Admin may create or change another Super Admin. */
export const canManage = (actor: { role: Role }, target: Role) => hasRole(actor, "ADMIN") && (target !== "SUPER_ADMIN" || actor.role === "SUPER_ADMIN");
