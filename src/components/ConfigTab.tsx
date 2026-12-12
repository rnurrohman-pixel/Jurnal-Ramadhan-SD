import { ChangeEvent, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { ApkProjectConfig } from '../types/project';
import {
  inspectHtml,
  isValidGasExecUrl,
  isValidPackageId,
} from '../utils/gasPatcher';
import { IconPreview } from './IconPreview';

interface ConfigTabProps {
  config: ApkProjectConfig;
  onChange: (next: ApkProjectConfig) => void;
  onReset: () => void;
  onLoadAttachedHtml: () => void;
  loadingHtml: boolean;
}

export function ConfigTab({
  config,
  onChange,
  onReset,
  onLoadAttachedHtml,
  loadingHtml,
}: ConfigTabProps) {
  const [showFullEditor, setShowFullEditor] = useState(false);
  const execUrlValid = isValidGasExecUrl(config.gasExecUrl);
  const pkgValid = isValidPackageId(config.packageId);
  const diagnostics = inspectHtml(config.rawHtml);
  const isLargeHtml = config.rawHtml.length > 30000;

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ ...config, rawHtml: reader.result });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Kiri: Identitas Aplikasi & URL Backend */}
      <div className="lg:col-span-5 space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                01. Mode &amp; Identitas APK
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Atur nama aplikasi, package ID, dan URL deployment Google Apps Script.
              </p>
            </div>
            <button
              type="button"
              onClick={onReset}
              title="Kembalikan pengaturan awal"
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              Arsitektur Aplikasi Android
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => onChange({ ...config, architecture: 'hybrid' })}
                className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  config.architecture === 'hybrid'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Opsi 2: Hybrid (Cepat)
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...config, architecture: 'webview' })}
                className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  config.architecture === 'webview'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Opsi 1: WebView /exec
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              {config.architecture === 'hybrid'
                ? 'HTML disimpan di dalam APK (buka instan 0 detik, cetak PDF & unduh laporan langsung berjalan native).'
                : 'Membuka URL /exec langsung di WebView tanpa mengubah Index.html dan Code.gs.'}
            </p>
          </div>

          {config.architecture === 'hybrid' && (
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Format Ekspor Laporan di HP
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => onChange({ ...config, exportFormat: 'xlsx' })}
                  className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    config.exportFormat === 'xlsx'
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Excel Asli (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...config, exportFormat: 'csv' })}
                  className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    config.exportFormat === 'csv'
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Teks Koma (.csv)
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {config.exportFormat === 'xlsx'
                  ? 'Tombol ekspor di aplikasi otomatis diubah menjadi file Excel (.xlsx) rapi yang bisa langsung dibuka di WPS Office / Excel HP.'
                  : 'Menyimpan file laporan sebagai .csv standar.'}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="app-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Nama Aplikasi di HP
              </label>
              <input
                id="app-name"
                type="text"
                value={config.appName}
                onChange={(e) => onChange({ ...config, appName: e.target.value })}
                placeholder="Ramadhan Hebat SD"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="package-id"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Package ID Android
                </label>
                <input
                  id="package-id"
                  type="text"
                  value={config.packageId}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      packageId: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''),
                    })
                  }
                  placeholder="com.sekolah.ramadhanhebat"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>
              <div>
                <label
                  htmlFor="version-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Versi
                </label>
                <input
                  id="version-name"
                  type="text"
                  value={config.versionName}
                  onChange={(e) => onChange({ ...config, versionName: e.target.value })}
                  placeholder="1.0"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>
            </div>
            {!pkgValid && (
              <p className="flex items-center gap-1.5 text-xs text-amber-700">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Gunakan huruf kecil &amp; titik, contoh: com.sekolah.ramadhanhebat</span>
              </p>
            )}

            <div>
              <label
                htmlFor="gas-url"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                URL Web App Google Apps Script (/exec)
              </label>
              <input
                id="gas-url"
                type="url"
                value={config.gasExecUrl}
                onChange={(e) => onChange({ ...config, gasExecUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                {execUrlValid ? (
                  <span className="flex items-center gap-1.5 text-teal-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Format URL /exec valid dan siap disisipkan</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-amber-700">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Tempel URL deployment yang berakhiran <code className="font-mono">/exec</code>
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Ikon Peluncur Android
            </h3>
            <IconPreview
              icon={config.icon}
              appName={config.appName}
              onChange={(icon) => onChange({ ...config, icon })}
            />
          </div>
        </section>
      </div>

      {/* Kolom Kanan: Sumber Index.html & Diagnostik */}
      <div className="lg:col-span-7 space-y-6">
        {config.architecture === 'hybrid' ? (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  02. Sumber File Index.html
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {loadingHtml
                    ? 'Memuat file terlampir...'
                    : `${diagnostics.charCount.toLocaleString('id-ID')} karakter · Otomatis disisipi jembatan AndroidBridge`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Ganti File HTML</span>
                  <input
                    type="file"
                    accept=".html,.htm,text/html"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={onLoadAttachedHtml}
                  disabled={loadingHtml}
                  className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  {loadingHtml ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileCode2 className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Muat File Ramadhan Hebat</span>
                </button>
              </div>
            </div>

            {loadingHtml ? (
              <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                <Loader2 className="w-4 h-4 animate-spin text-teal-700" aria-hidden="true" />
                <span>Memuat Index.html Ramadhan Hebat SD...</span>
              </div>
            ) : isLargeHtml && !showFullEditor ? (
              <div className="space-y-3">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-900">
                      File HTML Ramadhan Hebat SD Sudah Termuat Lengkap
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed tabular-nums">
                      Ukuran file {Math.round(diagnostics.charCount / 1024)} KB ({config.rawHtml.split('\n').length.toLocaleString('id-ID')} baris). Editor penuh disembunyikan sementara agar browser HP tetap ringan saat digulir.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFullEditor(true)}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl whitespace-nowrap shrink-0"
                  >
                    Buka Editor Kode
                  </button>
                </div>
                <pre className="p-3.5 text-[11px] leading-relaxed font-mono bg-slate-950 text-slate-200 rounded-xl overflow-x-auto max-h-56 overflow-y-auto">
                  <code>{config.rawHtml.split('\n').slice(0, 28).join('\n')}\n...</code>
                </pre>
              </div>
            ) : (
              <div className="space-y-2">
                {isLargeHtml && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowFullEditor(false)}
                      className="text-xs font-medium text-teal-800 hover:underline"
                    >
                      Ringkas editor agar lebih ringan
                    </button>
                  </div>
                )}
                <label htmlFor="raw-html-editor" className="sr-only">
                  Kode HTML Index.html
                </label>
                <textarea
                  id="raw-html-editor"
                  value={config.rawHtml}
                  onChange={(e) => onChange({ ...config, rawHtml: e.target.value })}
                  rows={14}
                  spellCheck={false}
                  placeholder="Tempel seluruh isi file Index.html Google Apps Script Anda di sini, atau ketuk Ganti File HTML di atas..."
                  className="w-full p-3.5 text-xs leading-relaxed font-mono bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/40 resize-y"
                />
              </div>
            )}

            {/* Diagnostik Otomatis (tanpa pill badge) */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                Pemeriksaan Otomatis Kode HTML
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <DiagnosticRow
                  ok={diagnostics.hasHeadTag}
                  okText="Tag <head> ditemukan (sisipan rapi)"
                  warnText="Tanpa <head> (disisipkan di bagian paling atas)"
                />
                <DiagnosticRow
                  ok={diagnostics.usesGoogleScriptRun}
                  okText="google.script.run terdeteksi & dialihkan ke fetch()"
                  warnText="Tidak ada google.script.run (halaman statis)"
                />
                <DiagnosticRow
                  ok={diagnostics.usesWindowPrint}
                  okText="window.print() terhubung ke PrintManager Android"
                  warnText="Tidak memakai window.print()"
                />
                <DiagnosticRow
                  ok={diagnostics.usesCsvExport}
                  okText="Ekspor CSV diarahkan ke penyimpan file Android"
                  warnText="Tidak ada deteksi ekspor CSV"
                />
              </div>
              {diagnostics.externalCdnCount > 0 && (
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  Catatan: Terdeteksi {diagnostics.externalCdnCount} tautan CDN eksternal (Tailwind, Chart.js, Lucide, Google Fonts). Aplikasi berjalan optimal saat HP terhubung ke internet.
                </p>
              )}
            </div>
          </section>
        ) : (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Mode WebView Langsung (/exec)
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pada mode Opsi 1 ini, aplikasi Android akan memuat langsung halaman web dari URL{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">/exec</code>{' '}
              Google Apps Script Anda. Anda tidak perlu memasukkan file <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">Index.html</code> maupun menambahkan{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">doPost(e)</code> di server.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Menu pojok kanan atas aplikasi sudah dilengkapi opsi <strong>Cetak / Simpan PDF</strong>, <strong>Muat Ulang</strong>, dan <strong>Buka di Browser</strong> untuk kebutuhan unduh laporan CSV.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

function DiagnosticRow({
  ok,
  okText,
  warnText,
}: {
  ok: boolean;
  okText: string;
  warnText: string;
}) {
  return (
    <div className="flex items-start gap-2 py-1">
      {ok ? (
        <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <span className={ok ? 'text-slate-800' : 'text-slate-500'}>
        {ok ? okText : warnText}
      </span>
    </div>
  );
}
