import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

export async function keepPhoto(asset, id) {
  const actions = asset.width > 1500 ? [{ resize: { width: 1500 } }] : [];
  const converted = await manipulateAsync(asset.uri, actions, { compress: 0.75, format: SaveFormat.JPEG });
  const directory = new Directory(Paths.document, 'fieldops-photos');
  directory.create({ idempotent: true, intermediates: true });
  const photo = new File(directory, id + '.jpg');
  new File(converted.uri).copy(photo);
  if (photo.size > 5 * 1024 * 1024) {
    photo.delete();
    throw new Error('The photo is larger than 5 MiB.');
  }
  return { id, uri: photo.uri };
}

export async function appendPhoto(form, photo) {
  form.append('file', { uri: photo.uri, name: photo.id + '.jpg', type: 'image/jpeg' });
}

export function discardPhoto(photo) {
  const file = new File(photo.uri);
  if (file.exists) file.delete();
}
