// The cookies this site shares with the others under moilolon.com, which read them too: a change
// here, in the domain, how long a choice lasts or any attribute, reaches those sites.
const SHARED_DOMAIN = 'moilolon.com';

// Whether a host is one of those sites, and not localhost or a preview. It takes
// `location.hostname`, which has no port and is always in lower case.
export const isSharedHost = (hostname: string): boolean =>
  hostname === SHARED_DOMAIN || hostname.endsWith(`.${SHARED_DOMAIN}`);

interface SharedCookie {
  name: string;
  value: string;
  // Where it is written: on a host that is not shared, the cookie stays on it
  hostname: string;
}

// The text to assign to `document.cookie`
export function sharedCookieText({ name, value, hostname }: SharedCookie): string {
  const common = ['path=/', 'max-age=31536000', 'samesite=lax'];
  const attributes = isSharedHost(hostname) ? [`domain=.${SHARED_DOMAIN}`, ...common, 'secure'] : common;

  return [`${name}=${value}`, ...attributes].join('; ');
}
