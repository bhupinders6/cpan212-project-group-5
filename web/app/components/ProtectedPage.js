import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function ProtectedPage({ children }) {
  const token = (await cookies()).get("client_session")?.value;
  if (!token) redirect("/clients/login");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  const response = await fetch(`${apiUrl}/api/clients/me`, {
    headers: { Cookie: `client_session=${token}` },
    cache: "no-store",
  });
  if (response.status === 401) redirect("/clients/login");
  if (!response.ok) throw new Error("Could not verify your login.");

  return children;
}
