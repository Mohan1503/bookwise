import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import './AuthLayout.css';

/** Split-screen shell used by the login and signup pages. */
export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <section className="auth-layout__aside">
        <div className="auth-layout__aside-inner">
          <Link to="/" className="auth-layout__logo">
            <span className="auth-layout__mark" aria-hidden="true">
              <BrandMark />
            </span>
            <span>Book<strong>oleaf</strong></span>
          </Link>

          <h1 className="auth-layout__headline">
            Every page
            <br />
            is a leaf.
          </h1>

          <p className="auth-layout__copy">
            Join a community of curious readers. Curated books, honest
            recommendations, and an AI assistant that helps you get the most
            from every page.
          </p>

          <ul className="auth-layout__perks">
            <li>A hand-picked catalogue across every genre</li>
            <li>Save books to your wishlist and pick up where you left off</li>
            <li>Ask the AI Reader about any book you can read here</li>
          </ul>

          <p className="auth-layout__note">
            Your account is stored securely on the Bookoleaf server. Use a
            strong, unique password you don’t use anywhere else.
          </p>
        </div>
      </section>

      <section className="auth-layout__panel">
        <div className="auth-layout__panel-inner">
          <Link to="/" className="auth-layout__back">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Bookoleaf
          </Link>
          <Outlet />
        </div>
      </section>
    </div>
  );
}
