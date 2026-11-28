import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import { toSkip } from '#common/utils/pagination';
import Media from '#features/upload/upload.model';
import { getStorage } from '#features/upload/providers/index';
import { processImage, buildKey } from '#features/upload/upload.helpers';

export async function saveImage(file, { folder }, user) {
  const image = await processImage(file.buffer);
  const storage = getStorage();
  const stored = await storage.upload({ buffer: image.buffer, key: buildKey(folder), mimeType: image.mimeType });
  try {
    return await Media.create({
      key: stored.key,
      url: stored.url,
      provider: storage.name,
      folder,
      mimeType: image.mimeType,
      size: stored.bytes ?? image.size,
      width: image.width,
      height: image.height,
      uploadedBy: user._id,
    });
  } catch (err) {
    await storage.remove(stored.key).catch(() => {}); // don't leave orphans
    throw err;
  }
}

export async function listMedia({ page, limit, folder }) {
  const filter = folder ? { folder } : {};
  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    Media.countDocuments(filter),
  ]);
  return { items, total };
}

export async function deleteMedia(id) {
  const media = await Media.findById(id);
  if (!media) throw ApiError.notFound('File not found');
  await getStorage(media.provider).remove(media.key); // uses the provider the file was stored with
  await media.deleteOne();
}

/** Resolve Media ids -> docs (keeps the caller's order). Only files uploaded through our own API can be attached. */
export async function getMediaByIds(ids = []) {
  if (!ids.length) return [];
  const docs = await Media.find({ _id: mongoose.trusted({ $in: ids }) });
  const byId = new Map(docs.map((d) => [d.id, d]));
  const missing = ids.filter((id) => !byId.has(String(id)));
  if (missing.length) throw ApiError.badRequest('One or more images were not found', { code: 'INVALID_IMAGE_ID' });
  return ids.map((id) => byId.get(String(id)));
}
