"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { clientFetch } from "../../../components/clientFetch"; // ✅ FIXED: 3 levels, not 4

export default function EditRemittancePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;

  const [formData, setFormData] = useState({
    recipient: "",
    amount: "",
    rate: "",
    date: "",
    purpose: ""
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchRemittance() {
      try {
        const res = await clientFetch(`/api/remittances/${id}`, { cache: "no-store" }, router);
        if (res.ok) {
          const data = await res.json();
          setFormData({
            recipient: data.recipient || "",
            amount: data.amount || "",
            rate: data.rate || "",
            date: data.date || "",
            purpose: data.purpose || ""
          });
        } else {
          setError("Remittance not found.");
        }
      } catch (err) {
        setError("Failed to load remittance.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchRemittance();
  }, [id, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setIsSaving(true);
    setError("");

    const data = {
      recipient: formData.recipient,
      amount: Number(formData.amount),
      rate: Number(formData.rate),
      date: formData.date,
      purpose: formData.purpose,
    };

    try {
      const res = await clientFetch(`/api/remittances/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }, router);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to update");
      }
      router.push("/remittances");
    } catch (err) {
      setError(err.message);
      setIsSaving(false);
    }
  }

  if (isLoading) return <main className="page-shell"><p>Loading...</p></main>;
  if (error) return <main className="page-shell"><p className="notice">{error}</p></main>;

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">REMITTANCE TRACKER</p>
          <h1>Edit Remittance</h1>
        </div>
        <Link href="/remittances" className="button">← Cancel</Link>
      </header>

      {error && <div className="notice" style={{ color: "red", marginBottom: "1rem" }}>{error}</div>}

      <form onSubmit={handleSubmit} className="detail-card" style={{ maxWidth: "500px" }}>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Recipient Name</label>
          <input type="text" value={formData.recipient} onChange={(e) => setFormData({...formData, recipient: e.target.value})} className="input-field" style={{ width: "100%", padding: "0.5rem" }} required />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Amount (CAD)</label>
          <input type="number" step="0.01" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} className="input-field" style={{ width: "100%", padding: "0.5rem" }} required />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Exchange Rate</label>
          <input type="number" step="0.001" value={formData.rate} onChange={(e) => setFormData({...formData, rate: e.target.value})} className="input-field" style={{ width: "100%", padding: "0.5rem" }} required />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Date</label>
          <input type="date" value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})} className="input-field" style={{ width: "100%", padding: "0.5rem" }} required />
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Purpose</label>
          <input type="text" value={formData.purpose} onChange={(e) => setFormData({...formData, purpose: e.target.value})} className="input-field" style={{ width: "100%", padding: "0.5rem" }} required />
        </div>
        <button type="submit" disabled={isSaving} className="button button-primary" style={{ width: "100%" }}>
          {isSaving ? "Saving..." : "Update Remittance"}
        </button>
      </form>
    </main>
  );
}