import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import ContributionCard from '../../components/admin/ContributionCard';
import RequestCard from '../../components/admin/RequestCard';
import useApiData from '../../hooks/useApiData';
import { answerRequest, decideContribution, listAdminContributions, listAdminRequests } from '../../services/api';

const TABS = [
  { id: 'books', label: 'Contributed books', empty: 'No one has sent a book yet', waiting: (item) => item.status === 'WAITING' },
  { id: 'requests', label: 'Book requests', empty: 'No book requests yet', waiting: (item) => item.status === 'NEW' },
  { id: 'ideas', label: 'Ideas', empty: 'No ideas yet', waiting: (item) => item.status === 'NEW' },
];

/** Everything readers send. What still needs an answer comes first. */
export default function AdminCommunity() {
  const { notify } = useOutletContext();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const contributions = useApiData(listAdminContributions);
  const requests = useApiData(listAdminRequests);
  const tab = TABS.find((item) => item.id === searchParams.get('tab')) ?? TABS[0];

  const lists = {
    books: contributions.data,
    requests: requests.data?.filter((item) => item.kind === 'BOOK'),
    ideas: requests.data?.filter((item) => item.kind === 'SUGGESTION'),
  };
  const items = lists[tab.id] && [...lists[tab.id]].sort((a, b) => tab.waiting(b) - tab.waiting(a));
  const error = tab.id === 'books' ? contributions.error : requests.error;

  async function decide(item, accept, reply) {
    try {
      const result = await decideContribution(item.id, accept, reply);
      if (accept) {
        notify(`“${item.title}” is now a draft. Check it here, then publish it.`);
        navigate(`/admin/books/${result.book_id}`);
        return;
      }
      notify('Declined. The reader can see your reply.');
      contributions.reload();
    } catch (reason) {
      notify(reason.message, 'error');
    }
  }

  async function answer(item, changes) {
    try {
      await answerRequest(item.id, changes);
      notify('Saved. The reader can see it now.');
      requests.reload();
    } catch (reason) {
      notify(reason.message, 'error');
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page__intro">
        <p className="admin-page__lead">Readers see your reply on the page where they sent it. An accepted book stays hidden until you publish it.</p>
      </div>
      <section className="panel admin-card">
        <div className="admin-tabs" role="tablist" aria-label="What readers sent">
          {TABS.map((item) => {
            const count = lists[item.id]?.filter(item.waiting).length;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab.id === item.id}
                className={`admin-tab${tab.id === item.id ? ' is-active' : ''}`}
                onClick={() => setSearchParams({ tab: item.id }, { replace: true })}
              >
                {item.label}{count ? ` (${count} waiting)` : ''}
              </button>
            );
          })}
        </div>
        {error ? <p className="admin-alert admin-alert--error" role="alert">{error}</p> : null}
        {items && !items.length ? (
          <div className="admin-empty">
            <Inbox size={26} aria-hidden="true" />
            <h3>{tab.empty}</h3>
            <p>They appear here as soon as readers send them.</p>
          </div>
        ) : null}
        <ul className="admin-sent-list">
          {(items ?? []).map((item) => (tab.id === 'books'
            ? <ContributionCard key={item.id} item={item} onDecide={decide} notify={notify} />
            : <RequestCard key={`${item.id}${item.status}${item.reply}`} item={item} onSave={answer} />))}
        </ul>
      </section>
    </div>
  );
}
