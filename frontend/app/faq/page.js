"use client";
const questions=[
 ["How does BloodLink find donors?","We search donor profiles by blood group and location and notify available, verified donors. Matches are only for outreach."],
 ["Does a match mean the donor is medically compatible?","No. Hospital professionals must verify blood compatibility, donor eligibility and all medical requirements."],
 ["Is my contact information public?","No. Donor contact details are only returned when the donor has given contact-sharing consent."],
 ["How do I update my availability?","Sign in with a donor account, open the donor dashboard and use the availability control."],
 ["Are the listed sample donors real people?","No. Seeded sample profiles are fictional demonstration records and are labeled DEMO DATA."]
];
export default function FAQ(){return <main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>HELP CENTER</div><h1>Frequently asked questions</h1></section><section className="page-section"><div className="container faq-list">{questions.map(([question,answer])=><details className="faq-item" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section></main>}
