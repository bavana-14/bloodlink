import { api } from "./api";
export const searchDonors=params=>api.get("/donors/search",{params});
export const registerDonor=payload=>api.post("/donors/register",payload);
export const getDonors=params=>api.get("/donors",{params});
