import { Link } from 'react-router-dom';
import InfoPage from '../components/InfoPage';
import ContactLinks from '../components/ContactLinks';

export default function Terms() {
  return (
    <InfoPage
      title="Terms of service"
      intro="The rules for using Bookoleaf. By creating an account you agree to them."
      updated="31 December 2026"
    >
      <h2>Using the library</h2>
      <p>Bookoleaf is free for personal reading. Please don&rsquo;t try to break into it, overload it, copy it in bulk with automated tools, or use another person&rsquo;s account.</p>

      <h2>Your account</h2>
      <p>Give a real email address, keep your password private, and change it on your <Link to="/profile">profile</Link> if you think someone else knows it. If you are under 18, ask a parent or guardian to create the account.</p>

      <h2>Reviews</h2>
      <p>Write your own honest opinion and be respectful. Please don&rsquo;t post advertising, private information or text copied from someone else. We may hide reviews that break these rules.</p>

      <h2>Books you contribute</h2>
      <p>
        Send only a book you wrote, have permission to share, or know is out of copyright. You keep your rights, and you
        let Bookoleaf store the book and offer it to readers for free, including through the AI Reader. We decide which
        books to accept, may edit their details, and may remove a book at any time.
      </p>

      <h2>Books and copyright</h2>
      <p>
        The books you can open here are ones we believe are in the public domain, or that a contributor told us they may
        share. Copyright rules differ between
        countries, so check your own before copying or republishing a book. Books we only recommend belong to their
        authors and publishers.
      </p>

      <h2>AI answers</h2>
      <p>The AI Reader can be wrong. Don&rsquo;t rely on its answers, summaries, quizzes or translations for anything important without checking the book.</p>

      <h2>Availability</h2>
      <p>We offer Bookoleaf as it is. It may be slow, change or stop at times, and we can&rsquo;t promise that saved data will never be lost. We may close accounts that break these rules.</p>

      <h2>Your information</h2>
      <p>Our <Link to="/privacy">privacy policy</Link> explains what we save.</p>
      <ContactLinks className="info-page__contact" />
    </InfoPage>
  );
}
