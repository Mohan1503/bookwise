import { Link } from 'react-router-dom';
import { Cloud, Database, Library, Server, ShieldCheck } from 'lucide-react';
import './About.css';

const STACK = [
  { icon: Library, title: 'React frontend', text: 'React 19 and Vite, with React Router for every page of the library and admin.' },
  { icon: Server, title: 'FastAPI backend', text: 'A versioned REST API (/api/v1) with SQLAlchemy models and Alembic migrations.' },
  { icon: Database, title: 'PostgreSQL', text: 'Books, authors, categories, users, wishlists and reading progress live in Postgres.' },
  { icon: Cloud, title: 'File storage', text: 'Covers and book PDFs are stored locally or in a private Filebase (S3) bucket.' },
  { icon: ShieldCheck, title: 'Secure accounts', text: 'Hashed passwords, signed access tokens and a superadmin role for catalogue changes.' },
];

/** What Bookoleaf is made of (linked from the footer). */
export default function About() {
  return (
    <section className="section about">
      <div className="container about__inner">
        <div className="about__intro">
          <span className="eyebrow">About the project</span>
          <h1 className="section-title">How Bookoleaf is built</h1>
          <p className="section-subtitle">
            Bookoleaf is a full-stack web application: a React storefront and admin portal talking to a
            FastAPI service backed by PostgreSQL. Readers browse and save books; editors manage the
            catalogue, covers and book files behind a role-protected admin area.
          </p>
          <div className="about__links">
            <Link to="/books" className="btn btn--primary">Explore books</Link>
            <Link to="/categories" className="btn btn--secondary">Browse categories</Link>
          </div>
        </div>
        <ul className="about-stack">
          {STACK.map(({ icon: Icon, title, text }) => (
            <li className="about-stack__item" key={title}>
              <span className="about-stack__icon" aria-hidden="true"><Icon size={19} /></span>
              <span>
                <strong>{title}</strong>
                <small>{text}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
