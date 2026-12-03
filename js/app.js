// Vodiy Med — LocalStorage, SPA navigatsiya va barcha interaktiv funksiyalar
const STORAGE = {
  doctors: "vodiyMedDoctors",
  appointments: "vodiyMedAppointments",
  session: "vodiyMedSession",
  theme: "vodiyMedTheme"
};

const initialDoctors = [
  { id: "d1", name: "Dr. Aziza Karimova", department: "Kardiologiya", email: "doktor@vodiymed.uz", password: "123456" },
  { id: "d2", name: "Dr. Jamshid Rahimov", department: "Terapiya", email: "jamshid@vodiymed.uz", password: "123456" },
  { id: "d3", name: "Dr. Madina Yunusova", department: "Pediatriya", email: "madina@vodiymed.uz", password: "123456" },
  { id: "d4", name: "Dr. Sardor Tursunov", department: "Diagnostika", email: "sardor@vodiymed.uz", password: "123456" }
];

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch (error) { return fallback; }
}

function saveStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let doctors = readStorage(STORAGE.doctors, initialDoctors);
let appointments = readStorage(STORAGE.appointments, []);
let session = readStorage(STORAGE.session, null);
let doctorToDelete = null;

// Avvalgi versiyada bo'lgan ma'lumotlar uchun boshlang'ich sozlash
if (!localStorage.getItem(STORAGE.doctors)) saveStorage(STORAGE.doctors, doctors);

// Kunduzgi/tungi rejim
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const label = theme === "dark" ? "Kunduzgi rejim" : "Tungi rejim";
  $$("#themeToggle, [data-theme-toggle]").forEach(button => {
    button.setAttribute("aria-label", label);
    if (!button.querySelector(".theme-knob")) {
      button.innerHTML = '<span class="theme-sun" aria-hidden="true">☀</span><span class="theme-knob" aria-hidden="true"></span><span class="theme-moon" aria-hidden="true">☾</span>';
    }
  });
}

const savedTheme = localStorage.getItem(STORAGE.theme);
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
applyTheme(savedTheme || preferredTheme);

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(STORAGE.theme, next);
  applyTheme(next);
}

$("#themeToggle")?.addEventListener("click", toggleTheme);
$$("[data-theme-toggle]").forEach(button => button.addEventListener("click", toggleTheme));

// Mobil menyu
const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");
menuToggle?.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

// SPA bo'limlarini almashtirish
function showView(viewName) {
  $$(".view").forEach(view => view.classList.remove("active"));
  const target = $(`#${viewName}View`);
  if (target) target.classList.add("active");
  mainNav?.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
  $$(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.view === "home" && viewName === "home"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$$("[data-view]").forEach(control => {
  control.addEventListener("click", event => {
    event.preventEvent?.();
    event.preventDefault();
    showView(control.dataset.view);
  });
});

$$("[data-scroll]").forEach(control => {
  control.addEventListener("click", event => {
    event.preventDefault();
    showView("home");
    setTimeout(() => document.getElementById(control.dataset.scroll)?.scrollIntoView({ behavior: "smooth" }), 30);
  });
});

// Bildirishnomalar
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  $("#toastContainer").appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// Bo'lim va shifokor variantlarini tayyorlash
function departments() {
  return [...new Set(doctors.map(doctor => doctor.department))];
}

function fillDepartmentSelect(select) {
  if (!select) return;
  select.innerHTML = '<option value="">Bo‘limni tanlang</option>' + departments().map(item => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join("");
}

const departmentSelect = $("#departmentSelect");
const doctorSelect = $("#doctorSelect");
fillDepartmentSelect(departmentSelect);
fillDepartmentSelect($("#doctorDepartment"));

departmentSelect?.addEventListener("change", () => {
  const selected = departmentSelect.value;
  const filtered = doctors.filter(doctor => doctor.department === selected);
  doctorSelect.innerHTML = '<option value="">Shifokorni tanlang</option>' + filtered.map(doctor => `<option value="${doctor.id}">${escapeHtml(doctor.name)}</option>`).join("");
});

// Sana maydoni bugungi kundan oldingi sanalarni rad etadi
const dateInput = $("#appointmentDate");
const todayString = new Date().toISOString().slice(0, 10);
dateInput.min = todayString;

// XSSdan himoya uchun oddiy escape
function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
}

// Qabul yozish
$("#appointmentForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const doctor = doctors.find(item => item.id === data.get("doctorId"));
  if (!doctor) return showToast("Shifokorni tanlang", "error");

  const appointment = {
    id: `a${Date.now()}`,
    fullName: data.get("fullName").trim(),
    phone: data.get("phone").trim(),
    department: data.get("department"),
    doctorId: doctor.id,
    doctorName: doctor.name,
    date: data.get("date"),
    time: data.get("time"),
    status: "Tasdiqlangan"
  };

  appointments.push(appointment);
  saveStorage(STORAGE.appointments, appointments);
  form.reset();
  doctorSelect.innerHTML = '<option value="">Avval bo‘limni tanlang</option>';
  showToast("Qabulga muvaffaqiyatli yozildingiz!");
});

// Kirish va sessiya
$("#doctorLoginForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const email = data.get("email").trim().toLowerCase();
  const password = data.get("password");
  const doctor = doctors.find(item => item.email.toLowerCase() === email && item.password === password);
  if (!doctor) return showToast("Email yoki parol noto‘g‘ri", "error");
  session = { role: "doctor", id: doctor.id, name: doctor.name };
  saveStorage(STORAGE.session, session);
  openDoctorDashboard();
  showToast(`Xush kelibsiz, ${doctor.name}`);
});

