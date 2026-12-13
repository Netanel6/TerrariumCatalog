import { DetailRoute } from './DetailRoute';

// Static export builds one shell page. The real slug is read in the browser from the URL,
// and firebase.json rewrites every /catalog/<slug> to this shell. The reserved slug can't
// clash with a real plant, because real slugs never start with an underscore.
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ slug: '_shell' }];
}

export default function PlantPage() {
  return <DetailRoute />;
}
