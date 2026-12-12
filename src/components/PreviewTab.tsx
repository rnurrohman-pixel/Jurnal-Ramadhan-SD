import { useEffect, useMemo, useState } from 'react';
import { Download, Monitor, Smartphone, Trash2 } from 'lucide-react';
import { ApkProjectConfig } from '../types/project';
import { patchHtmlForPreview } from '../utils/gasPatcher';

interface PreviewTabProps {
  config: ApkProjectConfig;
}

interface BridgeLogEntry {
  id: number;
  time: string;
  event: string;
  detail: string;
  downloadName?: string;
  downloadBase64?: string;
  downloadText?: string;
}

export function PreviewTab({ config }: PreviewTabProps) {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'wide'>('mobile');
  const [logs, setLogs] = useState<BridgeLogEntry[]>([]);

  const previewHtml = useMemo(() => {
    const patched = patchHtmlForPreview(
      config.rawHtml,
      config.gasExecUrl,
      config.exportFormat
    );
    if (!patched) return '';

    const simulatorScript = `<script>
(function () {
  window.AndroidBridge = {
    printPage: function () {
      window.parent.postMessage({
        source: 'gas2apk-preview',
        event: 'AndroidBridge.printPage()',
        detail: 'Dialog Cetak / Simpan PDF Android terpanggil.'
      }, '*');
    },
    saveCsv: function (filename, csvContent) {
      window.parent.postMessage({
        source: 'gas2apk-preview',
        event: 'AndroidBridge.saveCsv("' + filename + '")',
        detail: 'Menangkap ' + (csvContent ? csvContent.length : 0) + ' karakter CSV untuk disimpan ke penyimpanan HP.',
        downloadName: filename,
        downloadText: csvContent
      }, '*');
    },
    saveXlsx: function (filename, base64Content) {
      window.parent.postMessage({
        source: 'gas2apk-preview',
        event: 'AndroidBridge.saveXlsx("' + filename + '")',
        detail: 'Berhasil mengonversi laporan ke format Excel (.xlsx) siap simpan ke penyimpanan HP.',
        downloadName: filename,
        downloadBase64: base64Content
      }, '*');
    }
  };
})();
</script>`;

    const headMatch = patched.match(/<head[^>]*>/i);
    if (headMatch && typeof headMatch.index === 'number') {
      const pos = headMatch.index + headMatch[0].length;
      return `${patched.slice(0, pos)}\n${simulatorScript}\n${patched.slice(pos)}`;
    }
    return `${simulatorScript}\n${patched}`;
  }, [config.rawHtml, config.gasExecUrl, config.exportFormat]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.source === 'gas2apk-preview'
      ) {
        const now = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setLogs((prev) => [
          {
            id: Date.now() + Math.random(),
            time: now,
            event: String(event.data.event || ''),
            detail: String(event.data.detail || ''),
            downloadName: event.data.downloadName ? String(event.data.downloadName) : undefined,
            downloadBase64: event.data.downloadBase64 ? String(event.data.downloadBase64) : undefined,
            downloadText: event.data.downloadText ? String(event.data.downloadText) : undefined,
          },
          ...prev.slice(0, 14),
        ]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const handleDownloadSample = (entry: BridgeLogEntry) => {
    if (!entry.downloadName) return;
    let blob: Blob;
    if (entry.downloadBase64) {
      const bin = atob(entry.downloadBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      blob = new Blob([bytes], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    } else if (entry.downloadText) {
      blob = new Blob([entry.downloadText], { type: 'text/csv;charset=utf-8' });
    } else {
      return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = entry.downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (config.architecture === 'webview') {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Pratinjau Mode WebView (/exec)
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Pada mode Opsi 1 (WebView), tampilan berasal langsung dari server Google Apps Script di{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded break-all">
            {config.gasExecUrl || 'URL belum diisi'}
          </code>
          . Google memblokir pembukaan halaman Apps Script di dalam iframe eksternal, sehingga pengujian penuh dilakukan langsung setelah APK terinstal atau lewat tab browser.
        </p>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Simulasi Tampilan Index.html di APK
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Coba login guru (password simulasi: <code className="font-mono text-slate-700">ramadhan1447</code>) lalu klik Ekspor Laporan atau Cetak PDF.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                viewportMode === 'mobile'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Layar HP</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('wide')}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                viewportMode === 'wide'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lebar Penuh</span>
            </button>
          </div>
        </div>

        <div className="flex justify-center bg-slate-100 rounded-xl p-3 sm:p-5 overflow-x-auto">
          {previewHtml ? (
            <div
              className={`bg-white border border-slate-300 shadow-sm overflow-hidden transition-all duration-200 ${
                viewportMode === 'mobile'
                  ? 'w-full max-w-[375px] rounded-[24px] h-[580px]'
                  : 'w-full rounded-xl h-[580px]'
              }`}
            >
              <iframe
                title="Pratinjau APK Hybrid"
                srcDoc={previewHtml}
                sandbox="allow-scripts allow-forms"
                className="w-full h-full border-0 bg-white"
              />
            </div>
          ) : (
            <div className="py-16 px-6 text-center text-sm text-slate-500">
              Tempel kode HTML Anda di tab Konfigurasi untuk melihat pratinjau tampilan APK.
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Uji Intersep AndroidBridge
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aktivitas ekspor {config.exportFormat === 'xlsx' ? '.xlsx' : '.csv'} &amp; cetak PDF dari pratinjau muncul di sini.
            </p>
          </div>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => setLogs([])}
              aria-label="Bersihkan catatan uji"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {logs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 leading-relaxed">
            Belum ada aksi tercatat. Coba klik tombol <strong>Cetak / Simpan PDF</strong> atau{' '}
            <strong>Ekspor Laporan</strong> pada pratinjau di samping.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {logs.map((entry) => (
              <li key={entry.id} className="py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                  <span className="font-mono font-medium text-teal-800 truncate">
                    {entry.event}
                  </span>
                  <span className="shrink-0">{entry.time}</span>
                </div>
                <p className="text-xs text-slate-600 leading-snug">{entry.detail}</p>
                {entry.downloadName && (
                  <button
                    type="button"
                    onClick={() => handleDownloadSample(entry)}
                    className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Unduh {entry.downloadName}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
