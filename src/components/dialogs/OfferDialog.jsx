import {FeedbackMessage} from '../Feedback';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Field, Modal } from '../ui';
import '../../lib/format';
export default function OfferDialog() {
  const {
    error,
    setError,
    busy,
    perform,
    notify,
    setModal
  } = useWorkspace();
  return <Modal title="Share a little atelier joy." onClose={() => setModal(null)}><form onSubmit={e => {
      e.preventDefault();
      const f = e.currentTarget;
      const values = Object.fromEntries(new FormData(f));
      delete values.image;
      const image = f.elements.image.files[0];
      if (image) {
        if (image.size > 4 * 1024 * 1024) {
          setError('Choose an image under 4 MB');
          return;
        }
        const r = new FileReader();
        r.onload = () => perform('offers', {
          ...values,
          image: r.result
        }, () => {
          setModal(null);
          notify('Offer created. Ready to share on WhatsApp.');
        });
        r.readAsDataURL(image);
      } else perform('offers', values, () => {
        setModal(null);
        notify('Offer created');
      });
    }}><Field label="Offer title" name="title" placeholder="A festive fit, just for you" required /><Field label="Offer details"><textarea name="description" rows="4" placeholder="Tell customers what makes this offer special…" required /></Field><Field label="Valid until" name="until" type="date" required /><Field label="Offer artwork (optional)"><input type="file" name="image" accept="image/png,image/jpeg,image/webp" /></Field>{error && <FeedbackMessage>{error}</FeedbackMessage>}<button className="primary full" disabled={busy}>Create offer <Icon name="tag" size={17} /></button></form></Modal>;
}
