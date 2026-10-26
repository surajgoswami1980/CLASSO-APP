import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import api from './api';

/**
 * File upload helpers. A file is picked from the device, sent to the NestJS
 * `/upload` endpoint (multipart), and the returned S3 URL is used as the
 * attachment_url when submitting assignments, etc.
 */

/** Pick a document (pdf/doc/image) from the device. Returns a file asset or null. */
export async function pickDocument() {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return null;
  return res.assets[0]; // { uri, name, mimeType, size }
}

/** Pick an image from the gallery. Returns a file asset or null. */
export async function pickImage() {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Permission to access photos is required.');
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
  });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  return {
    uri: a.uri,
    name: a.fileName || `photo-${Date.now()}.jpg`,
    mimeType: a.mimeType || 'image/jpeg',
    size: a.fileSize,
  };
}

/**
 * Upload a picked file asset to S3 via the API.
 * @param {{uri:string,name:string,mimeType?:string}} asset
 * @param {string} folder  e.g. "submissions", "assignments"
 * @returns {Promise<{url:string,type:string,name:string,size:number}>}
 */
export async function uploadFile(asset, folder = 'documents') {
  if (!asset?.uri) throw new Error('No file selected.');
  const form = new FormData();
  form.append('file', {
    uri: asset.uri,
    name: asset.name || 'upload',
    type: asset.mimeType || 'application/octet-stream',
  });

  const res = await api.post(`/upload?folder=${encodeURIComponent(folder)}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return res.data?.data;
}

/** Are server-side uploads (S3) configured? */
export async function uploadEnabled() {
  try {
    const res = await api.get('/upload/status');
    return !!res.data?.data?.enabled;
  } catch {
    return false;
  }
}
