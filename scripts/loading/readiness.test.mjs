import test from "node:test";
import assert from "node:assert/strict";
import { pageCanReveal } from "../../src/lib/loading/readiness.ts";
const staticPage = {consent:null,consentState:"unset",hydrating:false,fontsReady:true,imagesReady:true,tariffsBusy:false,pendingVisuals:false,mapStatus:"consent-required"};

test("first visit waits for cookie resolution and never requires the external map", () => {
  assert.equal(pageCanReveal({...staticPage,consentState:"pending"}),false);
  assert.equal(pageCanReveal(staticPage),true);
});
test("saved acceptance does not reveal SSR preview or an initializing interactive map", () => {
  const page={...staticPage,consent:"accepted",consentState:"accepted"};
  for(const mapStatus of ["consent-pending","consent-required","loading"]) assert.equal(pageCanReveal({...page,mapStatus}),false);
  assert.equal(pageCanReveal({...page,mapStatus:"ready"}),true);
});
test("a resolved map error permits the usable page with retry controls", () => {
  assert.equal(pageCanReveal({...staticPage,consent:"accepted",consentState:"accepted",mapStatus:"error"}),true);
});
test("refusal and changes made in another tab must be applied before reveal", () => {
  assert.equal(pageCanReveal({...staticPage,consent:"rejected",consentState:"accepted"}),false);
  assert.equal(pageCanReveal({...staticPage,consent:"rejected",consentState:"rejected",mapStatus:"ready"}),false);
  assert.equal(pageCanReveal({...staticPage,consent:"rejected",consentState:"rejected"}),true);
});
test("hydration, fonts, images, tariffs and the first visual frame are independent requirements", () => {
  for(const blocked of [{hydrating:true},{fontsReady:false},{imagesReady:false},{tariffsBusy:true},{pendingVisuals:true}]) assert.equal(pageCanReveal({...staticPage,...blocked}),false);
});
test("pages without a map can finish after hydration and cookie checks", () => {
  assert.equal(pageCanReveal({...staticPage,mapStatus:undefined}),true);
  assert.equal(pageCanReveal({...staticPage,mapStatus:undefined,consentState:"pending"}),false);
});
