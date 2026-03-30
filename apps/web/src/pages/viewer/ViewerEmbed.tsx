import { useParams } from 'react-router-dom';
import ViewerApp from './ViewerApp';

export default function ViewerEmbed() {
  const { tenantSlug, spaceId, skinId } = useParams();
  return <ViewerApp />;
}
