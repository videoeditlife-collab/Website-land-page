(function(){
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  /* --------------------------------------------------------------------------
     OPT-IN SUBMIT (progressive enhancement over Kit's own form post)
     Kit accepts a plain multipart POST to the form's subscriptions endpoint and
     returns JSON when we ask for it. Sending it with fetch lets us keep the
     visitor on the page and show the "check your inbox" state immediately.

     With JavaScript disabled this handler never runs and the form posts
     normally to Kit, which shows its own confirmation page. Either way the
     lead is captured.
     -------------------------------------------------------------------------- */
  var PDF_PATH = "assets/the-invisible-edit.pdf";

  /* Where converted visitors go next, and how long they get to read the
     confirmation first. This page is the front door, so the main site is the
     reward for opting in rather than something to navigate to beforehand. */
  // Full address, so the handoff works both on the main site and on the
  // landing page's own site, where index.html is this page itself.
  var HOME_URL = "https://www.jbobby.com/";
  var REDIRECT_SECONDS = 9;

  function showSuccess(form, status, name){
    form.classList.add("sent");
    status.className = "form-status ok";
    status.innerHTML =
      '<span class="ok-title"></span>' +
      '<span class="ok-body">The Invisible Edit is on its way. If it has not arrived in a couple of minutes, ' +
      'look in spam or promotions. You can also ' +
      '<a class="dl" href="' + PDF_PATH + '" download>download it directly here</a>.</span>' +
      '<span class="ok-next">Taking you to the John Bobby Creative site in <b class="count">' + REDIRECT_SECONDS + '</b>s' +
      ' &nbsp;·&nbsp; <a class="go" href="' + HOME_URL + '">go now</a>' +
      ' &nbsp;·&nbsp; <button type="button" class="stay">stay here</button></span>';

    // Written as plain text, so a name can never be read as page code
    status.querySelector(".ok-title").textContent = (name ? "Thanks, " + name + "." : "You're in.") + " Check your inbox.";

    var nextLine = status.querySelector(".ok-next");
    var countEl = status.querySelector(".count");
    var left = REDIRECT_SECONDS;

    var timer = setInterval(function(){
      left -= 1;
      if (countEl) countEl.textContent = left;
      if (left <= 0){
        clearInterval(timer);
        window.location.href = HOME_URL;
      }
    }, 1000);

    function cancelRedirect(){
      clearInterval(timer);
      nextLine.innerHTML = 'Head over to the <a href="' + HOME_URL + '">John Bobby Creative site</a> whenever you are ready.';
    }

    // Being yanked to another page mid-download would lose them the file, and
    // anyone asking to stay has said what they want.
    var dl = status.querySelector(".dl");
    if (dl) dl.addEventListener("click", cancelRedirect);
    var stay = status.querySelector(".stay");
    if (stay) stay.addEventListener("click", cancelRedirect);
  }

  var forms = document.querySelectorAll(".optin-form");

  Array.prototype.forEach.call(forms, function(form){
    var status = form.querySelector(".form-status");
    var button = form.querySelector("button[type=submit]");
    var emailInput = form.querySelector("input[type=email]");
    var nameInput = form.querySelector("input[type=text]");

    form.addEventListener("submit", function(e){
      e.preventDefault();

      // We set novalidate so we can phrase the messages ourselves rather than
      // relying on the browser's default bubbles.
      var name = nameInput.value.trim();
      var email = emailInput.value.trim();

      if (!name){
        status.className = "form-status err";
        status.textContent = "Please add your first name.";
        nameInput.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){
        status.className = "form-status err";
        status.textContent = "That email does not look right. Please check it.";
        emailInput.focus();
        return;
      }

      var friendlyName = name.split(/\s+/)[0].slice(0, 40);

      status.className = "form-status working";
      status.textContent = "Sending the guide...";
      button.disabled = true;

      // Opening this file straight off disk cannot post anywhere. Show the real
      // success state so the page can still be reviewed locally.
      if (location.protocol === "file:"){
        showSuccess(form, status, friendlyName);
        return;
      }

      // A missing form id means the page was deployed before Kit was wired up.
      // Fail loudly here rather than silently dropping a real lead.
      if (form.action.indexOf("KIT_FORM_ID") !== -1){
        status.className = "form-status err";
        status.textContent = "This form is not connected yet. Please email john@jbobby.com instead.";
        button.disabled = false;
        return;
      }

      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      })
      .then(function(res){
        if (!res.ok) throw new Error("bad status " + res.status);
        showSuccess(form, status, friendlyName);
      })
      .catch(function(){
        status.className = "form-status err";
        status.textContent = "Something went wrong on our end. Please try again in a moment, or email john@jbobby.com.";
        button.disabled = false;
      });
    });
  });
})();
