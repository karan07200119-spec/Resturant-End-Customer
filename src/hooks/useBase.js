import { useParams } from 'react-router-dom';

// "/bikaner/bikaner-1": every in-app link is built from this.
export default function useBase() {
  const { slug, outlet } = useParams();
  return `/${slug}/${outlet}`;
}
