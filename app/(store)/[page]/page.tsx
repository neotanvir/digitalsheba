import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPages } from "@/lib/db";

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getPages())[(await params).page]?.title };
}

export default async function Page({ params }: Props) {
  const pages = await getPages();
  const { page } = await params;
  const content = Object.hasOwn(pages, page) ? pages[page] : undefined;
  if (!content) notFound();
  return (
    <div className="prose">
      <h1>{content.title}</h1>
      {content.body.map((text, i) => <p key={i}>{text}</p>)}
    </div>
  );
}
