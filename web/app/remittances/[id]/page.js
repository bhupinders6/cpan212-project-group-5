import Link from 'next/link';
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

// This is a Server Component. It fetches a single remittance by ID.
async function getRemittance(id) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  
  const token = (await cookies()).get('client_session')?.value;
  if (!token) redirect('/clients/login');
  const res = await fetch(`${apiUrl}/api/remittances/${id}`, {
    headers: { Cookie: `client_session=${token}` },
    cache: 'no-store',
  });
  if (res.status === 401) redirect('/clients/login');
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error('Failed to fetch remittance');
  return res.json();
}

export default function RemittanceDetailPage({ params }) {
  return <Suspense fallback={<p>Loading remittance...</p>}><RemittanceDetails params={params} /></Suspense>;
}

async function RemittanceDetails({ params }) {
  // In Next.js 15+, params is a Promise, so we await it
  const { id } = await params;
  const remittance = await getRemittance(id);

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">REMITTANCE TRACKER</p>
          <h1>Remittance Details</h1>
        </div>
        <Link href="/remittances" className="button">
          ← Back to List
        </Link>
      </header>

      <section className="detail-card">
        <div className="detail-row">
          <span className="detail-label">Recipient:</span>
          <span className="detail-value">{remittance.recipient}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Amount:</span>
          <span className="detail-value">${remittance.amount.toFixed(2)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Exchange Rate:</span>
          <span className="detail-value">{remittance.rate}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Date:</span>
          <span className="detail-value">{remittance.date}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Purpose:</span>
          <span className="detail-value">{remittance.purpose}</span>
        </div>
      </section>
    </main>
  );
}