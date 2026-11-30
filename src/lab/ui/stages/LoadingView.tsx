import type { QueryTrace } from '../../../core/pipeline/trace';
import { ImplementationBadge } from '../../../ui/ImplementationBadge';
import { formatInteger } from '../../format';
import { StageHeader, TableScroll, TD, TH } from '../parts';

const TYPE_LABEL = { text: 'Düz metin', markdown: 'Markdown', csv: 'CSV' } as const;

export function LoadingView({ trace }: { trace: Pick<QueryTrace, 'corpus'> }) {
  const { loading } = trace.corpus;
  return (
    <div className="space-y-6">
      <StageHeader title="Yükleme" stage="loading" component={null} durationMs={loading.durationMs}>
        <p>
          Her kaynak, biçimine uygun yükleyiciyle okunur ve yapısı çıkarılır: satırlar, Markdown başlıkları, CSV satırları.
          Metin önce standart biçime getirilir (BOM kaldırılır, satır sonları LF, Unicode NFC). Kanıt aralıkları ve parça
          konumları bu metnin karakter indeksleridir.
        </p>
      </StageHeader>

      <TableScroll label="Yüklenen belgeler">
        <table className="w-full text-sm">
          <thead className="bg-surface">
            <tr>
              <th scope="col" className={TH}>Kaynak</th>
              <th scope="col" className={TH}>Yükleyici</th>
              <th scope="col" className={`${TH} text-right`}>Karakter</th>
              <th scope="col" className={`${TH} text-right`}>Satır</th>
              <th scope="col" className={`${TH} text-right`}>Başlık bölümü</th>
              <th scope="col" className={`${TH} text-right`}>Tablo satırı</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading.output.documents.map(({ document, loader, lines, sections, rows }) => (
              <tr key={document.source.id}>
                <td className={TD}>
                  <span className="block font-medium">{document.source.title}</span>
                  <span className="font-mono text-xs text-ink-muted">{document.source.fileName}</span>
                </td>
                <td className={TD}>
                  <span className="flex flex-wrap items-center gap-2">
                    {loader.label}
                    <ImplementationBadge kind={loader.implementation} />
                  </span>
                  <span className="text-xs text-ink-muted">{TYPE_LABEL[document.source.type]}</span>
                </td>
                <td className={`${TD} text-right tabular-nums`}>{formatInteger(document.source.text.length)}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatInteger(lines)}</td>
                <td className={`${TD} text-right tabular-nums`}>{sections === 0 ? '—' : formatInteger(sections)}</td>
                <td className={`${TD} text-right tabular-nums`}>{rows === 0 ? '—' : formatInteger(rows)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="text-sm text-ink-muted">
        Süreler bu tarayıcıda, bir yapılandırma ilk kez çalıştırıldığında ölçülür; aynı ayarlara dönüldüğünde o ölçüm
        gösterilir.
      </p>
    </div>
  );
}
