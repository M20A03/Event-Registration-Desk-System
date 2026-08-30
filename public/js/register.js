/**
 * Client-Side Registration Logic & Idempotent Submission Guard
 */
(function () {
  const form = document.getElementById("registrationForm");
  const clientError = document.getElementById("clientError");

  if (!form) {
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  const studentOriginSelect = form.studentOrigin;
  const registerNoInput = form.registerNo;
  const registerNoField = document.querySelector('[data-student-field="registerNo"]');
  const collegeNameInput = form.collegeName;
  const collegeNameField = document.querySelector('[data-student-field="collegeName"]');

  function updateStudentFields() {
    if (!studentOriginSelect) return;
    const isChristStudent = studentOriginSelect.value === "Christ University";
    const isOutsideStudent = studentOriginSelect.value === "Other College";

    if (registerNoField && registerNoInput) {
      registerNoField.style.display = isChristStudent ? "" : "none";
      if (isChristStudent) {
        registerNoInput.setAttribute("required", "required");
      } else {
        registerNoInput.removeAttribute("required");
        registerNoInput.value = "";
      }
    }

    if (collegeNameField && collegeNameInput) {
      collegeNameField.style.display = isOutsideStudent ? "" : "none";
      if (isOutsideStudent) {
        collegeNameInput.setAttribute("required", "required");
      } else {
        collegeNameInput.removeAttribute("required");
        collegeNameInput.value = "";
      }
    }
  }

  if (studentOriginSelect) {
    studentOriginSelect.addEventListener("change", updateStudentFields);
    updateStudentFields();
  }

  let isSubmitting = false;

  form.addEventListener("submit", function (event) {
    if (isSubmitting) {
      event.preventDefault();
      return;
    }

    if (clientError) clientError.textContent = "";

    const fullName = form.fullName ? form.fullName.value.trim() : "";
    const email = form.email ? form.email.value.trim() : "";
    const studentOrigin = form.studentOrigin ? form.studentOrigin.value : "";
    const registerNo = form.registerNo ? form.registerNo.value.trim() : "";
    const collegeName = form.collegeName ? form.collegeName.value.trim() : "";
    const ticketType = form.ticketType ? form.ticketType.value : "";
    const selectedEvents = form.querySelectorAll('input[name="participatingEvents"]:checked');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let error = "";

    if (!fullName || !email || !studentOrigin || !ticketType) {
      error = "Please fill in all required fields.";
    } else if (studentOrigin === "Christ University" && !registerNo) {
      error = "Register No. is required for Christ University students.";
    } else if (studentOrigin === "Other College" && !collegeName) {
      error = "College name is required for outside students.";
    } else if (!selectedEvents.length) {
      error = "Select at least one event to participate in.";
    } else if (!emailPattern.test(email)) {
      error = "Please enter a valid email address.";
    }

    if (error) {
      event.preventDefault();
      if (clientError) clientError.textContent = error;
      if (typeof window.__showToast === "function") {
        window.__showToast(error, "error");
      }
      return;
    }

    // Idempotency: Lock button and show loading spinner
    isSubmitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="btn-spinner"></span> Registering...';
    }
  });

  // Restore button state on page navigation/back-forward cache
  window.addEventListener("pageshow", function () {
    isSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = "Register Now";
    }
  });
})();
