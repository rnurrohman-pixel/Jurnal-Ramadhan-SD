import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  FolderArchive,
  Loader2,
} from 'lucide-react';
import { ApkProjectConfig } from '../types/project';
import {
  createAndroidProjectZip,
  generateAndroidProjectFiles,
} from '../utils/androidProjectGenerator';

interface BuildPackageTabProps {
  config: ApkProjectConfig;
}

export function BuildPackageTab({ config }: BuildPackageTabProps) {
  const files = useMemo(() => generateAndroidProjectFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState<string>(
    files[0]?.path || 'gradle.properties'
  );
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const activeFile =
    files.find((f) => f.path === selectedPath) || files[0];

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    setZipError(null);
    try {
      const blob = await createAndroidProjectZip(config);
      const url = URL.createObjectURL(blob);
      const slug =
        (config.appName || 'ramadhan-hebat')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'ramadhan-hebat';
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}-apk-project.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : 'Gagal membuat arsip ZIP proyek.'
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleCopyFile = async (path: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      const area = document.createElement('textarea');
      area.value = content;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 2000);
    }
  };

  const handleDownloadSingleFile = (path: string, content: string) => {
    const filename = path.split('/').pop() || 'file.txt';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Banner Aksi Utama: Unduh Proyek Siap Build */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-teal-800">
            {config.architecture === 'hybrid'
              ? 'Opsi 2 · Hybrid APK (index.html + Code.gs API)'
              : 'Opsi 1 · WebView APK (/exec langsung)'}
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Paket Proyek Android Siap Compile di GitHub Actions
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed tabular-nums">
            Berisi {files.length} file proyek Kotlin, skrip Gradle 8.9, workflow{' '}
            <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
              build-apk.yml
            </code>
            , serta ikon peluncur PNG 5 resolusi.
          </p>
          {zipError && (
            <p className="text-xs font-medium text-rose-700 pt-1">{zipError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloadingZip}
          className="min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-xl flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          {downloadingZip ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Menyiapkan ZIP...</span>
            </>
          ) : (
            <>
              <FolderArchive className="w-4 h-4" aria-hidden="true" />
              <span>Unduh ZIP Proyek APK</span>
            </>
          )}
        </button>
      </section>

      {/* Panduan 3 Langkah Khusus HP Android */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Cara Build Jadi File .APK Langsung dari HP Android
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <p className="font-semibold text-slate-900">01. Buat Repository GitHub</p>
            <p>
              Buka <strong>github.com</strong> di Chrome HP, buat repository baru (misal{' '}
              <code className="font-mono text-slate-800">ramadhan-hebat-apk</code>).
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <p className="font-semibold text-slate-900">02. Masukkan File Proyek</p>
            <p>
              Ekstrak ZIP di HP lalu unggah isinya lewat menu <strong>Add file &rarr; Upload files</strong>, atau buat file satu per satu dari daftar di bawah.
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <p className="font-semibold text-slate-900">03. Unduh &amp; Instal APK</p>
            <p>
              Buka tab <strong>Actions</strong>, tunggu centang hijau (±2–3 menit), gulir ke <strong>Artifacts</strong>, unduh ZIP-nya lalu ekstrak &amp; instal{' '}
              <code className="font-mono text-slate-800">app-debug.apk</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Pemeriksa File Proyek (Untuk Salin/Unduh Satuan di HP) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Daftar File Proyek ({files.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ketuk nama file untuk melihat atau menyalin isinya.
            </p>
          </div>
          <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
            {files.map((file) => {
              const isSelected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full min-h-[48px] px-4 py-3 text-left flex items-start gap-2.5 transition-colors ${
                    isSelected
                      ? 'bg-teal-50/70 text-teal-900'
                      : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileText
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isSelected ? 'text-teal-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-mono break-all leading-snug">
                    {file.path}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          {activeFile && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-mono font-semibold text-slate-900 break-all">
                    {activeFile.path}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeFile.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyFile(activeFile.path, activeFile.content)
                    }
                    className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {copiedPath === activeFile.path ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Salin Isi</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadSingleFile(
                        activeFile.path,
                        activeFile.content
                      )
                    }
                    className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Unduh</span>
                  </button>
                </div>
              </div>

              <pre className="p-4 text-xs leading-relaxed font-mono bg-slate-950 text-slate-100 rounded-xl overflow-x-auto max-h-[520px] overflow-y-auto">
                <code>
                  {activeFile.content.length > 25000
                    ? `${activeFile.content.split('\n').slice(0, 140).join('\n')}\n\n... (${activeFile.content.split('\n').length.toLocaleString('id-ID')} baris total — tekan "Salin Isi", "Unduh", atau "Unduh ZIP Proyek APK" untuk mendapatkan file lengkap)`
                    : activeFile.content}
                </code>
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
