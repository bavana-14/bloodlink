import { Suspense } from "react";
import LoginForm from "@/src/components/LoginForm";
export default function LoginPage({searchParams}) {
  return <Suspense fallback={<main className="page-section">Loading sign-in…</main>}><LoginPageContent searchParams={searchParams}/></Suspense>;
}
async function LoginPageContent({searchParams}) {
  const params=await searchParams;
  return <LoginForm registered={params?.registered==="1"}/>;
}
