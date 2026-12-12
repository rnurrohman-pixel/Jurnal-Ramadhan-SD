import { useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { ApkProjectConfig } from '../types/project';
import {
  buildCodeGsDoPost,
  buildFullCodeGs,
  DEFAULT_SERVER_FUNCTIONS,
} from '../utils/gasPatcher';

interface BackendTabProps {
  config: ApkProjectConfig;
  onChange: (next: ApkProjectConfig) => void;
}

export function BackendTab({ config, onChange }: BackendTabProps) {
  const [newFn, setNewFn] = useState('');
  const [copied, setCopied] = useState(false);
  const [codeMode, setCodeMode] = useState<'full' | 'dopost'>('full');

  const codeGsSnippet =
    codeMode === 'full'
      ? buildFullCodeGs(config.serverFunctions)
      : buildCodeGsDoPost(config.serverFunctions);

  const handleAddFunction = () => {
    const cleaned = newFn.trim().replace(/[^a-zA-Z0-9_$]/g, '');
    if (!cleaned) return;
    if (!config.serverFunctions.includes(cleaned)) {
      onChange({
        ...config,
        serverFunctions: [...config.serverFunctions, cleaned],
      });
    }
    setNewFn('');
  };

  const handleRemoveFunction = (fnName: string) => {
    onChange({
      ...config,
      serverFunctions: config.serverFunctions.filter((f) => f !== fnName),
    });
  };

  const handleRestoreDefaults = () => {
    onChange({
      ...config,
      serverFunctions: [...DEFAULT_SERVER_FUNCTIONS],
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeGsSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const area = document.createElement('textarea');
      area.value = codeGsSnippet;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-6">
        {/* Tutorial Lengkap Dari Awal */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Tutorial Pengaturan Google Apps Script (Dari Awal)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Bisa dikerjakan langsung dari HP dengan mengaktifkan mode <strong>Situs desktop</strong> di Chrome.
            </p>
          </div>

          <ol className="space-y-3 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              <strong className="text-slate-900">Buat Google Sheets Baru:</strong> Buka{' '}
              <code className="font-mono text-slate-800">sheets.new</code> di browser, beri nama misalnya{' '}
              <em>Database Ramadhan Hebat SD</em>.
            </li>
            <li>
              <strong className="text-slate-900">Buka Editor Apps Script:</strong> Klik menu{' '}
              <strong>Ekstensi &rarr; Apps Script</strong>. Hapus semua kode bawaan di file{' '}
              <code className="font-mono text-slate-800">Code.gs</code>, lalu tempel{' '}
              <strong>Kode Lengkap Code.gs</strong> dari panel sebelah kanan.
            </li>
            <li>
              <strong className="text-slate-900">Siapkan 4 Sheet Otomatis:</strong> Di bar atas editor Apps Script, pilih fungsi{' '}
              <code className="font-mono text-slate-800">setupDatabase</code> lalu tekan{' '}
              <strong>Jalankan (Run)</strong>. Saat muncul izin Google, klik{' '}
              <em>Review permissions &rarr; Lanjutan &rarr; Buka proyek (tidak aman) &rarr; Izinkan</em>. Otomatis terbuat 4 sheet:{' '}
              <code className="font-mono">Pengaturan</code>, <code className="font-mono">Master_Guru</code>,{' '}
              <code className="font-mono">Master_Siswa</code>, dan <code className="font-mono">Jurnal_Harian</code>.
            </li>
            <li>
              <strong className="text-slate-900">Tambahkan File Index.html (Opsional untuk Web):</strong> Tekan ikon{' '}
              <strong>+</strong> di samping menu <em>File &rarr; HTML</em>, beri nama{' '}
              <code className="font-mono text-slate-800">Index</code>, lalu tempel file HTML Anda.
            </li>
            <li>
              <strong className="text-slate-900">Deploy Web App &amp; Salin URL /exec:</strong> Klik{' '}
              <strong>Terapkan (Deploy) &rarr; Deployment baru &rarr; Jenis: Aplikasi web</strong>. Atur{' '}
              <em>Jalankan sebagai: Saya (Me)</em> dan{' '}
              <em>Yang memiliki akses: Siapa saja (Anyone)</em>. Klik <strong>Terapkan</strong>, lalu salin URL yang berakhiran{' '}
              <code className="font-mono text-slate-800">/exec</code> ke tab <strong>Konfigurasi</strong>.
            </li>
          </ol>
        </section>

        {/* Daftar Fungsi Server */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Daftar Fungsi API <code className="font-mono">doPost(e)</code>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Fungsi server yang diizinkan dipanggil oleh aplikasi Android.
            </p>
          </div>

          {config.architecture === 'webview' && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 leading-relaxed">
              Anda sedang memilih <strong>Opsi 1 (WebView /exec)</strong>. Fungsi{' '}
              <code className="font-mono">doPost(e)</code> hanya wajib jika memakai <strong>Opsi 2 (Hybrid)</strong>.
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={newFn}
              onChange={(e) => setNewFn(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddFunction();
                }
              }}
              placeholder="Nama fungsi baru (misal: getRekapKelas)"
              aria-label="Nama fungsi Apps Script baru"
              className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
            <button
              type="button"
              onClick={handleAddFunction}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>

          <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {config.serverFunctions.length === 0 ? (
              <li className="p-4 text-xs text-slate-500 text-center">
                Belum ada fungsi terdaftar. Tambahkan fungsi atau muat daftar bawaan.
              </li>
            ) : (
              config.serverFunctions.map((fn) => (
                <li
                  key={fn}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white hover:bg-slate-50 transition-colors"
                >
                  <span className="text-xs font-mono text-slate-800 truncate">{fn}()</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFunction(fn)}
                    aria-label={`Hapus fungsi ${fn}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))
            )}
          </ul>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Muat 8 fungsi bawaan Ramadhan Hebat
            </button>
          </div>
        </section>
      </div>

      <div className="lg:col-span-7">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {codeMode === 'full'
                  ? 'Kode Lengkap Code.gs (Buat Dari Awal)'
                  : 'Kode Tambahan doPost(e) Saja'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {codeMode === 'full'
                  ? 'Termasuk setupDatabase(), doGet(), doPost(e), dan 8 fungsi database'
                  : `${config.serverFunctions.length} endpoint fungsi · Tempel di bagian bawah Code.gs lama`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Kode Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setCodeMode('full')}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                codeMode === 'full'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kode Lengkap (Dari Awal)
            </button>
            <button
              type="button"
              onClick={() => setCodeMode('dopost')}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                codeMode === 'dopost'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hanya doPost(e)
            </button>
          </div>

          <pre className="p-4 text-xs leading-relaxed font-mono bg-slate-950 text-slate-100 rounded-xl overflow-x-auto max-h-[600px] overflow-y-auto">
            <code>{codeGsSnippet}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
