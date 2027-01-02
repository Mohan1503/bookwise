import { Link } from 'react-router-dom';
import InfoPage from '../components/InfoPage';
import ContactLinks from '../components/ContactLinks';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../data/contact';

export default function Privacy() {
  return (
    <InfoPage
      title="Privacy policy"
      intro="What Bookoleaf saves about you, why, and who else handles it. We show no ads, use no visitor tracking, and do not sell your information."
      updated="2 January 2027"
    >
      <h2>What we save</h2>
      <ul>
        <li><strong>Your account:</strong> your name, email address and the date you joined. Your password is stored only in a scrambled form that we cannot read.</li>
        <li><strong>Your reading:</strong> your place in each book, the days you read, books you finished, your yearly goal, bookmarks, highlights, wishlist and chosen background.</li>
        <li><strong>Your reviews:</strong> the stars and words you post about a book. Everyone can see them with your first name.</li>
        <li><strong>What you send us:</strong> book requests, ideas, and books you contribute with their files and what you tell us about permission. Only our admins see these. If we accept a book, everyone can see it with the name you chose.</li>
        <li><strong>AI Reader use:</strong> when you asked and about which book, so we can apply the hourly and daily limits. We do not save your questions or the answers.</li>
      </ul>
      <p>We use this to run your account, remember your place and see which books are popular. You can browse the catalogue and read one book without an account.</p>

      <h2>When you use the AI Reader</h2>
      <p>
        Your question, the recent messages in that conversation and passages from the book are sent to an outside AI
        company (Groq or Anthropic) to write the answer. We do not send your name or email address. Please don&rsquo;t type
        private information into a question.
      </p>

      <h2>What stays in your browser</h2>
      <p>
        Your browser stores your sign-in and your choices, such as dark mode, text size and voice. If you read without an account, it also remembers which book you opened and your page. We don&rsquo;t use
        advertising or tracking cookies. Logging out removes the sign-in; clearing this site&rsquo;s data in your browser
        removes everything.
      </p>

      <p>
        <strong>Your own PDFs</strong> in My books, with your page, bookmarks and highlights in them, stay in your browser
        on that device. They are not sent to us, except a PDF you choose to give to Bookoleaf. If you select text in one and ask the AI about it, we send that text, a little of the page around it and your questions to the AI company, and do not save them. Logging out does not
        remove them, so on a shared computer remove them yourself first. If you read one, we only count the pages
        towards your reading streak.
      </p>

      <h2>Other companies involved</h2>
      <ul>
        <li><strong>Vercel, Render, Neon and Filebase</strong> run the website, its server, the database and the book files.</li>
        <li><strong>Brevo</strong> sends the email with your link when you ask to reset your password. It receives your name and email address.</li>
        <li><strong>Google Fonts and Open Library</strong> supply the lettering and the covers of a few newly added books. Your browser contacts them directly, so they can see your internet address.</li>
        <li><strong>Your browser&rsquo;s voices</strong> read books aloud. Some voices, such as Google&rsquo;s in Chrome, may send the text to their maker to be spoken.</li>
      </ul>
      <p>These companies may keep technical records, such as internet addresses, and may store data outside your country.</p>

      <h2>Your choices</h2>
      <p>
        You can change your name, email address and password on your <Link to="/profile">profile</Link>, and remove
        bookmarks, highlights, reviews and wishlist books at any time. <strong>Delete account</strong>, at the bottom of your
        profile, permanently removes your account and everything saved with it. Books you contributed that we already accepted stay in the library, without your contributor name. Copies in our database provider&rsquo;s
        backups may remain for a short time.
        {CONTACT_EMAIL || CONTACT_PHONE ? ' If you have a question about your information, contact us:' : ''}
      </p>
      <ContactLinks className="info-page__contact" />

      <h2>Children</h2>
      <p>Kids mode is made for children to use with a parent or guardian. An adult should create the account.</p>

      <h2>Changes</h2>
      <p>If this policy changes, we will update this page and the date at the top.</p>
    </InfoPage>
  );
}
