export function createObjectUrlLease(urlApi = globalThis.URL) {
  let activeUrl = '';

  function revoke() {
    if (!activeUrl) return false;
    const previousUrl = activeUrl;
    activeUrl = '';
    if (typeof urlApi?.revokeObjectURL === 'function') {
      urlApi.revokeObjectURL(previousUrl);
    }
    return true;
  }

  return Object.freeze({
    create(file) {
      if (!file || typeof urlApi?.createObjectURL !== 'function') return null;
      revoke();
      const nextUrl = urlApi.createObjectURL(file);
      if (typeof nextUrl !== 'string' || !nextUrl) return null;
      activeUrl = nextUrl;
      return activeUrl;
    },
    revoke,
    current() {
      return activeUrl;
    },
  });
}
