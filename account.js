import { auth } from "./js/firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getUserProfile, updateUserProfile } from "./js/profile.js";

const $ = (id) => document.getElementById(id);
const form = $("profileForm");
const message = $("profileMessage");
const logoutBtn = $("logoutBtn");
let currentUser = null;

function showMessage(text, success = false) {
  message.textContent = text;
  message.className = `feedback${success ? " success" : ""}`;
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (!user) {
    location.replace(`login.html?redirect=${encodeURIComponent("account.html")}`);
    return;
  }
  $("userLabel").textContent = user.email || "PLAYSPOT member";
  logoutBtn.hidden = false;
  try {
    const profile = await getUserProfile();
    const name = profile.fullName || "PLAYSPOT Member";
    $("profileName").textContent = name;
    $("profileEmail").textContent = user.email || "";
    $("avatarInitial").textContent = name.trim().charAt(0).toUpperCase() || "P";
    $("fullName").value = profile.fullName || "";
    $("email").value = user.email || profile.email || "";
    $("phoneNumber").value = profile.phoneNumber || "";
    $("role").textContent = (profile.role || "user").replace(/^./, c => c.toUpperCase());
    $("profileRole").textContent = `${profile.role || "user"} ACCOUNT`.toUpperCase();
    $("profileLoading").hidden = true;
    form.hidden = false;
  } catch (error) {
    console.error(error);
    $("profileLoading").textContent = error.message || "Could not load your profile.";
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  const button = $("saveProfileBtn");
  button.disabled = true;
  button.innerHTML = "Saving…";
  showMessage("Saving your changes…");
  try {
    const updated = await updateUserProfile({
      fullName: $("fullName").value,
      phoneNumber: $("phoneNumber").value
    });
    $("profileName").textContent = updated.fullName;
    $("avatarInitial").textContent = updated.fullName.trim().charAt(0).toUpperCase();
    showMessage("Your profile has been updated successfully.", true);
  } catch (error) {
    console.error(error);
    showMessage(error.message || "Could not update your profile.");
  } finally {
    button.disabled = false;
    button.innerHTML = 'Save changes <span>→</span>';
  }
});

logoutBtn.addEventListener("click", async () => {
  logoutBtn.disabled = true;
  logoutBtn.textContent = "Logging out…";
  try {
    await signOut(auth);
    location.replace("login.html");
  } catch (error) {
    console.error(error);
    logoutBtn.disabled = false;
    logoutBtn.textContent = "Log out";
    showMessage("Could not log out. Please try again.");
  }
});
