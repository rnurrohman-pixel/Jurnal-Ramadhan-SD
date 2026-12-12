import { ApkProjectConfig } from '../types/project';
import {
  generateAndroidIconAssets,
  generateAndroidProjectFiles,
} from './androidProjectGenerator';

export interface GitHubPushResult {
  repoFullName: string;
  branch: string;
  commitUrl: string;
  actionsUrl: string;
  fileCount: number;
}

function parseRepoSlug(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/github\.com\/([^/\s]+)\/([^/\s]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }

  const slugMatch = trimmed.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (slugMatch) {
    return { owner: slugMatch[1], repo: slugMatch[2] };
  }

  return null;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function utf8ToBase64(text: string): string {
  return uint8ToBase64(new TextEncoder().encode(text));
}

async function githubFetch<T>(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `GitHub API error (${res.status})`;
    try {
      const data = (await res.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // Ignore JSON parse error
    }

    if (res.status === 401) {
      throw new Error(
        'Token GitHub tidak valid atau sudah kedaluwarsa. Periksa kembali Personal Access Token Anda.'
      );
    }
    if (
      message.toLowerCase().includes('workflow') &&
      (res.status === 403 || res.status === 422)
    ) {
      throw new Error(
        'Token GitHub belum memiliki izin "workflow" (diperlukan untuk mengirim .github/workflows/build-apk.yml). Centang scope "workflow" saat membuat token.'
      );
    }
    if (res.status === 404) {
      throw new Error(
        'Repository tidak ditemukan atau token tidak punya akses ke repository tersebut.'
      );
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export async function pushAndroidProjectToGitHub(params: {
  repoInput: string;
  token: string;
  config: ApkProjectConfig;
  onProgress?: (status: string) => void;
}): Promise<GitHubPushResult> {
  const parsed = parseRepoSlug(params.repoInput);
  if (!parsed) {
    throw new Error(
      'Format repository tidak valid. Masukkan format username/nama-repo atau URL GitHub repository.'
    );
  }

  const token = params.token.trim();
  if (!token) {
    throw new Error('Masukkan GitHub Personal Access Token terlebih dahulu.');
  }

  const { owner, repo } = parsed;
  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const notify = params.onProgress || (() => {});

  notify('Memeriksa repository GitHub...');
  const repoInfo = await githubFetch<{ default_branch: string; full_name: string }>(
    baseUrl,
    token
  );
  const branch = repoInfo.default_branch || 'main';

  notify('Menyiapkan file proyek Android & ikon...');
  const textFiles = generateAndroidProjectFiles(params.config);
  const iconAssets = await generateAndroidIconAssets(params.config);

  let headSha: string | null = null;
  try {
    const refData = await githubFetch<{ object: { sha: string } }>(
      `${baseUrl}/git/ref/heads/${encodeURIComponent(branch)}`,
      token
    );
    headSha = refData.object.sha;
  } catch {
    // Repository may be completely empty — initialize with README.md first
    notify('Menginisialisasi repository GitHub kosong...');
    const readmeFile = textFiles.find((f) => f.path === 'README.md');
    await githubFetch(
      `${baseUrl}/contents/README.md`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Initial commit: GAS2APK Studio Android project',
          content: utf8ToBase64(readmeFile?.content || `# ${params.config.appName}`),
          branch,
        }),
      }
    );
    const refData = await githubFetch<{ object: { sha: string } }>(
      `${baseUrl}/git/ref/heads/${encodeURIComponent(branch)}`,
      token
    );
    headSha = refData.object.sha;
  }

  const headCommit = await githubFetch<{ tree: { sha: string } }>(
    `${baseUrl}/git/commits/${headSha}`,
    token
  );
  const baseTreeSha = headCommit.tree.sha;

  type BlobPayload = {
    path: string;
    content: string;
    encoding: 'utf-8' | 'base64';
  };

  const payloads: BlobPayload[] = textFiles.map((file) => ({
    path: file.path,
    content: file.content,
    encoding: 'utf-8',
  }));

  for (const icon of iconAssets) {
    const buffer = await icon.blob.arrayBuffer();
    payloads.push({
      path: icon.path,
      content: uint8ToBase64(new Uint8Array(buffer)),
      encoding: 'base64',
    });
  }

  notify(`Mengunggah ${payloads.length} file ke GitHub...`);
  const treeEntries: Array<{
    path: string;
    mode: '100644';
    type: 'blob';
    sha: string;
  }> = [];

  const batchSize = 6;
  for (let i = 0; i < payloads.length; i += batchSize) {
    const batch = payloads.slice(i, i + batchSize);
    const created = await Promise.all(
      batch.map(async (item) => {
        const res = await githubFetch<{ sha: string }>(
          `${baseUrl}/git/blobs`,
          token,
          {
            method: 'POST',
            body: JSON.stringify({
              content: item.content,
              encoding: item.encoding,
            }),
          }
        );
        return {
          path: item.path,
          mode: '100644' as const,
          type: 'blob' as const,
          sha: res.sha,
        };
      })
    );
    treeEntries.push(...created);
  }

  notify('Membuat commit proyek Android...');
  const newTree = await githubFetch<{ sha: string }>(
    `${baseUrl}/git/trees`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries,
      }),
    }
  );

  const newCommit = await githubFetch<{ sha: string; html_url: string }>(
    `${baseUrl}/git/commits`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        message: `Setup proyek APK ${params.config.appName || 'Android'} via GAS2APK Studio`,
        tree: newTree.sha,
        parents: [headSha],
      }),
    }
  );

  await githubFetch(`${baseUrl}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ sha: newCommit.sha, force: false }),
  });

  if (branch !== 'main' && branch !== 'master') {
    try {
      await githubFetch(
        `${baseUrl}/actions/workflows/build-apk.yml/dispatches`,
        token,
        {
          method: 'POST',
          body: JSON.stringify({ ref: branch }),
        }
      );
    } catch {
      // Ignore if workflow dispatch isn't ready yet
    }
  }

  return {
    repoFullName: repoInfo.full_name,
    branch,
    commitUrl: newCommit.html_url,
    actionsUrl: `https://github.com/${repoInfo.full_name}/actions`,
    fileCount: payloads.length,
  };
}
