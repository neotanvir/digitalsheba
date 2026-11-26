import Link from "next/link";
import { Suspense } from "react";
import Cover from "@/components/Cover";
import ProductGrid from "@/components/ProductGrid";
import { getProducts, getSettings } from "@/lib/db";
import { taka, waLink } from "@/lib/utils";

export default async function Home() {
  const [products, site] = await Promise.all([getProducts(), getSettings()]);
  const { categories, services } = site;
  const specials = products.filter((p) => p.special);

  return (
    <>
      <div className="wrap">
        <section className="hero">
          <h1>{site.heroTitle} <span>{site.heroHighlight}</span></h1>
          <div className="marquee">
            <div className="track">
              {/* Rendered twice so the scroll loops without a gap. */}
              {[0, 1].map((copy) => (
                <div key={copy} aria-hidden={copy === 1}>
                  {categories.map((c) => (
                    <Link key={c.name} href={`/?category=${encodeURIComponent(c.name)}#shop`} tabIndex={copy ? -1 : undefined}>
                      <i>{c.icon}</i>{c.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {specials.length > 0 && (
          <section className="special">
            <h2>🔥 Today Special</h2>
            <div className="special-row">
              {specials.map((p) => (
                <Link key={p.slug} href={`/step/${p.slug}`}>
                  <Cover product={p} brand={site.name} width={300} />
                  <b>{p.name}</b>
                  <small>{p.categories.join(", ")}</small>
                  <span>{p.oldPrice > p.price && <del>{taka(p.oldPrice)}</del>} {taka(p.price)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <Suspense>
        <ProductGrid />
      </Suspense>

      <section id="services" className="services">
        <div className="wrap">
          <p className="pill">✨ আমাদের সার্ভিসসমূহ</p>
          <h2>আপনার ব্যবসাকে ডিজিটাল করুন আমাদের সাথে</h2>
          <p className="muted center">ওয়েবসাইট থেকে মার্কেটিং — প্রয়োজনীয় ডিজিটাল সার্ভিস এক জায়গায়।</p>
          <div className="service-grid">
            {services.map((s) => (
              <article key={s.title}>
                {s.popular && <span className="hot">🔥 জনপ্রিয়</span>}
                <i>{s.icon}</i>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <a className="btn green" href={waLink(site.whatsapp, s.title)} target="_blank" rel="noopener noreferrer">হোয়াটসঅ্যাপে যোগাযোগ</a>
              </article>
            ))}
          </div>
          <div className="cta-banner">
            <h2>আপনার প্রজেক্ট নিয়ে কথা বলতে চান?</h2>
            <p>এখনই হোয়াটসঅ্যাপে মেসেজ দিন।</p>
            <a className="btn green" href={waLink(site.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp এ মেসেজ করুন</a>
            {site.phone && <p>📞 <a href={`tel:${site.phone}`}>{site.phone}</a></p>}
          </div>
        </div>
      </section>
    </>
  );
}
