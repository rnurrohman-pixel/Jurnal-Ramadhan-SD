import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderArchive,
  GitBranch,
  Loader2,
} from 'lucide-react';
import { ApkProjectConfig } from '../types/project';
import {
  createAndroidProjectZip,
  generateAndroidProjectFiles,
} from '../utils/androidProjectGenerator';
import { isValidGasExecUrl } from '../utils/gasPatcher';
import {
  GitHubPushResult,
  pushAndroidProjectToGitHub,
} from '../utils/githubPublisher';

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

  const [repoInput, setRepoInput] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [pushingGithub, setPushingGithub] = useState(false);
  const [pushStatus, setPushStatus] = useState('');
  const [pushError, setPushError] = useState<string | null>(null);
  const [pushResult, setPushResult] = useState<GitHubPushResult | null>(null);

  const activeFile =
    files.find((f) => f.path === selectedPath) || files[0];
  const hasValidExecUrl = isValidGasExecUrl(config.gasExecUrl);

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

  const handlePushToGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setPushingGithub(true);
    setPushError(null);
    setPushResult(null);
    setPushStatus('Menghubungkan ke GitHub...');
    try {
      const result = await pushAndroidProjectToGitHub({
        repoInput,
        token: githubToken,
        config,
        onProgress: setPushStatus,
      });
      setPushResult(result);
      setPushStatus('');
    } catch (err) {
      setPushError(
        err instanceof Error ? err.message : 'Gagal mengirim proyek ke GitHub.'
      );
      setPushStatus('');
    } finally {
      setPushingGithub(false);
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
      {!hasValidExecUrl && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="font-semibold">URL Apps Script (/exec) belum diisi.</strong>{' '}
            APK tetap bisa di-build, tetapi data sekolah tidak akan tersambung ke Google Sheets sebelum Anda mengisi URL{' '}
            <code className="font-mono">/exec</code> di tab <strong>Konfigurasi</strong>.
          </div>
        </div>
      )}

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

      {/* Cara 1 (Paling Praktis di HP): Kirim Langsung ke GitHub via API */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3.5 space-y-1">
          <h3 className="text-base font-semibold text-slate-900">
            Kirim Langsung ke GitHub dari HP (Otomatis Build APK)
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Mengunggah file ZIP langsung ke GitHub lewat browser HP sering gagal karena GitHub tidak mengekstrak ZIP dan folder tersembunyi{' '}
            <code className="font-mono text-slate-800">.github</code> tidak ikut terunggah. Gunakan form ini untuk mengirim seluruh folder proyek langsung ke repository Anda.
          </p>
        </div>

        <form onSubmit={handlePushToGitHub} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="gh-repo" className="block text-xs font-medium text-slate-700">
              Repository GitHub Tujuan
            </label>
            <input
              id="gh-repo"
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="username/ramadhan-hebat-apk atau URL repo"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="gh-token" className="block text-xs font-medium text-slate-700">
              GitHub Personal Access Token
            </label>
            <input
              id="gh-token"
              type="password"
              value={githubToken}
              onChange={(e) => setGithubToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxx"
              autoComplete="off"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={pushingGithub}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {pushingGithub ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <>
                  <GitBranch className="w-4 h-4" aria-hidden="true" />
                  <span>Kirim &amp; Build APK</span>
                </>
              )}
            </button>
          </div>
        </form>

        <p className="text-xs text-slate-500 leading-relaxed">
          Cara buat token: buka{' '}
          <a
            href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=GAS2APK-Builder"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-800 underline font-medium"
          >
            github.com/settings/tokens
          </a>{' '}
          (Tokens classic) &rarr; pastikan centang <strong>repo</strong> dan <strong>workflow</strong> &rarr; <em>Generate token</em>. Token hanya dipakai di browser saat ini dan tidak disimpan.
        </p>

        {pushStatus && (
          <p className="text-xs font-medium text-teal-800">{pushStatus}</p>
        )}

        {pushError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 leading-relaxed">
            {pushError}
          </div>
        )}

        {pushResult && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-emerald-950 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>Berhasil! {pushResult.fileCount} file</strong> sudah masuk ke{' '}
                <code className="font-mono">{pushResult.repoFullName}</code> (branch{' '}
                <code className="font-mono">{pushResult.branch}</code>). Tunggu ±2–3 menit di tab Actions lalu unduh file APK di bagian <strong>Artifacts</strong>.
              </div>
            </div>
            <a
              href={pushResult.actionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Buka GitHub Actions</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </section>

      {/* Panduan 3 Langkah Manual & Penjelasan Kesalahan Umum */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Catatan Penting Jika Upload Manual ke GitHub
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <p className="font-semibold text-slate-900">01. Publish Web Bukan APK</p>
            <p>
              Tombol Publish di AI Studio hanya menerbitkan halaman web pembuat proyek ini. File <code className="font-mono text-slate-800">.apk</code> tetap harus di-build lewat tab <strong>Actions</strong> di GitHub.
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <p className="font-semibold text-slate-900">02. Jangan Upload .ZIP Mentah</p>
            <p>
              GitHub tidak mengekstrak <code className="font-mono text-slate-800">.zip</code> secara otomatis. Gunakan tombol <strong>Kirim &amp; Build APK</strong> di atas agar seluruh folder dan <code className="font-mono text-slate-800">.github/workflows</code> masuk utuh.
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <p className="font-semibold text-slate-900">03. Unduh Hasil di Artifacts</p>
            <p>
              Setelah workflow di tab <strong>Actions</strong> selesai (centang hijau), buka detailnya, gulir ke bawah ke <strong>Artifacts</strong>, unduh lalu ekstrak untuk mendapatkan{' '}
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
