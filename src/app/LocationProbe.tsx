import { useLocation } from 'react-router';

/** Test aid: shows the current path and query so a test can assert where the app navigated. */
export function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}
