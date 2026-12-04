import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

export async function keepPhoto(asset, id) {
  const actions = asset.width > 1500 ? [{ resize: { width: 1500 } }] : [];
  const converted = await manipulateAsync(asset.uri, actions, { compress: 0.75, format: SaveFormat.JPEG, base64: true });
  if (converted.base64.length > 6990504) throw new Error('The photo is larger than 5 MiB.');
  return { id, uri: 'data:image/jpeg;base64,' + converted.base64 };
}

export async function appendPhoto(form, photo) {
  form.append('file', await (await fetch(photo.uri)).blob(), photo.id + '.jpg');
}

export function discardPhoto() {}
