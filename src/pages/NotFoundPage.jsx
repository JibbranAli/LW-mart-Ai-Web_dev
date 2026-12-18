import { Compass } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const NotFoundPage = () => {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page py-10">
      <EmptyState icon={Compass} title="We could not find that page" message="The link may be broken or the page may have moved." actionLabel="Go to homepage" actionTo="/" />
    </div>
  );
};

export default NotFoundPage;
