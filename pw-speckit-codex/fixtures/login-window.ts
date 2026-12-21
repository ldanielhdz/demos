import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

// Only the credential submission is rate limited. A crashed worker cannot
// block future windows, and cached sessions need no extra reservation.
export async function reserveLogin(root: string) {
  const dir = join(root, 'history', 'login-windows');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  for (let i = 0; i < 15; i++) {
    const second = Math.floor(Date.now() / 1000);
    try {
      await mkdir(join(dir, String(second)), { mode: 0o700 });
      if (Date.now() % 1000 < 750 && Math.floor(Date.now() / 1000) === second) return second;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
    await wait(Math.max(20, (second + 1) * 1000 - Date.now() + 20));
  }
  throw Error('Fresh sign-in capacity unavailable');
}
