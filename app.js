const stepTitles = ["Your details", "Upload your bill", "Confirm your products", "Course unlocked"];
const steps = [...document.querySelectorAll(".step-panel")];
const progressFill = document.getElementById("progress-fill");
const stepCount = document.getElementById("step-count");
const stepTitle = document.getElementById("step-title");
const fileInput = document.getElementById("bill-file");
const cameraInput = document.getElementById("camera-file");
const toast = document.getElementById("toast");

const state = {
  user: { name: "", phone: "", email: "" },
  billFile: null,
  previewUrl: "",
  parsedBill: null,
  courses: [],
};

function showStep(stepNumber) {
  steps.forEach((step, index) => {
    const active = index === stepNumber - 1;
    step.hidden = !active;
    step.classList.toggle("active", active);
  });
  stepCount.textContent = `STEP ${stepNumber} OF 4`;
  stepTitle.textContent = stepTitles[stepNumber - 1];
  progressFill.style.width = `${stepNumber * 25}%`;
  document.querySelector(".claim-card").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}

function validateDetails() {
  const nameInput = document.getElementById("full-name");
  const phoneInput = document.getElementById("phone");
  const emailInput = document.getElementById("email");
  const name = nameInput.value.trim();
  const phone = phoneInput.value.replace(/\D/g, "");
  const email = emailInput.value.trim();
  const errors = {
    name: name.length >= 2 ? "" : "Please enter your name.",
    phone: /^[6-9]\d{9}$/.test(phone) ? "" : "Enter a valid 10-digit Indian mobile number.",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Enter a valid email address.",
  };

  [["name", nameInput], ["phone", phoneInput], ["email", emailInput]].forEach(([key, input]) => {
    document.getElementById(`${key}-error`).textContent = errors[key];
    input.classList.toggle("invalid", Boolean(errors[key]));
    input.setAttribute("aria-invalid", String(Boolean(errors[key])));
  });

  if (Object.values(errors).some(Boolean)) return false;
  state.user = { name, phone, email: email.toLowerCase() };
  return true;
}

document.getElementById("phone").addEventListener("input", (event) => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 10);
  event.target.classList.remove("invalid");
  document.getElementById("phone-error").textContent = "";
});

document.getElementById("details-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (validateDetails()) showStep(2);
});

function formatBytes(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function setBill(file) {
  const error = document.getElementById("upload-error");
  error.textContent = "";
  if (!file) return;

  const isImage = ["image/jpeg", "image/png"].includes(file.type);
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isImage && !isPdf) {
    error.textContent = "Choose a JPG, PNG or PDF file.";
    clearBill();
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    error.textContent = "This file is larger than 10 MB. Choose a smaller bill image.";
    clearBill();
    return;
  }

  clearPreviewUrl();
  state.billFile = file;
  state.previewUrl = isImage ? URL.createObjectURL(file) : "";
  document.getElementById("upload-options").hidden = true;
  document.getElementById("file-preview").hidden = false;
  document.getElementById("file-name").textContent = file.name;
  document.getElementById("file-size").textContent = formatBytes(file.size);
  const thumb = document.getElementById("preview-thumb");
  thumb.style.backgroundImage = state.previewUrl ? `url("${state.previewUrl}")` : "";
  thumb.querySelector(".file-badge").hidden = Boolean(state.previewUrl);
  document.getElementById("read-bill").disabled = false;
}

function clearPreviewUrl() {
  if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
  state.previewUrl = "";
}

function clearBill() {
  clearPreviewUrl();
  state.billFile = null;
  fileInput.value = "";
  cameraInput.value = "";
  document.getElementById("upload-options").hidden = false;
  document.getElementById("file-preview").hidden = true;
  document.getElementById("read-bill").disabled = true;
}

fileInput.addEventListener("change", (event) => setBill(event.target.files[0]));
cameraInput.addEventListener("change", (event) => setBill(event.target.files[0]));
document.getElementById("remove-file").addEventListener("click", clearBill);

