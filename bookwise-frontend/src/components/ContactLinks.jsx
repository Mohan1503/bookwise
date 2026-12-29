import { Mail, Phone } from 'lucide-react';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../data/contact';

/** The contact details that have been filled in, or nothing. */
export default function ContactLinks({ className }) {
  if (!CONTACT_EMAIL && !CONTACT_PHONE) return null;
  return (
    <ul className={className}>
      {CONTACT_EMAIL ? (
        <li>
          <Mail size={15} aria-hidden="true" />
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </li>
      ) : null}
      {CONTACT_PHONE ? (
        <li>
          <Phone size={15} aria-hidden="true" />
          <a href={`tel:${CONTACT_PHONE.replace(/[^+\d]/g, '')}`}>{CONTACT_PHONE}</a>
        </li>
      ) : null}
    </ul>
  );
}
