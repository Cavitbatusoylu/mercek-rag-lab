import { LANDING_PATH } from '../app/routes';
import { formatHash } from '../lib/router/hash';
import { useHashLocation } from '../lib/router/useHashLocation';
import { PageHeader } from './PageParts';

export function NotFoundPage() {
  const { path } = useHashLocation();
  return (
    <article className="space-y-6">
      <PageHeader title="Sayfa bulunamadı" />
      <p>
        <code className="rounded-xs bg-sunken px-1 py-0.5">{path}</code> adresinde bir sayfa yok.
        Bağlantı eski olabilir ya da bu bölüm henüz eklenmemiş olabilir.
      </p>
      <p>
        <a
          href={formatHash(LANDING_PATH)}
          className="font-medium text-accent underline decoration-1 underline-offset-4 hover:decoration-2"
        >
          Ana sayfaya dön
        </a>
      </p>
    </article>
  );
}