$("#adminLoginForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  if (data.get("username") !== "admin" || data.get("password") !== "admin123") {
    return showToast("Login yoki parol noto‘g‘ri", "error");
  }
  session = { role: "admin", name: "Boshqaruvchi" };
  saveStorage(STORAGE.session, session);
  openAdminDashboard();
  showToast("Boshqaruv paneli ochildi");
});

$$("[data-action='logout']").forEach(button => button.addEventListener("click", () => {
  session = null;
  localStorage.removeItem(STORAGE.session);
  showView("home");
  showToast("Tizimdan chiqdingiz");
}));

// Shifokor kabineti
function openDoctorDashboard() {
  const doctor = doctors.find(item => item.id === session?.id);
  if (!doctor) return;
  showView("doctorDashboard");
  $("#doctorWelcome").textContent = doctor.name;
  const mine = appointments.filter(item => item.doctorId === doctor.id);
  const todayMine = mine.filter(item => item.date === todayString);
  $("#doctorTodayCount").textContent = todayMine.length;
  $("#doctorTotalCount").textContent = mine.length;
  $("#doctorAppointmentCount").textContent = `${mine.length} ta qabul`;
  $("#doctorAppointments").innerHTML = mine.length ? mine.map(item => `
    <tr><td>${escapeHtml(item.fullName)}</td><td>${escapeHtml(item.phone)}</td><td>${escapeHtml(item.date)}</td><td>${escapeHtml(item.time)}</td><td><span class="status">${escapeHtml(item.status)}</span></td></tr>
  `).join("") : '<tr><td colspan="5">Hozircha yozilgan bemor yo‘q</td></tr>';
}

// Super Admin kabineti
function openAdminDashboard() {
  showView("adminDashboard");
  renderAdmin();
}

