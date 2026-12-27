import { supabase } from "./supabase.js";

/* DEVIL AI STUDY */

const $ = (id) => document.getElementById(id);

let selectedImageBase64 = null;
let selectedImageMime = null;
let currentSession = null;

const loginScreen = $("loginScreen");
const app = $("app");

/* LOGIN */

$("googleLoginBtn").addEventListener("click", async () => {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) throw error;
  } catch (error) {
    alert("Google Login সমস্যা: " + error.message);
  }
});

/* AUTH STATE */

supabase.auth.onAuthStateChange(async (event, session) => {
  currentSession = session;

  if (session?.user) {
    loginScreen.classList.add("hidden");
    app.classList.remove("hidden");
    loadProfile(session.user);
  } else {
    app.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  }
});

async function loadProfile(user) {
  const name = user.user_metadata?.full_name || "DEVIL USER";
  const email = user.email || "";
  const avatar = user.user_metadata?.avatar_url || "https://placehold.co/100x100";

  $("profileName").textContent = name;
  $("profileEmail").textContent = email;
  $("detailName").textContent = name;
  $("detailEmail").textContent = email;
  $("topAvatar").src = avatar;
  $("profileAvatar").src = avatar;
}

/* LOGOUT */

$("logoutBtn").addEventListener("click", async () => {
  if (!confirm("আপনি কি লগআউট করতে চান?")) return;

  const { error } = await supabase.auth.signOut();
  if (error) alert(error.message);
});

/* NAVIGATION */

function openPage(pageName) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.remove("active");
  });

  const page = $(pageName);
  if (!page) return;

  page.classList.add("active");

  const nav = document.querySelector(`[data-page="${pageName}"]`);
  if (nav) nav.classList.add("active");

  $("pageTitle").textContent =
    nav?.textContent.trim() || pageName;

  $("sidebar").classList.remove("open");
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.open);
  });
});

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

/* AI REQUEST */

