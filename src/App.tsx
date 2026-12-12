import { useEffect, useState } from 'react';
import {
  Code2,
  Eye,
  FolderArchive,
  Loader2,
  PackageCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { BackendTab } from './components/BackendTab';
import { BuildPackageTab } from './components/BuildPackageTab';
import { ConfigTab } from './components/ConfigTab';
import { PreviewTab } from './components/PreviewTab';
import { ApkProjectConfig } from './types/project';
import { createAndroidProjectZip } from './utils/androidProjectGenerator';
import {
  DEFAULT_SERVER_FUNCTIONS,
  SAMPLE_RAMADHAN_HTML,
} from './utils/gasPatcher';

type TabId = 'config' | 'backend' | 'package' | 'preview';

const STORAGE_KEY = 'gas2apk_project_config_v2';
export const ATTACHED_HTML_URL =
  '/assets/aistudio/Index.html_Siap_Tempel_Google_Apps_Script_17413302.html';

const DEFAULT_CONFIG: ApkProjectConfig = {
  appName: 'Ramadhan Hebat SD',
  packageId: 'com.sekolah.ramadhanhebat',
  versionName: '1.0',
  versionCode: 1,
  gasExecUrl: '',
  architecture: 'hybrid',
  exportFormat: 'xlsx',
  rawHtml: '',
  serverFunctions: [...DEFAULT_SERVER_FUNCTIONS],
  icon: {
    bgColor: '#0F766E',
    accentColor: '#FDE68A',
    initials: 'RH',
    motif: 'crescent',
  },
};

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: 'config', label: 'Konfigurasi', mobileLabel: 'Atur', icon: SlidersHorizontal },
  { id: 'backend', label: 'Backend GAS', mobileLabel: 'Code.gs', icon: Code2 },
  { id: 'package', label: 'Paket APK', mobileLabel: 'Paket APK', icon: PackageCheck },
  { id: 'preview', label: 'Pratinjau', mobileLabel: 'Pratinjau', icon: Eye },
];

function loadSavedConfig(): { config: ApkProjectConfig; hasSavedHtml: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { config: DEFAULT_CONFIG, hasSavedHtml: false };
    const parsed = JSON.parse(raw) as Partial<ApkProjectConfig>;
    const merged: ApkProjectConfig = {
      ...DEFAULT_CONFIG,
      ...parsed,
      icon: {
        ...DEFAULT_CONFIG.icon,
        ...(parsed.icon || {}),
      },
      serverFunctions: Array.isArray(parsed.serverFunctions)
        ? parsed.serverFunctions
        : DEFAULT_CONFIG.serverFunctions,
    };
    return {
      config: merged,
      hasSavedHtml: Boolean(merged.rawHtml && merged.rawHtml.trim().length > 0),
    };
  } catch {
    return { config: DEFAULT_CONFIG, hasSavedHtml: false };
  }
}

export default function App() {
  const [initialState] = useState(() => loadSavedConfig());
  const [config, setConfig] = useState<ApkProjectConfig>(initialState.config);
  const [activeTab, setActiveTab] = useState<TabId>('config');
  const [downloading, setDownloading] = useState(false);
  const [loadingAttachedHtml, setLoadingAttachedHtml] = useState(!initialState.hasSavedHtml);

  const fetchAttachedHtml = async () => {
    setLoadingAttachedHtml(true);
    try {
      const res = await fetch(ATTACHED_HTML_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const htmlText = await res.text();
      setConfig((prev) => ({ ...prev, rawHtml: htmlText }));
    } catch {
      setConfig((prev) => ({
        ...prev,
        rawHtml: prev.rawHtml || SAMPLE_RAMADHAN_HTML,
      }));
    } finally {
      setLoadingAttachedHtml(false);
    }
  };

  useEffect(() => {
    if (!initialState.hasSavedHtml) {
      fetchAttachedHtml();
    }
  }, [initialState.hasSavedHtml]);

  useEffect(() => {
    try {
      if (config.rawHtml || config.gasExecUrl) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  const handleQuickDownloadZip = async () => {
    setDownloading(true);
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
    } finally {
      setDownloading(false);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    fetchAttachedHtml();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('config');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            GAS2APK Studio
          </a>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-teal-800 border-teal-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleQuickDownloadZip}
              disabled={downloading || loadingAttachedHtml}
              className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-xl flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <FolderArchive className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Unduh ZIP Proyek</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12 space-y-6">
        <div className="space-y-1.5 border-b border-slate-200/80 pb-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>
              {config.architecture === 'hybrid'
                ? 'Opsi 2 · Hybrid APK'
                : 'Opsi 1 · WebView APK'}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span className="font-mono">{config.packageId || 'com.sekolah.ramadhanhebat'}</span>
            <span aria-hidden="true">&middot;</span>
            <span>Siap GitHub Actions dari HP</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance max-w-3xl">
            Ubah Aplikasi Google Apps Script Menjadi Proyek APK Android
          </h1>
        </div>

        {activeTab === 'config' && (
          <ConfigTab
            config={config}
            onChange={setConfig}
            onReset={handleReset}
            onLoadAttachedHtml={fetchAttachedHtml}
            loadingHtml={loadingAttachedHtml}
          />
        )}

        {activeTab === 'backend' && (
          <BackendTab config={config} onChange={setConfig} />
        )}

        {activeTab === 'package' && <BuildPackageTab config={config} />}

        {activeTab === 'preview' && <PreviewTab config={config} />}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>GAS2APK Studio · Generator Proyek Android Kotlin &amp; GitHub Actions</span>
          <span>Target SDK 34 · Min SDK 24 (Android 7.0+)</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  active ? 'text-teal-800' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
