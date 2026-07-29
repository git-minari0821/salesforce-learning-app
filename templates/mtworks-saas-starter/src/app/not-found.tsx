import Link from "next/link";
export default function NotFound() {
  return (
    <main className="section shell">
      <div className="state">
        <h1>Page not found</h1>
        <Link className="button" href="/">
          Return home
        </Link>
      </div>
    </main>
  );
}
