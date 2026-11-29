import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useAction, useList } from '#lib/hooks';
import { Button, Empty, Input, Loading, Modal, Pagination, cx } from '#components/ui';

/** Upload one file (JPEG/PNG/WebP). Returns the Media document. */
export async function uploadImage(file, folder = 'general') {
  const form = new FormData();
  form.append('folder', folder); // text fields before the file so the API can validate early
  form.append('file', file);
  return (await api.upload('/uploads', form)).data;
}

function MediaModal({ open, onClose, onPick, folder, multiple, taken = [] }) {
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState([]);
  const fileRef = useRef(null);
  const list = useList('media', '/uploads', { page, limit: 18 }, { enabled: open && can('upload:read') });
  const upload = useAction((file) => uploadImage(file, folder), { success: 'Uploaded', invalidate: ['media'] });

  const toggle = (m) => {
    if (taken.includes(idOf(m))) return;
    setPicked((p) => (multiple ? (p.some((x) => idOf(x) === idOf(m)) ? p.filter((x) => idOf(x) !== idOf(m)) : [...p, m]) : [m]));
  };
  const finish = () => { onPick(picked); setPicked([]); onClose(); };

  return (
    <Modal open={open} onClose={onClose} wide title="Choose from media library"
      footer={<><span className="muted small spacer">{picked.length} selected</span><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!picked.length} onClick={finish}>Use selected</Button></>}>
      <div className="stack">
        {can('upload:create') && (
          <div className="row">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files[0]; if (f) upload.mutate(f); e.target.value = ''; }} />
            <Button icon={Upload} loading={upload.isPending} onClick={() => fileRef.current.click()}>Upload new image</Button>
            <span className="muted small">JPEG, PNG or WebP. Converted to WebP automatically.</span>
          </div>
        )}
        {list.isPending ? <Loading /> : !list.data?.data.length ? <Empty text="No images uploaded yet" /> : (
          <div className="media-grid">
            {list.data.data.map((m) => (
              <div key={idOf(m)} className={cx('media-item', picked.some((x) => idOf(x) === idOf(m)) && 'sel')} style={taken.includes(idOf(m)) ? { opacity: 0.4 } : undefined}>
                <img src={m.url} alt="" loading="lazy" onClick={() => toggle(m)} />
                <div className="media-meta muted">{m.folder}</div>
              </div>
            ))}
          </div>
        )}
        <Pagination meta={list.data?.meta} onPage={setPage} />
      </div>
    </Modal>
  );
}

/**
 * value: [{ mediaId?, url, key?, alt? }]   (items from the server have no mediaId until re-picked)
 * onChange(newArray)
 */
export default function ImagePicker({ value = [], onChange, max = 8, folder = 'products', withAlt = true }) {
  const [open, setOpen] = useState(false);
  const taken = value.map((v) => v.mediaId).filter(Boolean);
  const add = (media) => onChange([...value, ...media.map((m) => ({ mediaId: idOf(m), url: m.url, key: m.key }))].slice(0, max));

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="media-grid">
        {value.map((img, i) => (
          <div className="media-item" key={img.mediaId || img.key || img.url}>
            <img src={img.url} alt={img.alt || ''} style={{ cursor: 'default' }} />
            <div className="media-meta stack" style={{ gap: 6 }}>
              {withAlt && <Input placeholder="Alt text" value={img.alt || ''} maxLength={140} onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, alt: e.target.value } : v)))} />}
              <Button size="sm" variant="danger" icon={Trash2} onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</Button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button type="button" className="dropzone" onClick={() => setOpen(true)} style={{ minHeight: 120 }}>
            <ImagePlus size={26} /><div>Add image</div><div className="small">{value.length}/{max}</div>
          </button>
        )}
      </div>
      <MediaModal open={open} onClose={() => setOpen(false)} onPick={add} folder={folder} multiple={max > 1} taken={taken} />
    </div>
  );
}
