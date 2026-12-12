import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container not-found">
      <div className="not-found-code">404 · ROUTE NOT FOUND</div>
      <h1>That tool route does not exist.</h1>
      <p>
        Head back to the Unfuzz directory to launch the SQL, JSON, XML, URL, or
        Compare workbench.
      </p>
      <Link href="/" className="btn btn-primary">
        Return to Directory
      </Link>
    </div>
  );
}
