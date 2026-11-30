import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import manifestText from '../../public/manifest.webmanifest?raw';
import serviceWorker from '../../public/sw.js?raw';
import vercel from '../../vercel.json';
import { canRegisterServiceWorker, SERVICE_WORKER_URL } from '../lib/serviceWorker';

/**
 * The installable app (home-screen icon, offline start) depends on files
 * outside src/ that no type checker sees: the manifest, the icon files, the
 * links in index.html, the service worker and the Vercel headers. These
 * tests keep them consistent with each other.
 */

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
}

const manifest = JSON.parse(manifestText) as {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  lang: string;
  icons: ManifestIcon[];
};

/** Every file under public/, inlined as a data URL so binary files can be inspected. */
const publicFiles = import.meta.glob<string>('../../public/**/*.{png,svg}', {
  query: '?inline',
  import: 'default',
  eager: true,
});

function publicFile(path: string): string | undefined {
  return publicFiles[`../../public/${path.replace(/^\.?\//, '')}`];
}

function bytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

/** Width and height from a PNG's IHDR chunk. */
function pngSize(data: Uint8Array): { width: number; height: number; alpha: boolean } {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  expect([...data.slice(0, 8)]).toEqual(signature);
  const view = new DataView(data.buffer, data.byteOffset);
  const colourType = data[25];
  return { width: view.getUint32(16), height: view.getUint32(20), alpha: colourType === 4 || colourType === 6 };
}

function linkHref(rel: string): string | undefined {
  return new RegExp(`<link[^>]*rel="${rel}"[^>]*href="([^"]+)"`).exec(indexHtml)?.[1];
}

describe('web app manifest', () => {
  it('names the app and opens it standalone, relative to where it is served', () => {
    expect(manifest.name).toBe('Mercek RAG Lab');
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('tr');
    // Relative, like vite.config.ts `base: './'`, so any sub-path works.
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
  });

  it('lists only icons that exist, with their real pixel sizes', () => {
    for (const icon of manifest.icons) {
      const file = publicFile(icon.src);
      expect(file, icon.src).toBeDefined();
      if (icon.type !== 'image/png') continue;
      const { width, height } = pngSize(bytes(file!));
      expect(`${width}x${height}`, icon.src).toBe(icon.sizes);
    }
  });

  it('has 192 and 512 px icons for both the any and the maskable purpose', () => {
    for (const purpose of ['any', 'maskable']) {
      const sizes = manifest.icons.filter((icon) => icon.purpose === purpose && icon.type === 'image/png').map((icon) => icon.sizes);
      expect(sizes, purpose).toEqual(expect.arrayContaining(['192x192', '512x512']));
    }
  });

  it('makes maskable icons full-bleed (no transparent corners a launcher would show)', () => {
    for (const icon of manifest.icons.filter((candidate) => candidate.purpose === 'maskable')) {
      expect(pngSize(bytes(publicFile(icon.src)!)).alpha, icon.src).toBe(false);
    }
  });
});

describe('index.html icon and install links', () => {
  it('links the manifest, the favicons and the iOS home-screen icon', () => {
    expect(linkHref('manifest')).toBe('/manifest.webmanifest');
    expect(publicFile(linkHref('icon')!)).toBeDefined();
    const touchIcon = linkHref('apple-touch-icon');
    expect(touchIcon).toBeDefined();
    const { width, height, alpha } = pngSize(bytes(publicFile(touchIcon!)!));
    expect([width, height]).toEqual([180, 180]);
    // iOS fills transparency with black, so the touch icon must be opaque.
    expect(alpha).toBe(false);
  });

  it('gives the installed app a short title on the home screen', () => {
    expect(indexHtml).toContain(`name="apple-mobile-web-app-title" content="${manifest.short_name}"`);
  });
});

describe('link preview (Open Graph)', () => {
  const meta = (property: string) => indexHtml.match(new RegExp(`property="${property}" content="([^"]+)"`))?.[1];

  it('points at a 1200 × 630 image that ships with the site', () => {
    const url = meta('og:image');
    expect(url).toMatch(/^https:\/\/mercek-rag-lab\.vercel\.app\//);
    const path = new URL(url!).pathname;
    const { width, height } = pngSize(bytes(publicFile(path)!));
    expect([width, height]).toEqual([1200, 630]);
    expect(meta('og:image:width')).toBe('1200');
    expect(meta('og:image:height')).toBe('630');
    expect(indexHtml).toContain('name="twitter:card" content="summary_large_image"');
  });
});

describe('service worker', () => {
  it('is registered only in production builds that support it', () => {
    const nav = { serviceWorker: {} } as unknown as Navigator;
    expect(canRegisterServiceWorker(true, nav)).toBe(true);
    expect(canRegisterServiceWorker(false, nav)).toBe(false);
    expect(canRegisterServiceWorker(true, {})).toBe(false);
    expect(canRegisterServiceWorker(true, undefined)).toBe(false);
  });

  it('is served from the path the app registers, relative to the page', () => {
    expect(SERVICE_WORKER_URL).toBe('./sw.js');
    expect(serviceWorker).toContain("addEventListener('fetch'");
  });

  it('never intercepts other origins or non-GET requests', () => {
    expect(serviceWorker).toContain("if (request.method !== 'GET') return;");
    expect(serviceWorker).toContain('if (url.origin !== scopeUrl.origin) return;');
  });
});

describe('Vercel headers', () => {
  const headersFor = (source: string) =>
    Object.fromEntries(vercel.headers.find((rule) => rule.source === source)?.headers.map((h) => [h.key, h.value]) ?? []);

  it('builds the same way as CI and serves dist/', () => {
    expect(vercel.buildCommand).toBe('npm run build');
    expect(vercel.outputDirectory).toBe('dist');
  });

  it('caches hashed build files forever but always revalidates the page and the worker', () => {
    expect(headersFor('/assets/(.*)')['Cache-Control']).toContain('immutable');
    expect(headersFor('/sw.js')['Cache-Control']).toBe('no-cache');
    expect(headersFor('/')['Cache-Control']).toBe('no-cache');
    expect(headersFor('/index.html')['Cache-Control']).toBe('no-cache');
  });
});
