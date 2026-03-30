import { useParams } from 'react-router-dom';
import ViewerApp from './ViewerApp';

// Embed mode - minimal UI, no admin chrome
export default function ViewerEmbed() {
  const { spaceId, skinId } = useParams<{ spaceId: string; skinId?: string }>();

  return <ViewerApp spaceId={spaceId} skinId={skinId} />;
}
