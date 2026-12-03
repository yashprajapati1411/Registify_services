import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { headFor, schemaFor } from '../../data/searchPages';

export function SEO() {
  const { pathname } = useLocation();
  useEffect(() => {
    const {title, url, meta} = headFor(pathname);
    document.title = title;
    for (const [key, value] of Object.entries(meta)) {
      const split = key.indexOf(':');
      document.head.querySelector(`meta[${key.slice(0, split)}="${key.slice(split+1)}"]`)?.setAttribute('content', value);
    }
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (url) {
      canonical ??= document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = url;
      document.head.append(canonical);
    } else canonical?.remove();
    const schema = schemaFor(pathname);
    document.getElementById('page-schema')?.remove();
    if (schema) {
      const script = document.createElement('script');
      script.id = 'page-schema';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(schema);
      document.head.append(script);
    }
  }, [pathname]);
  return null;
}
