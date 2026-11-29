import { useRef, useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { api } from '#lib/api';
import { fileSize, dateOnly } from '#lib/format';
import { FOLDERS } from '#lib/constants';
import { uploadImage } from '#components/ImagePicker';
import { Button, Card, Empty, Loading, PageHeader, Pagination, Select } from '#components/ui';

export default function Media() {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const [folder, setFolder] = useState('products');
  const [over, setOver] = useState(false);
  const ref = useRef(null);
  const q = useList('media', '/uploads', { page, limit: 24, folder: filter || undefined });
  const up = useAction((file) => uploadImage(file, folder), { success: 'Uploaded', invalidate: ['media'] });
  const del = useAction((id) => api.del(`/uploads/${id}`), { success: 'File deleted', invalidate: ['media'] });

  const upload = (files) => [...files].forEach((f) => up.mutate(f));
  const copy = async (url) => { await navigator.clipboard.writeText(url); toast.success('URL copied'); };

  return (
    <>
      <PageHeader title="Media library" subtitle="Images are re-encoded to WebP and stripped of metadata on upload." actions={
        <Select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} style={{ width: 170 }} aria-label="Folder filter">
          <option value="">All folders</option>{FOLDERS.map((f) => <option key={f}>{f}</option>)}</Select>} />
      <div className="stack">
        {can('upload:create') && (
          <Card>
            <div className="row wrap">
              <Select value={folder} onChange={(e) => setFolder(e.target.value)} style={{ width: 170 }} aria-label="Upload folder">{FOLDERS.map((f) => <option key={f}>{f}</option>)}</Select>
              <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
              <div className={`dropzone spacer${over ? ' over' : ''}`} onClick={() => ref.current.click()}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}>
                <Upload size={22} /> <span>{up.isPending ? 'Uploading…' : 'Drop images here or click to browse (JPEG, PNG, WebP)'}</span>
              </div>
            </div>
          </Card>
        )}
        <Card>
          {q.isPending ? <Loading /> : !q.data?.data.length ? <Empty text="No files yet" /> : (
            <div className="media-grid">
              {q.data.data.map((m) => (
                <div className="media-item" key={idOf(m)}>
                  <a href={m.url} target="_blank" rel="noreferrer noopener"><img src={m.url} alt="" loading="lazy" /></a>
                  <div className="media-meta">
                    <div className="muted">{m.folder} · {fileSize(m.size)}</div><div className="muted">{m.width}×{m.height} · {dateOnly(m.createdAt)}</div>
                    <div className="row" style={{ marginTop: 6 }}>
                      <Button size="sm" icon={Copy} onClick={() => copy(m.url)} aria-label="Copy URL" />
                      {can('upload:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete file?', message: 'It is removed from storage. Products using it will show a broken image.', danger: true, confirmText: 'Delete' })) del.mutate(idOf(m)); }} />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Pagination meta={q.data?.meta} onPage={setPage} />
        </Card>
      </div>
    </>
  );
}
