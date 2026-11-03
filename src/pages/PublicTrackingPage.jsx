import { Brand } from '../components/ui';
const pageStyles = `

`;
export default function PublicTrackingPage({
  trackForm
}) {
  return <><style>{pageStyles}</style><div className="public-shell"><Brand /><div className="public-card"><span className="eyebrow">FROM OUR HANDS TO YOUR WARDROBE</span><h1>Your perfect fit,<br />in the making.</h1><p>Follow the journey of your garment. No account needed.</p>{trackForm}<a href="/">Staff sign in →</a></div></div></>;
}
