export default function Contact() {
  return (
    <main className="section shell">
      <h1>Contact</h1>
      <p className="notice">
        TODO: Connect a privacy-reviewed support channel before launch. This
        form does not submit data.
      </p>
      <form className="form-stack">
        <label htmlFor="contact-name">Name</label>
        <input id="contact-name" disabled />
        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" disabled />
        <button className="button" disabled>
          Send
        </button>
      </form>
    </main>
  );
}
