import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Brand from "@/components/Brand";
import Cover from "@/components/Cover";
import WhatsAppButton from "@/components/WhatsAppButton";
import { getProduct, getSettings } from "@/lib/db";
import { getLanding } from "@/lib/types";
import { imageUrl, taka } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getProduct((await params).slug))?.name };
}

export default async function LandingPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const site = await getSettings();
  const l = getLanding(product);
  const checkout = `/step/${product.slug}/checkout`;
  const price = taka(product.price);

  return (
    <main className="lp">
      <section className="lp-hero">
        <div className="lp-media"><Cover product={product} brand={site.name} width={900} /></div>
        <div className="lp-copy">
          <p className="lp-brand"><Link href="/"><Brand settings={site} /></Link><span>{l.tag}</span></p>
          <p className="lp-kicker">{l.kicker}</p>
          <h1>{l.headline} <span>{l.headlineHighlight}</span></h1>
          <p className="lp-lead">{l.lead}<b>{l.leadBold}</b></p>
          <ul className="lp-learn">{l.learn.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="lp-price">
            {product.oldPrice > product.price && <del>{taka(product.oldPrice)}</del>}
            <strong>{price}</strong>
            <span>{l.badge}</span>
          </p>
          <Link href={checkout} className="lp-btn">{price}-এ {l.cta} →</Link>
          <p className="lp-facts">{l.facts.join(" • ")}</p>
        </div>
      </section>

      {!!product.gallery?.length && (
        <section className="lp-gallery" aria-label="More pictures">
          {product.gallery.map((src, i) => {
            const url = imageUrl(src, 700);
            // eslint-disable-next-line @next/next/no-img-element
            return url ? <img key={src} src={url} alt={`${product.name} ${i + 1}`} loading="lazy" /> : null;
          })}
        </section>
      )}

      <section className="lp-why">
        <p className="lp-kicker">{l.why.eyebrow}</p>
        <h2>{l.why.title} <span>{l.why.titleHighlight}</span></h2>
        <ol>{l.why.cards.map((card) => <li key={card}>{card}</li>)}</ol>
      </section>

      <section className="lp-audience">
        <div>
          <p className="lp-kicker">{l.audience.eyebrow}</p>
          <h2>{l.audience.title}</h2>
          <ul>{l.audience.items.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="lp-big">{price}</p>
          <p className="lp-chips">{l.facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
          <Link href={checkout} className="lp-btn">{l.audience.cta} →</Link>
          <p className="muted">{l.audience.note}</p>
        </div>
      </section>

      <div className="lp-sticky">
        <p><small>বর্তমান মূল্য</small><b>{price}</b></p>
        <Link href={checkout} className="lp-btn">এখনই অর্ডার করুন →</Link>
      </div>
      <WhatsAppButton />
    </main>
  );
}
