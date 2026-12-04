export const getData = async (key) => {
  const value = globalThis.localStorage?.getItem(key);
  return value ? JSON.parse(value) : null;
};
export const setData = async (key, data) => globalThis.localStorage?.setItem(key, JSON.stringify(data));
export const getSession = async () => {
  const value = globalThis.sessionStorage?.getItem('fieldops.session');
  return value ? JSON.parse(value) : null;
};
export const setSession = async (value) => {
  if (value) globalThis.sessionStorage?.setItem('fieldops.session', JSON.stringify(value));
  else globalThis.sessionStorage?.removeItem('fieldops.session');
};
