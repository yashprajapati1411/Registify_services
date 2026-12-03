import { ALL_UNIFIED_SERVICES, SLUG_ALIASES } from './servicesCatalog';
import { BLOG_POSTS } from './blogData';

export const origin = 'https://registifyservices.com';
const fixed = [
  ['/', 'Company Registration and Business Compliance in India', 'Explore company incorporation, startup recognition, GST, certifications and business finance assistance from Registify Services in India.'],
  ['/about', 'About Our Business Advisory Services in India', 'Learn about Registify Services and its approach to company formation, compliance and finance assistance for Indian businesses.'],
  ['/services', 'Business Registration, Compliance and Loan Services', 'Browse services for company incorporation, GST, certifications, loan applications and digital growth. Find the documents and process for your service.'],
  ['/blog', 'Company Registration, GST and Business Loan Guides', 'Read practical guides to choosing a company structure, preparing registration documents and applying for business finance in India.'],
  ['/contact', 'Contact Registify Services in Ahmedabad', 'Find our Ahmedabad contact details and send an enquiry about company registration, compliance or loan assistance across India.'],
  ['/terms', 'Terms and Conditions', 'Read the terms governing access to the Registify Services website and use of our services.'],
  ['/privacy-policy', 'Privacy Policy', 'Learn how Registify Services handles personal information provided through the website and enquiry forms.'],
  ['/refund-policy', 'Refund Policy', 'Review the refund policy for Registify Services before booking assistance.'],
  ['/disclaimer', 'Service and Website Disclaimer', 'Read the disclaimer covering information and assistance provided by Registify Services.'],
];
const descriptions: Record<string, string> = {
  'company-registration': 'Planning a private limited company in India? Review incorporation steps, required documents and registration assistance for founders.',
  'gst-services': 'Explore GST registration and return filing assistance for Indian businesses, including the documents and steps involved.',
  'business-loan': 'Prepare for a business loan application in India. Review eligibility, lender documentation and the assistance Registify Services provides.',
  'llp-registration': 'Explore LLP registration in India, including partner requirements, incorporation documents and the application process.',
};
export const pages = [
  ...fixed.map(([path, title, description]) => ({path, title, description})),
  ...ALL_UNIFIED_SERVICES.map(s => ({
    path: '/services/' + s.slug, title: s.title + ' in India',
    description: descriptions[s.slug] ?? s.shortDescription,
  })),
  ...BLOG_POSTS.map(p => ({path: '/blog/' + p.slug, title: p.title, description: p.metaDescription})),
];
export const redirects = new Map<string, string>([['/business','/services'], ['/loans','/services'], ['/terms-and-conditions','/terms']]);
for (const service of ALL_UNIFIED_SERVICES) {
  for (const prefix of ['services', 'loans', 'business']) {
    const destination = '/services/' + service.slug;
    const aliases = Object.keys(SLUG_ALIASES).filter(k => SLUG_ALIASES[k] === service.slug);
    for (const key of [service.slug, service.id, ...aliases]) {
      const path = '/' + prefix + '/' + key;
      if (path !== destination) redirects.set(path, destination);
    }
  }
}
export function pageFor(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  return pages.find(p => p.path === (redirects.get(path) || path)) ??
    {path: '', title: path === '/admin' ? 'Administration' : 'Page Not Found', description: path === '/admin' ? 'Registify Services administration.' : 'The requested page could not be found.'};
}
export function headFor(path: string) {
  const page = pageFor(path);
  const title = page.title + ' | Registify Services';
  const url = page.path ? origin + page.path : '';
  return {title, url, meta: {
    'name:title': title, 'name:description': page.description,
    'name:robots': url ? 'index, follow' : 'noindex, follow',
    'property:og:title': title, 'property:og:description': page.description,
    'property:og:url': url, 'property:og:type': page.path.startsWith('/blog/') ? 'article' : 'website',
    'name:twitter:title': title, 'name:twitter:description': page.description, 'name:twitter:url': url,
  }};
}
export function schemaFor(path: string) {
  const page = pageFor(path);
  if (!page.path) return null;
  const org = {'@type':'Organization', '@id':origin + '/#organization', name:'Registify Services', url:origin};
  const graph: object[] = [org];
  const items = [{name:'Home', item:origin + '/'}];
  if (page.path.startsWith('/services/')) items.push({name:'Services', item:origin + '/services'});
  if (page.path.startsWith('/blog/')) {
    items.push({name:'Blog', item:origin + '/blog'});
    const post = BLOG_POSTS.find(p => '/blog/' + p.slug === page.path)!;
    graph.push({'@type':'BlogPosting', headline:post.title, description:post.metaDescription, author:{'@type':'Organization', name:post.author}, publisher:{'@id':org['@id']}, mainEntityOfPage:origin + page.path});
  }
  if (page.path !== '/') {
    items.push({name:page.title, item:origin + page.path});
    graph.push({'@type':'BreadcrumbList', itemListElement:items.map((v,i) => ({'@type':'ListItem', position:i+1, ...v}))});
  }
  return {'@context':'https://schema.org','@graph':graph};
}
