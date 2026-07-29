import Link from "next/link";

export function SiteFooter() {
  return (
    <footer>
      <div className="shell footer-links">
        <span>© {new Date().getFullYear()} MTWorks</span>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/legal">Legal</Link>
        <Link href="/contact">Contact</Link>
      </div>
    </footer>
  );
}
