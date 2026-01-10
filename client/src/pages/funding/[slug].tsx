import { useRoute, Redirect } from "wouter";
import { FundingLandingPage } from "@/components/FundingLandingPage";
import { getFundingBySlug } from "@/data/fundingTypes";

export default function FundingTypePage() {
  const [, params] = useRoute("/funding/:slug");
  const slug = params?.slug;
  
  if (!slug) {
    return <Redirect to="/funding" />;
  }
  
  const funding = getFundingBySlug(slug);
  
  if (!funding) {
    return <Redirect to="/funding" />;
  }
  
  return <FundingLandingPage funding={funding} />;
}
