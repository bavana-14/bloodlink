"use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/src/services/api";
import { dashboardPath } from "@/src/utils/auth";

export default function AuthGate({ children, roles }) {
  const router=useRouter();
  const [allowed,setAllowed]=useState(false);
  const roleKey=roles?.join("|")||"";
  useEffect(()=>{
    let active=true;
    api.get("/auth/me").then(({data})=>{
      if(!active)return;
      if(roleKey&&!roleKey.split("|").includes(data.user.role)){router.replace(dashboardPath(data.user.role));return;}
      setAllowed(true);
    }).catch(()=>{if(active)router.replace("/login");});
    return ()=>{active=false;};
  },[roleKey,router]);
  if(!allowed)return <main className="page-section"><div className="container"><p>Checking your account…</p></div></main>;
  return children;
}
