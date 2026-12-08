import Link from 'next/link';
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const metadata = {
  title: 'Budgets',
};

export default function BudgetsListPage() {
  return <Suspense fallback={<p>Loading budgets...</p>}><BudgetsList /></Suspense>;
}

async function BudgetsList() {
  let budgets = [];
  let fetchError = false;
  let res;
  const token = (await cookies()).get('client_session')?.value;
  if (!token) redirect('/clients/login');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  try {
    res = await fetch(`${apiUrl}/api/budgets`, {
      headers: { Cookie: `client_session=${token}` },
      cache: 'no-store',
    });
  } catch (err) {
    fetchError = true;
  }

  if (res?.status === 401) redirect('/clients/login');
  if (res?.ok) {
    budgets = await res.json();
  } else {
    fetchError = true;
  }

  return (
    <div>
      <h2>Budgets List</h2>
      
      <p>
        <Link href="/budgets/new">Create New Budget</Link>
      </p>

      {fetchError ? (
        <p className="error-text">Could not load budgets from the server.</p>
      ) : budgets.length === 0 ? (
        <p>No budgets found.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>User ID</th>
              <th>Month</th>
              <th>Year</th>
              <th>Limit</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {budgets.map((item) => (
              <tr key={item.id}>
                <td>{item.userId}</td>
                <td>{item.month}</td>
                <td>{item.year}</td>
                <td>{item.monthlyLimit} {item.currency}</td>
                <td>
                  <Link href={`/budgets/${item.id}`}>View</Link> |{' '}
                  <Link href={`/budgets/${item.id}/edit`}>Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}