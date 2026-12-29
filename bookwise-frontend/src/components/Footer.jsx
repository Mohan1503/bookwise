import { Link } from 'react-router-dom';
import { footerColumns, legalLinks } from '../data/navigation';
import ContactLinks from './ContactLinks';
import './Footer.css';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <Link to="/" className="footer__logo">
              Book<strong>oleaf</strong>
            </Link>
            <p className="footer__tagline">Read smarter. Discover more.</p>
            <p className="footer__blurb">
              A free online library for curious minds, with an AI reading assistant
              that helps you finish what you start.
            </p>

            <ContactLinks className="footer__contact" />
          </div>

          <div className="footer__columns">
            {footerColumns.map((column) => (
              <div key={column.title} className="footer__column">
                <h3 className="footer__column-title">{column.title}</h3>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link to={link.to}>{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__copyright">
            © {year} Bookoleaf. Free to read, with nothing to buy.
          </p>
          <ul className="footer__legal">
            {legalLinks.map((link) => (
              <li key={link.label}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
