"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { HeartPulse, ShieldCheck, MapPin, BellRing, Search, UserPlus, Droplets, ArrowRight, Quote } from "lucide-react";

export default function Home() {
  const groups=["A+","A-","B+","B-","AB+","AB-","O+","O-"];
  const [stats,setStats]=useState(null);
  useEffect(()=>{fetch(`${process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000/api"}/stats`).then(r=>{if(!r.ok)throw new Error("Stats unavailable");return r.json()}).then(data=>setStats(data.stats)).catch(()=>setStats(null))},[]);
  return (
    <main>
      <section className="hero">
        <div className="hero-glow one"/><div className="hero-glow two"/>
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span/> Life-saving connections, made simple</div>
            <h1>Be Someone&apos;s <em>Lifeline.</em><br/>Donate Blood. Save Lives.</h1>
            <p>Connecting generous blood donors with people in need. Every drop counts, every donor matters.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-large" href="/find-donors"><Search size={19}/> Find Blood</Link>
              <Link className="btn btn-white btn-large" href="/register"><UserPlus size={19}/> Become a Donor</Link>
            </div>
            <div className="trust-row"><div className="avatar-stack"><span>A</span><span>R</span><span>M</span><span>+</span></div><div><strong>A community ready to help</strong><small>Every connection starts with a donor</small></div></div>
          </div>
          <div className="hero-visual"><div className="hero-image-wrap">
            <img src="https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=900&q=85" alt="Healthcare professional preparing to donate blood"/>
            <div className="image-card live-card"><span className="pulse-dot"/><div><small>Verified & available</small><strong>{stats?.availableDonors??"—"} donors</strong></div></div>
            <div className="image-card blood-card"><Droplets size={26}/><div><small>Donors in network</small><strong>{stats?.donors??"—"} profiles</strong></div></div>
          </div></div>
        </div>
      </section>
      <section className="stats-strip"><div className="container stats-grid">
        {[[stats?.donors??"—","Registered Donors"],[stats?.requests??"—","Blood Requests"],[stats?.fulfilledRequests??"—","Fulfilled Requests"],[stats?.citiesCovered??"—","Cities Covered"]].map(([n,l])=><div className="stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}
      </div></section>
      <section className="section"><div className="container">
        <div className="section-heading centered"><div className="eyebrow">WHY BLOODLINK</div><h2>Because every second matters</h2><p>Technology meets compassion to make finding blood faster and safer.</p></div>
        <div className="feature-grid">
          {[["Fast matching","Find potentially compatible donors based on blood group and location.",Search,"rose"],["Verified donors","Donor identities and availability are reviewed before verification.",ShieldCheck,"purple"],["Real-time alerts","Urgent requests instantly reach the right available donors.",BellRing,"cyan"],["Private & secure","Private contact details are shared only with clear donor consent.",MapPin,"orange"]].map(([title,text,Icon,color])=>
            <article className="feature-card" key={title}><div className={`icon-box ${color}`}><Icon/></div><h3>{title}</h3><p>{text}</p><Link href="/about">Learn more <ArrowRight size={16}/></Link></article>)}
        </div>
      </div></section>
      <section className="section blood-section"><div className="container">
        <div className="section-heading"><div className="eyebrow">BLOOD TYPES</div><h2>Find by blood group</h2></div>
        <div className="blood-grid">{groups.map(g=><Link href={`/find-donors?bloodGroup=${encodeURIComponent(g)}`} className="blood-card-ui" key={g}><span>{g}</span><small>Available types</small></Link>)}</div>
      </div></section>
      <section className="section emergency-banner"><div className="container emergency-inner">
        <div className="emergency-icon"><HeartPulse/></div><div><span>NEED BLOOD URGENTLY?</span><h2>Submit an emergency request</h2><p>Hospital professionals must verify donor eligibility and compatibility.</p></div>
        <Link className="btn btn-white btn-large" href="/emergency">Request Blood <ArrowRight size={18}/></Link>
      </div></section>
      <section className="section story-section"><div className="container story-grid">
        <div className="story-image"><img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85" alt="Healthcare volunteer helping a patient"/></div>
        <div className="story-copy"><div className="eyebrow">DONOR AWARENESS</div><h2>A community that shows up</h2><blockquote><Quote size={28}/> Your willingness to donate can be the connection a patient and their family are hoping to find.</blockquote><strong>Every drop connects a life.</strong></div>
      </div></section>
      <footer><div className="container footer-grid">
        <div><div className="brand footer-brand"><span className="brand-mark"><Droplets size={22}/></span><span>BLOOD<span>LINK</span></span></div><p>Every drop connects a life.</p></div>
        <div><h4>Explore</h4><Link href="/about">About us</Link><Link href="/find-donors">Find donors</Link><Link href="/emergency">Emergency request</Link><Link href="/faq">FAQ</Link><Link href="/contact">Contact us</Link></div>
        <div><h4>Account</h4><Link href="/register">Become a donor</Link><Link href="/login">Log in</Link><Link href="/dashboard">Dashboard</Link></div>
        <div><h4>Support</h4><a href="mailto:care@bloodlink.org">care@bloodlink.org</a><a href="tel:+910000000000">+91 00000 00000</a></div>
      </div><div className="container footer-bottom">© 2026 BloodLink. Built to save lives.</div></footer>
    </main>
  );
}
