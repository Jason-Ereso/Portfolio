import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Feed } from '@/components/feed/Feed';
import { avatarPhoto } from '@/lib/avatar';
import { getReel, getReels } from '@/lib/reels';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getReels().map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const reel = getReel((await params).slug);
  if (!reel) return {};
  const title = reel.title.includes(reel.brand) ? reel.title : `${reel.title} for ${reel.brand}`;
  return {
    title,
    description: reel.caption,
    openGraph: { title, description: reel.caption, images: [{ url: reel.poster }], type: 'video.other', videos: [{ url: reel.src }] },
    twitter: { card: 'summary_large_image', title, images: [reel.poster] },
  };
}

async function ReelFeed({ params }: Props) {
  const { slug } = await params;
  if (!getReel(slug)) notFound();
  return <Feed reels={getReels()} startSlug={slug} photo={avatarPhoto()} />;
}

export default function ReelPage({ params }: Props) {
  return (
    <Suspense fallback={<main style={{ height: '100dvh' }} />}>
      <ReelFeed params={params} />
    </Suspense>
  );
}
