import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
export { headFor, schemaFor, origin, pages, redirects } from './data/searchPages';
export const render = (path: string) => renderToString(<StaticRouter location={path}><App /></StaticRouter>);
