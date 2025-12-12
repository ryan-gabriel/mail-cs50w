document.addEventListener("DOMContentLoaded", function () {
  document
    .querySelector("#inbox")
    .addEventListener("click", () => load_mailbox("inbox"));
  document
    .querySelector("#sent")
    .addEventListener("click", () => load_mailbox("sent"));
  document
    .querySelector("#archived")
    .addEventListener("click", () => load_mailbox("archive"));
  document.querySelector("#compose").addEventListener("click", compose_email);

  load_mailbox("inbox");
});

function compose_email() {
  document.querySelector("#emails-detail").style.display = "none";
  document.querySelector("#emails-view").style.display = "none";
  document.querySelector("#compose-view").style.display = "block";

  document.querySelector("#compose-recipients").value = "";
  document.querySelector("#compose-subject").value = "";
  document.querySelector("#compose-body").value = "";

  const emailForm = document.querySelector("#compose-form");
  const recipients = document.querySelector("#compose-recipients");
  const subject = document.querySelector("#compose-subject");
  const body = document.querySelector("#compose-body");
  emailForm.onsubmit = function (event) {
    event.preventDefault();
    const emailData = {
      recipients: recipients.value,
      subject: subject.value,
      body: body.value,
    };
    fetch("/emails", {
      method: "POST",
      body: JSON.stringify(emailData),
    })
      .then((response) => response.json())
      .then((result) => {
        console.log(result);
        load_mailbox("sent");
      });
  };
}

function load_mailbox(mailbox) {
  document.querySelector("#emails-detail").style.display = "none";
  document.querySelector("#emails-view").style.display = "block";
  document.querySelector("#compose-view").style.display = "none";

  document.querySelector("#emails-view").innerHTML = `<h3>${
    mailbox.charAt(0).toUpperCase() + mailbox.slice(1)
  }</h3>`;

  fetch(`/emails/${mailbox}`)
    .then((response) => response.json())
    .then((emails) => {
      emails.forEach((email) => {
        const emailElement = document.createElement("div");
        emailElement.className =`cursor-pointer d-flex justify-content-between align-items-center border ${email.read? '' : 'border-primary'} rounded cursor-pointer p-3 mt-2`;
        emailElement.style.fontSize = "14px";
        emailElement.style.cursor = "pointer";
        isReadClass = email.read ? "text-muted" : "font-weight-bold";
        emailElement.innerHTML = `
          <div>
            <p class="${isReadClass}">From: <strong>${email.sender}</strong></p>
            <span class="text-muted">${email.subject}</span>
          </div>
          <span class="text-muted small">${email.timestamp}</span>
        `;

        emailElement.addEventListener("mouseover", () => {
          emailElement.style.backgroundColor = "#e9ecef";
        });

        emailElement.addEventListener("mouseout", () => {
          emailElement.style.backgroundColor = email.read
            ? "#f8f9fa"
            : "#ffffff";
        });

        emailElement.addEventListener("click", () => view_email(email.id));
        document.querySelector("#emails-view").append(emailElement);
      });
    });
}

function view_email(id) {
  const emailView = document.querySelector("#emails-detail");
  emailView.style.display = "block";
  document.querySelector("#emails-view").style.display = "none";
  document.querySelector("#compose-view").style.display = "none";

  emailView.innerHTML = "";

  fetch(`/emails/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      read: true,
    }),
  });

  fetch(`/emails/${id}`)
    .then((response) => response.json())
    .then((email) => {
      emailView.innerHTML = `
        <div class="d-flex flex-column gap-3">
          <h5 class="mb-2">${email.subject}</h5>
          <p class="mb-2"><strong>From:</strong> ${email.sender}</p>
          <p class="text-muted text-justify">${email.body}</p>
          <small class="text-muted">${email.timestamp}</small>
        </div>
      `;

      const archiveButton = document.createElement("button");
      archiveButton.className = "btn btn-sm btn-outline-primary my-3 mr-2";
      archiveButton.textContent = email.archived ? "Unarchive" : "Archive";
      archiveButton.addEventListener("click", () => {
        fetch(`/emails/${id}`, {
          method: "PUT",
          body: JSON.stringify({
            archived: !email.archived,
          }),
        }).then(() => load_mailbox("inbox"));
      });
      emailView.appendChild(archiveButton);

      const replyButton = document.createElement("button");
      replyButton.className = "btn btn-sm btn-outline-secondary my-3 ml-2";
      replyButton.textContent = "Reply";
      replyButton.addEventListener("click", () => {
        compose_email();
        document.querySelector("#compose-recipients").value = email.sender;
        document.querySelector("#compose-recipients").disabled = true;
        document.querySelector("#compose-subject").value =
          email.subject.startsWith("Re:")
            ? email.subject
            : `Re: ${email.subject}`;
        document.querySelector(
          "#compose-body"
        ).placeholder = `On ${email.timestamp}, ${email.sender} wrote:\n${email.body}`;
      });
      emailView.appendChild(replyButton);
    });
}
