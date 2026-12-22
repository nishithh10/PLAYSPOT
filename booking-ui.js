import { auth } from "./js/firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getActiveFacilities } from "./js/facilities.js";
import { createBooking } from "./js/booking.js";

const $ = (id) => document.getElementById(id);
const facilitySelect = $("facility"), dateInput = $("date"), startSelect = $("startTime"), endSelect = $("endTime");
let facilities = [], currentUser = null;
const params = new URLSearchParams(location.search);
const today = new Date();
const localDate = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
dateInput.min = localDate; dateInput.value = localDate;
const icons = {football:"⚽", soccer:"⚽", cricket:"🏏", badminton:"🏸", basketball:"🏀", tennis:"🎾", volleyball:"🏐"};
function say(text, ok=false){ $("feedback").textContent=text; $("feedback").className=`feedback${ok?" success":""}`; }
function makeOption(value,label){const o=document.createElement("option");o.value=value;o.textContent=label;return o;}
function loadStartTimes(){startSelect.replaceChildren(makeOption("","Choose start time"));for(let h=6;h<=22;h++){const t=String(h).padStart(2,"0")+":00";startSelect.append(makeOption(t,new Date(2000,0,1,h).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})));}}
function loadEndTimes(){const start=startSelect.value;endSelect.replaceChildren(makeOption("",start?"Choose end time":"Choose start time first"));if(!start){updateSummary();return;}const h=Number(start.slice(0,2));for(let n=h+1;n<=Math.min(h+3,23);n++){const t=String(n).padStart(2,"0")+":00";endSelect.append(makeOption(t,new Date(2000,0,1,n).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})));}updateSummary();}
function selectedFacility(){return facilities.find(f=>f.id===facilitySelect.value);}
function updateFacility(){const f=selectedFacility();$("facilityPreview").classList.toggle("hidden",!f);if(f){$("facilityName").textContent=f.name;$("facilityMeta").textContent=[f.sport,f.location].filter(Boolean).join(" · ");$("facilityPrice").innerHTML=`₹${Number(f.pricePerHour).toLocaleString("en-IN")} <small>/ hour</small>`;const key=(f.sport||"").toLowerCase();$("sportIcon").textContent=Object.entries(icons).find(([k])=>key.includes(k))?.[1]||"🏟️";}updateSummary();}
function updateSummary(){const f=selectedFacility(),a=startSelect.value,b=endSelect.value,d=a&&b?Number(b.slice(0,2))-Number(a.slice(0,2)):0;$("duration").textContent=d?`${d} hour${d>1?"s":""}`:"—";$("rate").textContent=f?`₹${Number(f.pricePerHour).toLocaleString("en-IN")}`:"—";$("total").textContent=f&&d?`₹${(Number(f.pricePerHour)*d).toLocaleString("en-IN")}`:"—";}
async function loadFacilities(){try{facilities=await getActiveFacilities();facilitySelect.replaceChildren(makeOption("","Choose a sports facility"));facilities.sort((a,b)=>(a.name||"").localeCompare(b.name||""));for(const f of facilities)facilitySelect.append(makeOption(f.id,`${f.name} · ${f.sport||"Sports"}`));const requested=params.get("facilityId");if(requested&&facilities.some(f=>f.id===requested))facilitySelect.value=requested;else if(params.get("facility")){const match=facilities.find(f=>f.name.toLowerCase()===params.get("facility").toLowerCase());if(match)facilitySelect.value=match.id;}updateFacility();if(!facilities.length)say("No active facilities are available right now.");}catch(e){console.error(e);say(`Could not load facilities: ${e.message}`);}}
facilitySelect.addEventListener("change",updateFacility);startSelect.addEventListener("change",loadEndTimes);endSelect.addEventListener("change",updateSummary);loadStartTimes();
onAuthStateChanged(auth,async user=>{currentUser=user;$("userLabel").textContent=user?(user.displayName||user.email):"Not signed in";$("loginLink").textContent=user?"Account":"Login";$("loginLink").href=user?"account.html":"login.html";$("logoutBtn").hidden=!user;$("accountNote").innerHTML=user?`Signed in as <strong>${user.email}</strong>. <a href="my-bookings.html">View bookings →</a>`:`Sign in to reserve your slot. <a href="login.html">Go to login →</a>`;await loadFacilities();});
$("confirmBtn").addEventListener("click",async()=>{if(!currentUser){say("Please log in before making a booking.");location.href=`login.html?redirect=${encodeURIComponent("booking.html"+location.search)}`;return;}const facilityId=facilitySelect.value,date=dateInput.value,startTime=startSelect.value,endTime=endSelect.value;if(!facilityId||!date||!startTime||!endTime){say("Please choose a facility, date, start time and end time.");return;}const btn=$("confirmBtn");btn.disabled=true;btn.innerHTML="Confirming booking…";say("Checking availability and confirming your slot…");try{const id=await createBooking({facilityId,date,startTime,endTime});say(`Booking request created successfully! Reference: ${id}. Check My Bookings for its status.`,true);location.href="my-bookings.html?newBooking="+encodeURIComponent(id);}catch(e){console.error(e);say(e.message||"Booking could not be completed. Please try another slot.");}finally{btn.disabled=false;btn.innerHTML='Confirm booking <span>→</span>';}});

const logoutButton = $("logoutBtn");
logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true; logoutButton.textContent = "Logging out…";
  try { await signOut(auth); location.replace("login.html"); }
  catch (error) { console.error(error); logoutButton.disabled = false; logoutButton.textContent = "Log out"; say("Could not log out. Please try again."); }
});
