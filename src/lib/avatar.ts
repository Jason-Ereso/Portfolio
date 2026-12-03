import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** "/avatar.jpg" once Jason drops a photo into public/, otherwise null (monogram). */
export function avatarPhoto(): string | null {
  return existsSync(path.join(process.cwd(), 'public', 'avatar.jpg')) ? '/avatar.jpg' : null;
}
