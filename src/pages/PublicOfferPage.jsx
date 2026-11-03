import { useEffect, useState } from 'react';
import { Brand } from '../components/ui';
import { api } from '../lib/api';
import { date } from '../lib/format';
const styles = `.public-offer-image{width:100%;max-height:430px;object-fit:contain;border-radius:7px;margin:20px 0}.offer-validity{display:block;margin-top:20px;font-size:15px;color:#9c9563}`;
export default function PublicOfferPage({
  id
}) {
  const [offer, setOffer] = useState(null),
    [error, setError] = useState('');
  useEffect(() => {
    api('offer?id=' + encodeURIComponent(id)).then(setOffer).catch(e => setError(e.message));
  }, [id]);
  return <div className="public-shell"><style>{styles}</style><Brand /><div className="public-card">{offer ? <><span className="eyebrow">AN ATELIER EXCLUSIVE</span><h1>{offer.title}</h1>{offer.image && <img className="public-offer-image" src={offer.image} alt={offer.title} />}<p>{offer.description}</p><span className="offer-validity">Valid until {date(offer.until)}</span><a href="/?track=1">Check your order →</a></> : <p>{error || 'Opening your invitation…'}</p>}</div></div>;
}