function renderAdmin() {
  $("#totalAppointments").textContent = appointments.length;
  $("#todayAppointments").textContent = appointments.filter(item => item.date === todayString).length;
  $("#doctorCount").textContent = doctors.length;

  $("#recentAppointments").innerHTML = appointments.length ? [...appointments].reverse().slice(0, 8).map(item => `
    <tr><td>${escapeHtml(item.fullName)}</td><td>${escapeHtml(item.department)}</td><td>${escapeHtml(item.doctorName)}</td><td>${escapeHtml(item.date)}</td><td>${escapeHtml(item.time)}</td></tr>
  `).join("") : '<tr><td colspan="5">Qabullar mavjud emas</td></tr>';

  $("#doctorTable").innerHTML = doctors.length ? doctors.map(item => `
    <tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.department)}</td><td>${escapeHtml(item.email)}</td><td><button class="delete-button" type="button" data-delete-doctor="${item.id}">O‘chirish</button></td></tr>
  `).join("") : '<tr><td colspan="4">Shifokorlar mavjud emas</td></tr>';

  $("#allAppointments").innerHTML = appointments.length ? [...appointments].reverse().map(item => `
    <tr><td>${escapeHtml(item.fullName)}</td><td>${escapeHtml(item.phone)}</td><td>${escapeHtml(item.doctorName)}</td><td>${escapeHtml(item.date)}</td><td>${escapeHtml(item.time)}</td><td><span class="status">${escapeHtml(item.status)}</span></td></tr>
  `).join("") : '<tr><td colspan="6">Qabullar mavjud emas</td></tr>';

  $$("[data-delete-doctor]").forEach(button => button.addEventListener("click", () => {
    doctorToDelete = button.dataset.deleteDoctor;
    $("#confirmModal").classList.add("open");
  }));
}

$$("[data-admin-tab]").forEach(button => button.addEventListener("click", () => {
  $$("[data-admin-tab]").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  $$(".admin-panel").forEach(panel => panel.classList.add("hidden"));
  $("#admin" + button.dataset.adminTab.charAt(0).toUpperCase() + button.dataset.adminTab.slice(1))?.classList.remove("hidden");
}));

// Shifokor qo'shish va o'chirish
$("#addDoctorBtn")?.addEventListener("click", () => {
  fillDepartmentSelect($("#doctorDepartment"));
  $("#doctorModal").classList.add("open");
});

$("#doctorForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const doctor = {
    id: `d${Date.now()}`,
    name: data.get("name").trim(),
    department: data.get("department"),
    email: data.get("email").trim().toLowerCase(),
    password: data.get("password")
  };
  if (doctors.some(item => item.email.toLowerCase() === doctor.email)) {
    return showToast("Bu email allaqachon mavjud", "error");
  }
  doctors.push(doctor);
  saveStorage(STORAGE.doctors, doctors);
  fillDepartmentSelect(departmentSelect);
  event.currentTarget.reset();
  $("#doctorModal").classList.remove("open");
  renderAdmin();
  showToast("Yangi shifokor qo‘shildi");
});

$("#confirmDelete")?.addEventListener("click", () => {
  if (!doctorToDelete) return;
  doctors = doctors.filter(item => item.id !== doctorToDelete);
  appointments = appointments.filter(item => item.doctorId !== doctorToDelete);
  saveStorage(STORAGE.doctors, doctors);
  saveStorage(STORAGE.appointments, appointments);
  doctorToDelete = null;
  $("#confirmModal").classList.remove("open");
  fillDepartmentSelect(departmentSelect);
  renderAdmin();
  showToast("Shifokor o‘chirildi");
});

$$("[data-close-modal]").forEach(button => button.addEventListener("click", () => {
  $$(".modal.open").forEach(modal => modal.classList.remove("open"));
}));

$$(".modal").forEach(modal => modal.addEventListener("click", event => {
  if (event.target === modal) modal.classList.remove("open");
}));

// Sahifa yangilanganda sessiyani tiklash
if (session?.role === "doctor") openDoctorDashboard();
else if (session?.role === "admin") openAdminDashboard();
else showView("home");

// Hero blokiga zich 3D effekt qo'shish
const heroVisual = $(".hero-visual");
if (heroVisual && window.matchMedia("(pointer:fine)").matches) {
  heroVisual.addEventListener("mousemove", event => {
    const bounds = heroVisual.getBoundingBox?.() || heroVisual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    const illustration = $(".doctor-illustration", heroVisual);
    illustration.style.transform = `translateY(-4px) rotateY(${x * 8}deg) rotateX(${y * -6}deg)`;
  });
  heroVisual.addEventListener("mouseleave", () => {
    $(".doctor-illustration", heroVisual).style.transform = "";
  });
}
