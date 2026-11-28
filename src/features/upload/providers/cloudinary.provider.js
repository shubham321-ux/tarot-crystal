import { v2 as cloudinary } from 'cloudinary';
import env from '#config/env';

let configured = false;
const configure = () => {
  if (configured) return;
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
};

export default {
  name: 'cloudinary',

  async upload({ buffer, key }) {
    configure();
    const publicId = key.replace(/\.[^/.]+$/, ''); // cloudinary adds the format itself
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ public_id: publicId, resource_type: 'image', overwrite: false }, (err, res) => (err ? reject(err) : resolve(res)))
        .end(buffer);
    });
    return { key: result.public_id, url: result.secure_url, bytes: result.bytes };
  },

  async remove(key) {
    configure();
    await cloudinary.uploader.destroy(key, { resource_type: 'image', invalidate: true });
  },
};
