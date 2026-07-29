export default function AdminPage() {
  return (
    <>
      <h1>Administration</h1>
      <div className="grid">
        <div className="card">
          <h2>Users</h2>
          <p>Manage access with server-side authorization.</p>
        </div>
        <div className="card">
          <h2>Operations</h2>
          <p>Review billing events and audit records.</p>
        </div>
      </div>
    </>
  );
}
