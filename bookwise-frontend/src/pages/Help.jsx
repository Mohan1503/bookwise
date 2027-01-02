import { Link } from 'react-router-dom';
import InfoPage from '../components/InfoPage';
import ContactLinks from '../components/ContactLinks';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../data/contact';

export default function Help() {
  return (
    <InfoPage title="Help" intro="Short answers to the questions readers ask most.">
      <h2>Is Bookoleaf free?</h2>
      <p>Yes. Reading, listening, Kids mode and the AI Reader are all free. You can try one book without an account; after that you need a free one.</p>

      <h2>Why can I open some books but not others?</h2>
      <p>
        Books marked <strong>Free to read</strong> open here. The others are still protected by copyright, so we
        recommend them and link to places where you can look for a copy.
      </p>

      <h2>The site is slow to open. What should I do?</h2>
      <p>
        Wait a moment. When nobody has visited for a while, our server goes to sleep and takes up to a minute to
        wake. The page fills in by itself.
      </p>

      <h2>How do I change the background, text or voice?</h2>
      <p>
        Press the question mark at the top of the reader and it will show you around.
        The other buttons are there too. The picture icon changes the background, and the headphones
        read the page aloud and let you choose a voice. Voices come from your own device, so they differ between
        phones and computers.
      </p>

      <h2>Can I read without an account?</h2>
      <p>
        Yes, one whole book of your choice. Bookmarks, highlights and the AI Reader need an account. When you create
        one in the same browser, your page moves with you.
      </p>

      <h2>Can I read my own PDFs here?</h2>
      <p>
        Yes. Sign in, open <Link to="/my-books">My books</Link> and press <strong>Add a PDF</strong>. Only you can see
        it, and it stays on the phone or computer where you added it. On a shared computer, remove your books when you
        finish. In your own PDFs, the AI helps only with text you select. Scanned pages can&rsquo;t be read aloud or selected.
      </p>

      <h2>Can I ask for a book, or give one?</h2>
      <p>
        Yes. <Link to="/request">Request a book</Link> or share an idea, and we will reply on that page. If you wrote a
        book, or may share it, you can <Link to="/contribute">contribute it</Link>. Once we accept it, your name appears
        on the book&rsquo;s page.
      </p>

      <h2>Where do the star ratings come from?</h2>
      <p>
        Only from readers who signed in and rated the book. You can add, change or delete your own review on the
        book&rsquo;s page. Everyone can see it with your first name.
      </p>

      <h2>Will I lose my page?</h2>
      <p>No. Your place in a book is saved to your account, so you can carry on from another device.</p>

      <h2>Can I trust the AI Reader?</h2>
      <p>
        Mostly, but check anything important. It can make mistakes, especially in Telugu. When it uses the
        book&rsquo;s own text it shows page numbers, so you can read the page yourself.
      </p>

      <h2>What if a line is hard to understand?</h2>
      <p>
        In any book or story, select the line or paragraph and choose <strong>Simple</strong>. The AI rewrites it in easy words,
        in English or Telugu, and you can then ask questions about it.
      </p>

      <h2>How much can I ask the AI Reader?</h2>
      <p>
        Up to 10 requests an hour and 20 a day, counting questions, summaries, quizzes, simple versions, explanations and translations.
        All readers share a small free allowance, and this keeps it fair.
      </p>

      <h2>How do I change my password?</h2>
      <p>
        Open your <Link to="/profile">profile</Link> and choose <strong>Change password</strong>. If you type a wrong
        password too many times, sign-in pauses for up to 15 minutes to protect your account. If you have
        forgotten it, ask for a <Link to="/forgot-password">link to choose a new one</Link>.
      </p>

      {CONTACT_EMAIL || CONTACT_PHONE ? (
        <>
          <h2 id="contact">Contact us</h2>
          <ContactLinks className="info-page__contact" />
        </>
      ) : null}
    </InfoPage>
  );
}
