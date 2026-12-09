    'use client';

    import { useState } from 'react';
    import { useRouter } from 'next/navigation';
    import Link from 'next/link';
    import { clientFetch } from '../../components/clientFetch';

    function extractFieldErrors(result){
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

    export default function NewBudgetPage() {
      const router = useRouter();

      const [currency, setCurrency] = useState('CAD');
      const [monthlyLimit, setMonthlyLimit] = useState('');
      const [month, setMonth] = useState('');
      const [year, setYear] = useState('2026');

      const [error, setError] = useState('');
      const [fieldErrors, setFieldErrors] = useState({});
      const [loading, setLoading] = useState(false);

      async function handleSubmit(e) {
        e.preventDefault();
          
        setError('');
        setFieldErrors({});
        setLoading(true);

        const budget = {
          currency: currency,
          monthlyLimit: Number(monthlyLimit),
          month: month,
          year: Number(year)
        };

        try {
          const response = await clientFetch('/api/budgets', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(budget)
          }, router);

          if (response.ok) {
            router.push('/budgets');
            router.refresh();
          } else {
            const result = await response.json();
            setFieldErrors(extractFieldErrors(result));
            setError(result.message || 'Something went wrong.');
            setLoading(false);
          }

        } catch (error) {
          setError('Unable to connect to the server.');
          setLoading(false);
        }
      }

      return (
        <div>
          <h2>Add a new Budget</h2>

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
                placeholder="e.g. November"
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
              {loading ? 'Saving...' : 'Create Budget'}
            </button>

          </form>
        </div>
      );
    }