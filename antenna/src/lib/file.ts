type DownloadsApi = { save: (r: { filename: string; data: string | Blob }) => Promise<{ status: string }> };
type ClaudeRuntime = { use?: (name: string) => Promise<DownloadsApi | null> };

/** 파일 저장: claude.ai 아티팩트에서는 downloads 기능, 그 외에는 일반 다운로드 */
export async function saveTextFile(filename: string, data: string): Promise<'saved' | 'declined' | 'failed'> {
  const rt = (window as unknown as { claude?: ClaudeRuntime }).claude;
  if (rt?.use) {
    try {
      const dl = await rt.use('downloads');
      if (dl) {
        await dl.save({ filename, data });
        return 'saved';
      }
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'declined') return 'declined';
      if (code && code !== 'unavailable' && code !== 'not_granted') return 'failed';
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'saved';
  } catch {
    return 'failed';
  }
}
