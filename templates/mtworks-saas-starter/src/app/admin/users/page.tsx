import { EmptyState } from "@/components/states";
import { userRepository } from "@/repositories/user-repository";
export default async function UsersPage() {
  const users = await userRepository.list();
  return (
    <>
      <h1>Users</h1>
      {users.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name ?? "Not set"}</td>
                  <td>{u.role}</td>
                  <td>{u.createdAt.toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No users"
          body="Users appear after the first successful sign-in."
        />
      )}
    </>
  );
}
