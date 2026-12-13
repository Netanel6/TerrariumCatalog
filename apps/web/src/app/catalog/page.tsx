import { CatalogRoute } from './CatalogRoute';

export const metadata = { title: 'הקטלוג' };

export default function CatalogPage() {
  return (
    <section>
      <h1>הקטלוג</h1>
      <p>סמנו צמחים שמעניינים אתכם ושלחו את הרשימה לווטסאפ.</p>
      <CatalogRoute />
    </section>
  );
}
