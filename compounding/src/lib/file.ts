import { toast } from '../components/sheet';

type Runtime = { use?: (n: string) => Promise<unknown> };
type Dl = { save: (r: { filename: string; data: string }) => Promise<unknown> };

/** claude.ai 아티팩트에서는 downloads 기능, 일반 브라우저에서는 링크 다운로드 */
export async function saveFile(name: string, content: string) {
  const rt = (window as unknown as { claude?: Runtime }).claude;
  if (rt?.use) {
    const api = (await rt.use('downloads').catch(() => null)) as Dl | null;
    if (!api) return toast('이 화면에서는 파일을 저장할 수 없어요');
    try { await api.save({ filename: name, data: content }); toast('저장했어요'); }
    catch (e) { const c = (e as { code?: string }).code; toast(c === 'declined' ? '저장을 취소했어요' : '저장하지 못했어요'); }
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
