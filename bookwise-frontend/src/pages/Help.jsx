import { Link } from 'react-router-dom';
import InfoPage from '../components/InfoPage';
import ContactLinks from '../components/ContactLinks';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../data/contact';

export default function Help() {
  return (
    <InfoPage title="Help" intro="Short answers to the questions readers ask most.">
      <h2>Is Bookoleaf free?</h2>
      <p>Yes. Reading, listening, Kids mode and the AI Reader are all free. You only need an account.</p>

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
        Use the buttons at the top of the reader. The picture icon changes the background, and the headphones
        read the page aloud and let you choose a voice. Voices come from your own device, so they differ between
        phones and computers.
      </p>

      <h2>Will I lose my page?</h2>
      <p>No. Your place in a book is saved to your account, so you can carry on from another device.</p>

      <h2>Can I trust the AI Reader?</h2>
      <p>
        Mostly, but check anything important. It can make mistakes, especially in Telugu. When it uses the
        book&rsquo;s own text it shows page numbers, so you can read the page yourself.
      </p>

      <h2>How do I change my password?</h2>
      <p>
        Open your <Link to="/profile">profile</Link> and choose <strong>Change password</strong>. If you type a wrong
        password too many times, sign-in pauses for up to 15 minutes to protect your account. We can&rsquo;t email you a
        new password yet, so keep it somewhere safe.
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
