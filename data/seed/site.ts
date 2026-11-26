// Starting store settings, copied into the database on first run. Edit them in /admin afterwards.
import type { Settings } from "../../lib/types";

const categories = [
  { name: "Best Selling", icon: "⭐" },
  { name: "Ebooks", icon: "📚" },
  { name: "Templates", icon: "🧩" },
  { name: "Courses", icon: "🎓" },
  { name: "Softwares", icon: "💻" },
  { name: "Documents", icon: "📄" },
];

const services = [
  { icon: "🌐", title: "ওয়েব ডেভেলপমেন্ট", text: "ব্যবসা ও অনলাইন শপের জন্য দ্রুতগতির, মোবাইল-ফ্রেন্ডলি ওয়েবসাইট।", popular: true },
  { icon: "📱", title: "অ্যাপ ডেভেলপমেন্ট", text: "আপনার আইডিয়া থেকে ব্যবহার উপযোগী Android অ্যাপ।", popular: true },
  { icon: "🎨", title: "UI/UX ডিজাইন", text: "পরিষ্কার ও সহজে ব্যবহারযোগ্য ইন্টারফেস ডিজাইন।" },
  { icon: "🖌️", title: "গ্রাফিক্স ও লোগো", text: "লোগো, ব্যানার এবং সোশ্যাল মিডিয়ার ব্র্যান্ডিং ডিজাইন।" },
  { icon: "🎬", title: "ভিডিও এডিটিং", text: "রিলস, ইউটিউব ও বিজ্ঞাপনের ভিডিও এডিটিং।" },
  { icon: "📢", title: "ডিজিটাল মার্কেটিং", text: "সোশ্যাল মিডিয়া ও সার্চ বিজ্ঞাপন পরিচালনা।", popular: true },
  { icon: "🔍", title: "SEO সার্ভিস", text: "অন-পেজ, টেকনিক্যাল SEO এবং কিওয়ার্ড রিসার্চ।" },
  { icon: "🧾", title: "POS সফটওয়্যার", text: "দোকান ও ছোট ব্যবসার হিসাব ও ইনভেন্টরি সমাধান।" },
];

export const settings: Settings = {
  name: "YourStore", // TODO: your brand name
  domain: "yourstore.com", // TODO
  description: "Premium digital products, delivered instantly.",
  // WhatsApp number in international format, digits only. Orders are sent here.
  whatsapp: "8801924400209",
  phone: "", // TODO: shown under the contact banner; leave empty to hide
  heroTitle: "প্রিমিয়াম ডিজিটাল প্রোডাক্ট",
  heroHighlight: "এখন আরও সহজে",
  categories,
  services,
};
