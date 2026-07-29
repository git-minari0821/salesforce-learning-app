import { db } from "@/lib/db";
import { EmptyState } from "@/components/states";
export default async function AuditLogsPage() {
  const logs = await db.auditLog.findMany({
    take: 50,
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <h1>Audit logs</h1>
      {logs.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Target</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.action}</td>
                  <td>{log.targetType ?? "—"}</td>
                  <td>{log.createdAt.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No audit events"
          body="Security-relevant actions will appear here."
        />
      )}
    </>
  );
}