function mockBillFromName(fileName) {
  const sampleItems = [
    { name: "Whey Protein 1kg", qty: 1, price: 2499, matched: true },
    { name: "Shaker Bottle", qty: 1, price: 299, matched: false },
    { name: "Oats 500g", qty: 2, price: 180, matched: false },
  ];
  const isOtherBill = /other|sample2|nomatch/i.test(fileName);
  const items = isOtherBill
    ? [{ name: "Brown bread", qty: 1, price: 55, matched: false }, { name: "Peanut butter", qty: 1, price: 220, matched: false }]
    : sampleItems;
  return {
    merchant: isOtherBill ? "Fresh Mart" : "Health & Nutrition Store",
    date: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
    items,
    total: items.reduce((sum, item) => sum + item.qty * item.price, 0),
    courses: isOtherBill ? [] : ["Fitness Foundations"],
  };
}

function renderBill(bill) {
  document.getElementById("receipt-date").textContent = bill.date;
  document.getElementById("receipt-merchant").textContent = bill.merchant;
  document.getElementById("receipt-total").textContent = `₹${bill.total.toLocaleString("en-IN")}`;
  document.getElementById("receipt-items").replaceChildren(...bill.items.map((item) => {
    const row = document.createElement("div");
    row.className = `receipt-item${item.matched ? " matched" : ""}`;
    const product = document.createElement("span");
    product.textContent = `${item.name}${item.matched ? "  ✓" : ""}`;
    const price = document.createElement("span");
    price.textContent = `${item.qty} × ₹${item.price.toLocaleString("en-IN")}`;
    row.append(product, price);
    return row;
  }));
  const hasMatch = bill.courses.length > 0;
  document.getElementById("confirmation-heading").textContent = hasMatch ? "We found your product!" : "Let’s take another look";
  document.getElementById("confirmation-copy").textContent = hasMatch
    ? "Check the items below. Your purchase includes a course at no extra cost."
    : "We couldn’t find one of our products on this bill.";
  document.getElementById("course-match").hidden = !hasMatch;
  document.getElementById("no-match").hidden = hasMatch;
  document.getElementById("confirm-row").hidden = !hasMatch;
  document.getElementById("unlock-course").disabled = true;
  document.getElementById("bought-confirmation").checked = false;
  document.getElementById("unlock-course").textContent = hasMatch ? "Unlock my course  →" : "Course unavailable";
  document.getElementById("unlock-course").disabled = !hasMatch;
  document.getElementById("course-name").textContent = bill.courses.join(", ");
}

document.getElementById("read-bill").addEventListener("click", async () => {
  if (!state.billFile) return;
  const button = document.getElementById("read-bill");
  button.disabled = true;
  button.innerHTML = '<span class="spinner" aria-hidden="true"></span> Reading your bill…';
  document.getElementById("upload-options").hidden = true;
  await new Promise((resolve) => window.setTimeout(resolve, 1500));
  state.parsedBill = mockBillFromName(state.billFile.name);
  state.courses = state.parsedBill.courses;
  renderBill(state.parsedBill);
  button.innerHTML = 'Read my bill <span aria-hidden="true">→</span>';
  button.disabled = false;
  showStep(3);
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = Number(button.dataset.back);
    if (target === 1) showStep(1);
    if (target === 2) {
      clearBill();
      document.getElementById("upload-error").textContent = "";
      showStep(2);
    }
  });
});

document.getElementById("bought-confirmation").addEventListener("change", (event) => {
  document.getElementById("unlock-course").disabled = !event.target.checked || !state.courses.length;
});

document.getElementById("unlock-course").addEventListener("click", () => {
  if (!state.courses.length || !document.getElementById("bought-confirmation").checked) return;
  document.getElementById("success-phone").textContent = `+91 ${state.user.phone}`;
  document.getElementById("success-course-name").textContent = state.courses.join(", ");
  showStep(4);
});

document.getElementById("start-over").addEventListener("click", () => {
  document.getElementById("details-form").reset();
  document.getElementById("marketing-consent").checked = false;
  document.querySelectorAll(".field-error").forEach((element) => { element.textContent = ""; });
  document.querySelectorAll("#details-form input").forEach((input) => input.classList.remove("invalid"));
  clearBill();
  state.user = { name: "", phone: "", email: "" };
  state.parsedBill = null;
  state.courses = [];
  showStep(1);
});

document.querySelectorAll("#details-form input").forEach((input) => {
  input.addEventListener("input", () => {
    input.classList.remove("invalid");
    const key = input.id === "full-name" ? "name" : input.id;
    const error = document.getElementById(`${key}-error`);
    if (error) error.textContent = "";
  });
});
