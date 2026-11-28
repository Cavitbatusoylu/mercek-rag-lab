import { useEffect, useState } from 'react';
import { Button } from '../../ui/Button';

type Status = 'idle' | 'copied' | 'failed';

/**
 * Copies the current address. The lab keeps its whole state in the URL, so
 * the link reproduces exactly this run. Nothing is sent anywhere: the
 * clipboard is local.
 */
export function CopyLinkButton({ label = 'Bağlantıyı kopyala' }: { label?: string }) {
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    if (status === 'idle') return;
    const timer = window.setTimeout(() => setStatus('idle'), 4000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <div className="space-y-2">
      <Button size="sm" onClick={copy}>
        {label}
      </Button>
      <p role="status" className="text-xs text-ink-muted">
        {status === 'copied' && 'Bağlantı panoya kopyalandı. Açan kişi aynı ayarları ve aynı soruyu görür.'}
        {status === 'failed' && 'Tarayıcı panoya yazmaya izin vermedi. Adres çubuğundaki bağlantıyı kopyalayabilirsin; ayarların tamamı orada.'}
      </p>
    </div>
  );
}
