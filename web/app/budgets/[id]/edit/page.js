'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { clientFetch } from '../../../components/clientFetch';

function extractFieldErrors(result) {
  const errors = {};
  if (!Array.isArray(result?.details)) return errors;

  for (const item of result.details) {
    const key = Array.isArray(item.path) ? item.path.join('.') : item.field;
    if (key && !errors[key]) {
      errors[key] = item.message;
    }
  }
  return errors;
}

export default function EditBudgetPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;

  const [currency, setCurrency] = useState('');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // to get the budget details
  useEffect(() => {
    if (!id) return;

    clientFetch(`/api/budgets/${id}`, {}, router)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load budget data');
        return response.json();
      })
      .then((data) => {
        setCurrency(data.currency || 'CAD');
        setMonthlyLimit(data.monthlyLimit ?? '');
        setMonth(data.month || '');
        setYear(data.year || '');
      })
      .catch(() => {
        setError('Could not load budget data');
      });
  }, [id, router]);

  // to save the changes
  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setError('');
    setFieldErrors({});

    const budget = {
      currency: currency,
      monthlyLimit: Number(monthlyLimit),
      month: month,
      year: Number(year)
    };

    try {
      const response = await clientFetch(`/api/budgets/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(budget)
      }, router);

      if (response.ok) {
        router.push('/budgets');
        router.refresh();
      } else {
        const data = await response.json();
        setFieldErrors(extractFieldErrors(data));
        setError(data.message || 'Update failed');
        setLoading(false);
      }

    } catch (error) {
      setError('Could not connect to the server');
      setLoading(false);
    }
  }

  return (
    <div>
      <h2>Edit Budget</h2>

      <p>
        <Link href="/budgets">Back to Budgets List</Link>
      </p>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form onSubmit={handleSubmit}>

        <div>
          <label>Currency:</label>
          <input
            type="text"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            required
          />
          {fieldErrors.currency && <p style={{ color: 'red' }}>{fieldErrors.currency}</p>}
        </div>

        <div>
          <label>Monthly Limit:</label>
          <input
            type="number"
            value={monthlyLimit}
            onChange={(e) => setMonthlyLimit(e.target.value)}
            required
          />
          {fieldErrors.monthlyLimit && <p style={{ color: 'red' }}>{fieldErrors.monthlyLimit}</p>}
        </div>

        <div>
          <label>Month:</label>
          <input
            type="text"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            required
          />
          {fieldErrors.month && <p style={{ color: 'red' }}>{fieldErrors.month}</p>}
        </div>

        <div>
          <label>Year:</label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            required
          />
          {fieldErrors.year && <p style={{ color: 'red' }}>{fieldErrors.year}</p>}
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Updating...' : 'Update Budget'}
        </button>

      </form>
    </div>
  );
}