import {siteCapabilitySources} from './site-modules/provenance'

export type Field = { id: string; label: string; required: boolean; choices?: readonly string[]; transient?: boolean; when?: { field: string; value: string } }
export type LeafRecipe = { id: string; purpose: string; inputs: readonly string[]; outputs: readonly string[]; adapter: string; evidence: 'declared'|'demo-unconnected'|'unavailable'; permission: string }
export type CapabilityRecipe = {
  id: string; version: number; scope: 'studio-owner'|'generated-preview'
  source: readonly string[]; dependsOn: readonly string[]
  parameters: readonly Field[]; runtimeInputs: readonly Field[]
  leaves: readonly LeafRecipe[]; productionBlockers: readonly string[]
}
export const recipeKey = (recipe: Pick<CapabilityRecipe,'id'|'version'>) => `${recipe.id}@${recipe.version}`
const f = (id:string,label:string,required=true,choices?:readonly string[]):Field => ({id,label,required,...(choices?{choices}:{})})
const l = (id:string,purpose:string,inputs:string[],outputs:string[],adapter:string,evidence:LeafRecipe['evidence'],permission:string):LeafRecipe =>
  ({id,purpose,inputs,outputs,adapter,evidence,permission})

/** Real source-side declarations. Planned customer integrations are logical names, never invented URLs. */
const definitions: CapabilityRecipe[] = [
  {
    id:'site-shell',version:1,scope:'generated-preview',source:siteCapabilitySources['site-shell'],
    dependsOn:[],parameters:[],runtimeInputs:[],
    leaves:[l('shell','Canonical shared brand, navigation, page and footer render',['version.site'],['preview markup'],'local documentFor','declared','project owner')],
    productionBlockers:['Responsive and release receipts must be verified independently.'],
  },
  {
    id:'auth',version:1,scope:'studio-owner',source:['src/firebase.ts:signInWithGoogle/signInWithGithub/signInWithEmail/signUpWithEmail/resetPassword/sendVerificationEmail/reloadCurrentUser','src/components/AuthModal.tsx:AuthModal','src/components/authModal/createGuestAuthActions.ts:createGuestAuthActions','src/components/authModal/createManagedAccountActions.ts:createManagedAccountActions'],
    dependsOn:[],parameters:[f('provider','Owner sign-in method',true,['google','github','email'])],
    runtimeInputs:[{...f('email','Account email'),transient:true,when:{field:'provider',value:'email'}},{...f('password','Account password'),transient:true,when:{field:'provider',value:'email'}},{...f('displayName','Optional account display name',false),transient:true,when:{field:'provider',value:'email'}}],
    leaves:[
      l('sign-in','Owner authentication',['provider','transient credentials if applicable'],['Firebase UserCredential'],'Firebase Auth SDK; signInWithPopup/signInWithEmailAndPassword','declared','owner controls sign-in; credentials never persisted here'),
      l('verify-session','Account verification',['authenticated user'],['verification state'],'Firebase Auth SDK; reload/sendEmailVerification','declared','authenticated owner')],
    productionBlockers:['No real account, deployed rules, session authorization or provider grant verified by this registry. Not customer-site authentication.'],
  },
  {
    id:'database',version:1,scope:'studio-owner',source:['src/cloudProjects.ts:syncUserProfile/saveCloudProject/loadCloudProjects','firestore.rules'],
    dependsOn:['auth@1'],parameters:[f('scope','Database scope',true,['studio-projects'])],
    runtimeInputs:[{...f('ownerSession','Verified owner session'),transient:true}, {...f('projectRevision','Exact project revision'),transient:true}],
    leaves:[
      l('project-state','Persist owner project',['authenticated owner','projectId','siteState'],['save acknowledgement'],'Firestore SDK; projects/{projectId}','declared','owner-scoped project write'),
      l('version-state','Persist revision',['owner','projectId','versionId','siteState'],['saved revision'],'Firestore SDK; projects/{projectId}/versions/{versionId}','declared','owner-scoped revision write'),
      l('messages','Persist owner chat',['owner','projectId','messageId'],['message acknowledgement'],'Firestore SDK; projects/{projectId}/messages/{messageId}','declared','owner-private chat; no public release'),
      l('owner-profile','Owner settings',['authenticated owner'],['profile acknowledgement'],'Firestore SDK; users/{uid}','declared','owner only')],
    productionBlockers:['No deployed Firestore permissions, transaction, owner readback or customer database adapter verified by this registry.'],
  },
  {
    id:'store',version:1,scope:'generated-preview',source:siteCapabilitySources['store'],
    dependsOn:['site-shell@1'],parameters:[f('name','Store display name'),f('slug','Store route'),f('data','Explicit inventory, currency, checkout mode and shipping content')],
    runtimeInputs:[{...f('productId','Choose an available product'),transient:true},{...f('quantity','Quantity'),transient:true},{...f('customerContact','Contact for selected checkout method'),transient:true}],
    leaves:[
      l('category-filter','Filter catalog',['category','catalog'],['visible products'],'local preview module hook','demo-unconnected','public preview only'),
      l('product-detail-view','Product view',['productId','catalog'],['product details'],'local preview module hook','demo-unconnected','public preview only'),
      l('cart-state','Local cart UI',['productId','quantity'],['local cart state'],'local preview module hook','demo-unconnected','visitor session only'),
      l('checkout-validation','Checkout UI',['selected items','contact'],['demo validation state'],'local preview module hook','demo-unconnected','no order or payment'),
      l('order-settlement','Required production fulfillment adapter',['verified order','consent'],['authoritative receipt'],'logical:merchant-order-adapter (not installed)','unavailable','merchant authorization / visitor consent; no payment details stored')],
    productionBlockers:['Merchant inventory/database adapter, real order/checkout/settlement and receipt verification unavailable. Studio database is not the merchant database.'],
  },
  {
    id:'booking',version:1,scope:'generated-preview',source:siteCapabilitySources['booking'],
    dependsOn:['site-shell@1'],parameters:[f('name','Booking display name'),f('slug','Booking route'),f('data','Explicit services, timezone and offered time slots')],
    runtimeInputs:[{...f('serviceId','Choose a service'),transient:true},{...f('timeSlot','Choose a date and time'),transient:true},{...f('customerContact','Booking contact'),transient:true}],
    leaves:[
      l('service-selection','Select service',['services','serviceId'],['selected service'],'local preview module hook','demo-unconnected','public preview only'),
      l('slot-selection','Select time slot',['timeSlots','timezone'],['selected slot'],'local preview module hook','demo-unconnected','not authoritative availability'),
      l('booking-validation','Check UI fields',['selected service','slot','contact'],['demo validation'],'local preview module hook','demo-unconnected','visitor consent'),
      l('confirmation-state','Preview confirmation',['demo selection'],['demo UI state'],'local preview module hook','demo-unconnected','no real reservation'),
      l('reservation-adapter','Required production reservation adapter',['authoritative availability','approved visitor action'],['verified booking receipt'],'logical:merchant-reservation-adapter (not installed)','unavailable','merchant authorization and visitor consent')],
    productionBlockers:['Calendar/availability, merchant record storage and reservation confirmation endpoint unavailable.'],
  },
  {
    id:'contact',version:1,scope:'generated-preview',source:siteCapabilitySources['contact'],
    dependsOn:['site-shell@1'],parameters:[f('method','Public contact action',true,['footer-anchor','email','phone','form']),{...f('destination','Verified public email or phone'),when:{field:'method',value:'email'}},{...f('phone','Verified public phone'),when:{field:'method',value:'phone'}},{...f('formRecipient','Verified contact form recipient'),when:{field:'method',value:'form'}}],
    runtimeInputs:[{...f('message','Contact message'),transient:true,when:{field:'method',value:'form'}},{...f('replyContact','Reply contact'),transient:true,when:{field:'method',value:'form'}}],
    leaves:[
      l('contact-anchor','Shared footer/contact anchor',['version.site','link override if chosen'],['local navigation target'],'local documentFor #contact','declared','public site anchor'),
      l('contact-delivery','Required submission adapter',['explicit recipient','visitor consent'],['delivery receipt'],'logical:contact-delivery-adapter (not installed)','unavailable','no external delivery or visitor information stored')],
    productionBlockers:['No real contact form delivery, recipient validation or contact record storage implemented; footer anchor is not a connection.'],
  },
]

function freezeDeep<T>(x:T):T { if(x && typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const value of Object.values(x))freezeDeep(value)} return x }
export const CAPABILITY_RECIPES: readonly CapabilityRecipe[] = freezeDeep(definitions)
