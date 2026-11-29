import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { toPaise, toRupees } from '#lib/format';
import { CHAKRAS, ELEMENTS, ZODIAC } from '#lib/constants';
import ImagePicker from '#components/ImagePicker';
import { Button, Card, Chips, ErrorBox, Field, Input, Loading, PageHeader, Select, Switch, TagInput, Textarea } from '#components/ui';

const EMPTY = {
  name: '', shortDescription: '', description: '', categoryId: '', price: '', compareAtPrice: '', sku: '', stock: '0', lowStockThreshold: '3',
  chakras: [], zodiacSigns: [], element: '', benefits: [], tags: [], origin: '', weightGrams: '', dimensions: '', careInstructions: '',
  isActive: true, isFeatured: false, seoTitle: '', seoDescription: '', images: [],
};

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const nav = useNavigate();
  const { toast } = useFeedback();
  const { can } = useAuth();
  const [f, setF] = useState(EMPTY);
  const [imagesDirty, setImagesDirty] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const cats = useList('categories', can('category:read') ? '/categories/admin/all' : '/categories');
  const product = useQuery({ queryKey: ['product', id], queryFn: () => api.get(`/products/admin/${id}`), enabled: editing });
  // used to recover media ids for images saved earlier (the API stores url+key only)
  const media = useQuery({ queryKey: ['media-all'], queryFn: () => api.get('/uploads', { page: 1, limit: 100 }), enabled: editing });

  useEffect(() => {
    const p = product.data?.data;
    if (!p) return;
    const byKey = new Map((media.data?.data ?? []).map((m) => [m.key, idOf(m)]));
    setF({
      ...EMPTY, ...p, categoryId: idOf(p.category) ?? '', price: toRupees(p.price), compareAtPrice: toRupees(p.compareAtPrice),
      sku: p.sku ?? '', stock: String(p.stock), lowStockThreshold: String(p.lowStockThreshold ?? 3), element: p.element ?? '',
      weightGrams: p.weightGrams ?? '', origin: p.origin ?? '', dimensions: p.dimensions ?? '', careInstructions: p.careInstructions ?? '',
      shortDescription: p.shortDescription ?? '', description: p.description ?? '', seoTitle: p.seoTitle ?? '', seoDescription: p.seoDescription ?? '',
      images: (p.images ?? []).map((i) => ({ ...i, mediaId: byKey.get(i.key) })),
    });
  }, [product.data, media.data]);

  const save = useAction(
    (body) => (editing ? api.patch(`/products/${id}`, body) : api.post('/products', body)),
    { success: editing ? 'Product saved' : 'Product created', invalidate: ['products', 'product', 'stats'], onDone: () => nav('/products') },
  );

  const submit = (e) => {
    e.preventDefault();
    const t = (v) => (typeof v === 'string' ? v.trim() : v);
    const body = {
      name: t(f.name), categoryId: f.categoryId, price: toPaise(f.price),
      stock: Number(f.stock || 0), lowStockThreshold: Number(f.lowStockThreshold || 0),
      chakras: f.chakras, zodiacSigns: f.zodiacSigns, benefits: f.benefits, tags: f.tags, isActive: f.isActive, isFeatured: f.isFeatured,
    };
    const optional = { shortDescription: t(f.shortDescription), description: t(f.description), origin: t(f.origin), dimensions: t(f.dimensions), careInstructions: t(f.careInstructions), seoTitle: t(f.seoTitle), seoDescription: t(f.seoDescription) };
    for (const [k, v] of Object.entries(optional)) if (editing || v) body[k] = v;
    if (f.weightGrams !== '' && f.weightGrams != null) body.weightGrams = Number(f.weightGrams);
    // fields the API allows to be cleared with null
    if (f.compareAtPrice !== '') body.compareAtPrice = toPaise(f.compareAtPrice); else if (editing) body.compareAtPrice = null;
    if (t(f.sku)) body.sku = t(f.sku); else if (editing) body.sku = null;
    if (f.element) body.element = f.element; else if (editing) body.element = null;

    if (!editing || imagesDirty) {
      if (f.images.some((i) => !i.mediaId)) return toast.error('Some existing images must be re-added from the media library before saving images.');
      body.images = f.images.map((i) => ({ mediaId: i.mediaId, ...(i.alt && { alt: i.alt }) }));
    }
    if (body.compareAtPrice && body.compareAtPrice <= body.price) return toast.error('Compare-at price must be higher than the price.');
    save.mutate(body);
  };

  if (editing && product.isPending) return <Card><Loading /></Card>;
  if (editing && product.isError) return <Card><ErrorBox error={product.error} onRetry={product.refetch} /></Card>;

  return (
    <form onSubmit={submit}>
      <PageHeader title={editing ? 'Edit product' : 'New product'} actions={<>
        <Link className="btn" to="/products"><ArrowLeft size={16} />Back</Link>
        <Button type="submit" variant="primary" loading={save.isPending}>{editing ? 'Save changes' : 'Create product'}</Button></>} />
      <div className="split">
        <div className="stack">
          <Card title="Basic information"><div className="stack">
            <Field label="Name" required><Input required minLength={2} maxLength={140} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Short description" hint="Shown in product cards (max 200)"><Input maxLength={200} value={f.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} /></Field>
            <Field label="Description"><Textarea rows={6} maxLength={5000} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
            <div className="grid g2">
              <Field label="Category" required>
                <Select required value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                  <option value="">Select…</option>{cats.data?.data.map((c) => <option key={idOf(c)} value={idOf(c)}>{c.name}</option>)}</Select>
              </Field>
              <Field label="Tags" hint="Press Enter after each tag"><TagInput value={f.tags} onChange={(v) => set('tags', v)} /></Field>
            </div>
          </div></Card>

          <Card title="Crystal properties"><div className="stack">
            <Field label="Chakras"><Chips options={CHAKRAS} value={f.chakras} onChange={(v) => set('chakras', v)} /></Field>
            <Field label="Zodiac signs"><Chips options={ZODIAC} value={f.zodiacSigns} onChange={(v) => set('zodiacSigns', v)} /></Field>
            <div className="grid g3">
              <Field label="Element"><Select value={f.element} onChange={(e) => set('element', e.target.value)}><option value="">—</option>{ELEMENTS.map((x) => <option key={x} value={x}>{x}</option>)}</Select></Field>
              <Field label="Origin"><Input maxLength={80} value={f.origin} onChange={(e) => set('origin', e.target.value)} placeholder="Madagascar" /></Field>
              <Field label="Weight (grams)"><Input type="number" min="0" step="any" value={f.weightGrams} onChange={(e) => set('weightGrams', e.target.value)} /></Field>
            </div>
            <Field label="Dimensions"><Input maxLength={60} value={f.dimensions} onChange={(e) => set('dimensions', e.target.value)} placeholder="5 x 5 x 2 cm" /></Field>
            <Field label="Benefits" hint="e.g. Love, Calm, Focus"><TagInput value={f.benefits} onChange={(v) => set('benefits', v)} /></Field>
            <Field label="Care instructions"><Textarea rows={3} maxLength={500} value={f.careInstructions} onChange={(e) => set('careInstructions', e.target.value)} /></Field>
          </div></Card>

          <Card title="Images" actions={<span className="muted small">First image is the main one</span>}>
            <ImagePicker value={f.images} onChange={(v) => { set('images', v); setImagesDirty(true); }} />
          </Card>

          <Card title="SEO"><div className="stack">
            <Field label="SEO title" hint={`${f.seoTitle.length}/70`}><Input maxLength={70} value={f.seoTitle} onChange={(e) => set('seoTitle', e.target.value)} /></Field>
            <Field label="SEO description" hint={`${f.seoDescription.length}/160`}><Textarea rows={2} maxLength={160} value={f.seoDescription} onChange={(e) => set('seoDescription', e.target.value)} /></Field>
          </div></Card>
        </div>

        <div className="stack">
          <Card title="Pricing"><div className="stack">
            <Field label="Price (₹)" required><Input required type="number" min="0" step="0.01" value={f.price} onChange={(e) => set('price', e.target.value)} /></Field>
            <Field label="Compare-at price (₹)" hint="Original price, shown struck through"><Input type="number" min="0" step="0.01" value={f.compareAtPrice} onChange={(e) => set('compareAtPrice', e.target.value)} /></Field>
          </div></Card>
          <Card title="Inventory"><div className="stack">
            <Field label="SKU" hint="Letters, numbers, - and _"><Input maxLength={40} pattern="[A-Za-z0-9_\-]*" value={f.sku} onChange={(e) => set('sku', e.target.value)} /></Field>
            <Field label="Stock" required><Input required type="number" min="0" step="1" value={f.stock} onChange={(e) => set('stock', e.target.value)} /></Field>
            <Field label="Low-stock alert at" hint="Warn when stock is this low or less"><Input type="number" min="0" step="1" value={f.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} /></Field>
          </div></Card>
          <Card title="Visibility"><div className="stack">
            <Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Visible in the shop" />
            <Switch checked={f.isFeatured} onChange={(v) => set('isFeatured', v)} label="Featured product" />
          </div></Card>
        </div>
      </div>
    </form>
  );
}
