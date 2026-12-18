import AuthGate from "@/src/components/AuthGate";
import ProfileEditor from "@/src/components/ProfileEditor";
export default function EditProfile(){return <AuthGate><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>ACCOUNT</div><h1>Edit profile</h1></section><section className="page-section"><ProfileEditor/></section></main></AuthGate>}
