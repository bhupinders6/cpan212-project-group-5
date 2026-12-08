import { Suspense } from "react";
import ProtectedPage from "../components/ProtectedPage";

export default function BudgetsLayout({ children }) {
  return <Suspense fallback={<p>Checking login...</p>}><ProtectedPage>{children}</ProtectedPage></Suspense>;
}
