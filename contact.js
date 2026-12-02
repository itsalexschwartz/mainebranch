"use strict";

function mountInquiryForm(container) {
  const template = document.createElement("template");
  template.innerHTML = `
    <form class="inquiry-form" method="post">
      <div class="inquiry-fields">
        <div class="inquiry-field">
          <label for="inquiry-name">Name</label>
          <input id="inquiry-name" name="name" type="text" autocomplete="name" required>
        </div>
        <div class="inquiry-field">
          <label for="inquiry-email">Email</label>
          <input id="inquiry-email" name="email" type="email" autocomplete="email" required>
        </div>
      </div>
      <div class="inquiry-field">
        <label for="inquiry-message">Your inquiry</label>
        <textarea id="inquiry-message" name="message" rows="5" required></textarea>
      </div>
      <button class="button" type="submit">Open email draft</button>
    </form>
    <p class="inquiry-status" role="status"></p>
  `;

  const form = template.content.querySelector("form");
  const status = template.content.querySelector('[role="status"]');

  form.addEventListener("submit", event => {
    event.preventDefault();

    const nameField = form.elements.namedItem("name");
    const emailField = form.elements.namedItem("email");
    const messageField = form.elements.namedItem("message");
    const name = nameField.value.trim();
    const email = emailField.value.trim();
    const message = messageField.value.trim();

    if (!name || !message) {
      status.textContent = "Please enter your name and a short note about your inquiry.";
      (name ? messageField : nameField).focus();
      return;
    }

    const subject = encodeURIComponent("Maine Branch inquiry");
    const body = encodeURIComponent(
      ["Name: " + name, "Email: " + email, "", message].join("\n").replace(/\r?\n/g, "\r\n")
    );
    status.textContent = "Review and send the draft in your email app.";
    window.location.href = "mailto:thebarn@mainebranch.com?subject=" + subject + "&body=" + body;
  });

  container.append(template.content);
}

const landingInquiry = document.querySelector("[data-inquiry-form]");
if (landingInquiry) mountInquiryForm(landingInquiry);
