import { Feed } from '@/components/feed/Feed';
import { avatarPhoto } from '@/lib/avatar';
import { getReels } from '@/lib/reels';

export default function Home() {
  return <Feed reels={getReels()} photo={avatarPhoto()} />;
}
