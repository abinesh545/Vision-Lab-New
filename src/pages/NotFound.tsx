import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <div className="font-mono text-sm text-accent">404</div>
      <h1 className="mt-2 text-2xl font-semibold text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-muted">The link may be outdated. Use search (Ctrl K) or return to the dashboard.</p>
      <Link to="/" className="mt-6 inline-block text-sm text-accent hover:underline">← Dashboard</Link>
    </div>
  );
}
