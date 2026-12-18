"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye,EyeOff } from "lucide-react";
import { register } from "@/src/services/authService";

export default function Register(){
  const router=useRouter();
  const [form,setForm]=useState({name:"",email:"",phone:"",password:"",confirm:"",city:"",district:"",state:"",role:"requester"});
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [showPassword,setShowPassword]=useState(false);
  const submit=async event=>{
    event.preventDefault();setError("");setMessage("");
    if(form.password!==form.confirm){setError("Passwords do not match.");return;}
    if(form.password.length<8){setError("Password must be at least 8 characters.");return;}
    setBusy(true);
    try{
      await register({name:form.name,email:form.email,phone:form.phone,password:form.password,city:form.city,district:form.district,state:form.state,role:form.role});
      setMessage("Account created successfully. Please log in.");
      router.push("/login?registered=1");
    }catch(err){setError(err.response?.data?.message||"Registration failed.");}
    finally{setBusy(false);}
  };
  return <main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>JOIN BLOODLINK</div><h1>Create your account</h1><p>Become part of a life-saving community.</p></section><section className="page-section"><form className="form-shell auth-shell" onSubmit={submit}>
    {error&&<div className="message error" role="alert">{error}</div>}{message&&<div className="message success" role="status">{message}</div>}
    <div className="form-grid">
      {[["name","Full name","text"],["email","Email","email"],["phone","Phone number","tel"],["city","City","text"],["district","District","text"],["state","State","text"]].map(([key,label,type])=><div className="field" key={key}><label htmlFor={key}>{label}</label><input id={key} required type={type} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></div>)}
      <div className="field"><label htmlFor="password">Password</label><div className="password-input"><input id="password" required minLength={8} type={showPassword?"text":"password"} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
      <div className="field"><label htmlFor="confirm">Confirm password</label><input id="confirm" required type={showPassword?"text":"password"} value={form.confirm} onChange={e=>setForm({...form,confirm:e.target.value})}/></div>
      <div className="field full"><label htmlFor="role">Account type</label><select id="role" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="requester">Requester</option><option value="donor">Donor</option><option value="both">Both</option></select></div>
    </div>
    <button disabled={busy} className="btn btn-primary form-submit">{busy?"Creating account…":"Create account"}</button>
    <p style={{textAlign:"center",fontSize:13}}>Already have an account? <Link href="/login" style={{color:"var(--primary)",fontWeight:700}}>Log in</Link></p>
  </form></section></main>;
}