async function callAI(action, payload = {}) {
  if (!currentSession) {
    throw new Error("প্রথমে Google Login করুন।");
  }

  const { data: { session }, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error("আপনার লগইন সেশন পাওয়া যায়নি।");
  }

  const response = await fetch(
    `${window.SUPABASE_URL}/functions/v1/ai-study-proxy`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`,
        "apikey": window.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        action,
        ...payload
      })
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || result.error || "AI Request Failed");
  }

  return result;
}

function getReply(result) {
  return result.reply || result.text ||
    result.answer || result.message ||
    "কোনো উত্তর পাওয়া যায়নি।";
}

/* CHAT */

function addMessage(text, type) {
  const message = document.createElement("div");
  message.className = type === "user" ? "user-message" : "ai-message";
  message.textContent = text;

  $("chatMessages").appendChild(message);
  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

async function sendChat() {
  const prompt = $("chatInput").value.trim();

  if (!prompt && !selectedImageBase64) return;

  if (prompt) addMessage(prompt, "user");

  $("chatInput").value = "";
  $("sendBtn").disabled = true;

  try {
    let result;

    if (selectedImageBase64) {
      result = await callAI("scan", {
        prompt: prompt || "এই ছবিটি বিশ্লেষণ করুন এবং বাংলায় বুঝিয়ে বলুন।",
        image: selectedImageBase64,
        mimeType: selectedImageMime
      });

      selectedImageBase64 = null;
      selectedImageMime = null;
      $("selectedImage").innerHTML = "";
      $("selectedImage").classList.add("hidden");
    } else {
      result = await callAI("chat", { prompt });
    }

    const answer = getReply(result);
    addMessage(answer, "ai");

    updateUsage("questions");
  } catch (error) {
    addMessage("সমস্যা: " + error.message, "ai");
  } finally {
    $("sendBtn").disabled = false;
  }
}

$("sendBtn").addEventListener("click", sendChat);

$("chatInput").addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendChat();
  }
});

$("clearChatBtn").addEventListener("click", () => {
  $("chatMessages").innerHTML =
    '<div class="ai-message">চ্যাট পরিষ্কার করা হয়েছে। নতুন প্রশ্ন করুন!</div>';
});

/* VOICE INPUT */

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

$("voiceBtn").addEventListener("click", () => {
  if (!SpeechRecognition) {
    alert("আপনার ব্রাউজারে Voice Input সাপোর্ট নেই।");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "bn-BD";
  recognition.interimResults = false;

  recognition.onresult = event => {
    $("chatInput").value =
      event.results[0][0].transcript;
  };

  recognition.onerror = () => {
    alert("মাইক্রোফোন ব্যবহার করা যায়নি।");
  };

  recognition.start();
});

/* VOICE OUTPUT */

$("chatMessages").addEventListener("dblclick", event => {
  const text = event.target.textContent;

  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "bn-BD";
  window.speechSynthesis.speak(speech);
});

/* IMAGE UPLOAD */

$("imageBtn").addEventListener("click", () => {
  $("imageInput").click();
});

$("imageInput").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  const allowed = ["image/jpeg", "image/png", "image/webp"];

  if (!allowed.includes(file.type)) {
    alert("শুধু JPG, PNG অথবা WEBP ছবি দিন।");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।");
    event.target.value = "";
    return;
  }

  selectedImageMime = file.type;

  const reader = new FileReader();

  reader.onload = () => {
    const dataUrl = reader.result;
    selectedImageBase64 = dataUrl.split(",")[1];

    $("imagePreview").innerHTML =
      `<img src="${dataUrl}" alt="Uploaded image">`;

    $("selectedImage").innerHTML =
      `<img src="${dataUrl}" alt="Selected image">`;

    $("selectedImage").classList.remove("hidden");
  };

  reader.readAsDataURL(file);
});

/* IMAGE SCAN */

$("scanImageBtn").addEventListener("click", async () => {
  if (!selectedImageBase64) {
    alert("প্রথমে একটি ছবি আপলোড করুন।");
    return;
  }

  $("scanResult").textContent = "ছবি বিশ্লেষণ করা হচ্ছে...";

  try {
    const result = await callAI("scan", {
      prompt: "এই ছবিটি বিশ্লেষণ করুন। ছবির লেখা বা প্রশ্ন থাকলে বাংলায় উত্তর দিন।",
      image: selectedImageBase64,
      mimeType: selectedImageMime
    });

    $("scanResult").textContent = getReply(result);
    updateUsage("scans");
  } catch (error) {
    $("scanResult").textContent = "সমস্যা: " + error.message;
  }
});

/* CODING */

$("generateCodeBtn").addEventListener("click", async () => {
  const prompt = $("codingPrompt").value.trim();
  const language = $("codingLanguage").value;

  if (!prompt) {
    alert("আপনার কোডের বিবরণ লিখুন।");
    return;
  }

  $("generateCodeBtn").disabled = true;
  $("generateCodeBtn").textContent = "Generating...";

  try {
    const result = await callAI("chat", {
      prompt:
        `You are an expert coding assistant. Generate complete, usable ${language} code for this request: ${prompt}. Explain briefly in Bengali. Put the code in a fenced code block.`
    });

    $("codeResult").textContent = getReply(result);
    updateUsage("codes");
  } catch (error) {
    $("codeResult").textContent = "সমস্যা: " + error.message;
  } finally {
    $("generateCodeBtn").disabled = false;
    $("generateCodeBtn").textContent = "Generate Code ✦";
  }
});

/* COPY CODE */

$("copyCodeBtn").addEventListener("click", async () => {
  const code = $("codeResult").textContent;

  try {
    await navigator.clipboard.writeText(code);
    alert("কোড কপি হয়েছে!");
  } catch {
    alert("কপি করা যায়নি।");
  }
});

/* LOCAL DISPLAY COUNTERS */

function updateUsage(type) {
  const key = "devil_" + type;
  const count = Number(localStorage.getItem(key) || 0) + 1;

  localStorage.setItem(key, count);

  $("totalQuestions").textContent =
    localStorage.getItem("devil_questions") || 0;

  $("totalCodes").textContent =
    localStorage.getItem("devil_codes") || 0;

  $("totalScans").textContent =
    localStorage.getItem("devil_scans") || 0;
}

function loadUsage() {
  $("totalQuestions").textContent =
    localStorage.getItem("devil_questions") || 0;

  $("totalCodes").textContent =
    localStorage.getItem("devil_codes") || 0;

  $("totalScans").textContent =
    localStorage.getItem("devil_scans") || 0;
}

loadUsage();

/* INITIAL PAGE */

openPage("dashboard");
