const form = document.getElementById("appointment-form");
const feedback = document.getElementById("feedback");
const departmentEl = document.getElementById("department");
const dateEl = document.getElementById("date");
const timeEl = document.getElementById("time");

const ALL_SLOTS = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM"];

// Sample slots that are already taken, per department.
const BOOKED = {
  "General Medicine": ["9:00 AM", "10:00 AM", "2:00 PM"],
  "Pediatrics": ["8:00 AM", "11:00 AM"],
  "Dental": ["1:00 PM", "2:00 PM", "3:00 PM"],
  "Eye Care": ["9:00 AM"]
};

// Today's date in yyyy-mm-dd, used as the earliest allowed date.
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}
dateEl.min = todayString();

function isSunday(dateString) {
  // Adding T00:00 keeps the date in local time.
  return new Date(dateString + "T00:00").getDay() === 0;
}

// Automation: rebuild the time dropdown from the chosen department and date.
function updateTimeSlots() {
  const dept = departmentEl.value;
  const date = dateEl.value;
  const previous = timeEl.value;
  timeEl.innerHTML = "";

  if (!dept || !date) {
    timeEl.disabled = true;
    timeEl.add(new Option("Choose a department and date first", ""));
    return;
  }
  if (isSunday(date)) {
    timeEl.disabled = true;
    timeEl.add(new Option("Clinic is closed on Sundays", ""));
    return;
  }

  const open = ALL_SLOTS.filter(function (slot) {
    return !BOOKED[dept].includes(slot);
  });
  timeEl.disabled = false;
  timeEl.add(new Option("Select a time", ""));
  open.forEach(function (slot) { timeEl.add(new Option(slot, slot)); });
  if (open.includes(previous)) timeEl.value = previous;
}
departmentEl.addEventListener("change", updateTimeSlots);
dateEl.addEventListener("change", updateTimeSlots);

function formatDate(dateString) {
  return new Date(dateString + "T00:00").toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
}

function showErrors(errors) {
  const items = errors.map(function (e) { return "<li>" + e + "</li>"; }).join("");
  feedback.innerHTML =
    '<div class="message error"><h3>Please fix the following:</h3><ul>' + items + "</ul></div>";
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

form.addEventListener("submit", function (event) {
  event.preventDefault(); // keep the page from reloading

  const name = form.fullName.value.trim();
  const phone = form.phone.value.trim();
  const department = form.department.value;
  const date = form.date.value;
  const time = form.time.value;
  const visitType = form.visitType.value;
  const reason = form.reason.value.trim();

  const errors = [];
  [form.fullName, form.phone, form.department, form.date, form.time]
    .forEach(function (el) { el.classList.remove("invalid"); });

  if (name.length < 2) { errors.push("Enter your full name."); form.fullName.classList.add("invalid"); }
  if (!/^09\d{9}$/.test(phone)) {
    errors.push("Enter an 11-digit mobile number that starts with 09, like 09171234567.");
    form.phone.classList.add("invalid");
  }
  if (!department) { errors.push("Select a department."); form.department.classList.add("invalid"); }

  // Rule specific to this idea: no past dates, no Sundays.
  if (!date) {
    errors.push("Pick a preferred date.");
    form.date.classList.add("invalid");
  } else if (date < todayString()) {
    errors.push("The date has already passed. Pick today or a later date.");
    form.date.classList.add("invalid");
  } else if (isSunday(date)) {
    errors.push("The clinic is closed on Sundays. Pick a date from Monday to Saturday.");
    form.date.classList.add("invalid");
  } else if (!time) {
    errors.push("Select an available time.");
    form.time.classList.add("invalid");
  }

  if (errors.length > 0) {
    showErrors(errors); // entered values stay in the form
    return;
  }

  // Valid: build a reference number and show the confirmation.
  const ref = "CS-" + date.replace(/-/g, "") + "-" + Math.floor(1000 + Math.random() * 9000);
  feedback.innerHTML =
    '<div class="message success"><h3>Appointment booked</h3><dl>' +
    "<dt>Patient</dt><dd>" + escapeHTML(name) + "</dd>" +
    "<dt>Department</dt><dd>" + escapeHTML(department) + "</dd>" +
    "<dt>Date</dt><dd>" + formatDate(date) + "</dd>" +
    "<dt>Time</dt><dd>" + escapeHTML(time) + "</dd>" +
    "<dt>Visit type</dt><dd>" + escapeHTML(visitType) + "</dd>" +
    (reason ? "<dt>Reason</dt><dd>" + escapeHTML(reason) + "</dd>" : "") +
    "<dt>Reference</dt><dd>" + ref + "</dd></dl></div>";

  // Mark the chosen slot as taken so it cannot be booked twice.
  BOOKED[department].push(time);
  updateTimeSlots();
});
