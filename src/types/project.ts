export type BuildArchitecture = 'hybrid' | 'webview';

export interface IconStyleConfig {
  bgColor: string;
  accentColor: string;
  initials: string;
  motif: 'crescent' | 'book' | 'shield';
}

export interface ApkProjectConfig {
  appName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  gasExecUrl: string;
  architecture: BuildArchitecture;
  exportFormat: 'xlsx' | 'csv';
  rawHtml: string;
  serverFunctions: string[];
  icon: IconStyleConfig;
}

export interface GeneratedFile {
  path: string;
  content: string;
  language: 'kotlin' | 'xml' | 'html' | 'yaml' | 'properties' | 'markdown';
  description: string;
}

export interface HtmlDiagnostics {
  hasHeadTag: boolean;
  usesGoogleScriptRun: boolean;
  usesWindowPrint: boolean;
  usesCsvExport: boolean;
  externalCdnCount: number;
  charCount: number;
}
