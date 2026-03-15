const API_BASE = "/api/whispers";

const page = document.body.dataset.page;

const shareForm = document.querySelector("#share-form");
const whisperInput = document.querySelector("#whisper-input");
const charCount = document.querySelector("#char-count");
const formStatus = document.querySelector("#form-status");
const homeFeed = document.querySelector("#home-feed");
const homeEmpty = document.querySelector("#home-empty");

const wallFeed = document.querySelector("#wall-feed");
const wallEmpty = document.querySelector("#wall-empty");
const searchInput = document.querySelector("#search-input");

let wallCache = [];

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function request(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || "Something went wrong");
  }

  return payload;
}

function setStatus(message, isError = false) {
  if (!formStatus) {
    return;
  }

  formStatus.textContent = message;
  formStatus.classList.toggle("is-error", isError);
}

function updateCounter() {
  if (!whisperInput || !charCount) {
    return;
  }

  const remaining = 280 - whisperInput.value.length;
  charCount.textContent = `${remaining} characters left`;
}

function createReply(reply) {
  const item = document.createElement("div");
  item.className = "reply";

  const text = document.createElement("p");
  text.textContent = reply.text;

  const meta = document.createElement("small");
  meta.textContent = `Replied ${formatDate(reply.createdAt || reply.timestamp)}`;

  item.append(text, meta);
  return item;
}

function createReplyForm(whisperId, onSubmitted) {
  const form = document.createElement("form");
  form.className = "reply-form";

  const textarea = document.createElement("textarea");
  textarea.name = "reply";
  textarea.maxLength = 200;
  textarea.placeholder = "Offer a kind reply...";
  textarea.required = true;

  const button = document.createElement("button");
  button.type = "submit";
  button.textContent = "Reply";

  const status = document.createElement("p");
  status.className = "status-message";
  status.setAttribute("aria-live", "polite");

  form.append(textarea, button, status);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = textarea.value.trim();

    if (!text) {
      status.textContent = "Write a reply first.";
      status.classList.add("is-error");
      return;
    }

    button.disabled = true;
    status.textContent = "Sending reply...";
    status.classList.remove("is-error");

    try {
      const updated = await request(`${API_BASE}/${whisperId}/replies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      textarea.value = "";
      status.textContent = "Reply shared.";
      onSubmitted(updated);
    } catch (error) {
      status.textContent = error.message;
      status.classList.add("is-error");
    } finally {
      button.disabled = false;
    }
  });

  return form;
}

function createWhisperCard(whisper, { withReplyForm = false } = {}) {
  const card = document.createElement("article");
  card.className = "card whisper-card";

  const top = document.createElement("div");
  top.className = "card-top";

  const badge = document.createElement("span");
  badge.className = "chip";
  badge.textContent = `${whisper.replies.length} repl${whisper.replies.length === 1 ? "y" : "ies"}`;

  const time = document.createElement("small");
  time.textContent = formatDate(whisper.createdAt || whisper.timestamp);

  top.append(badge, time);

  const text = document.createElement("p");
  text.className = "whisper-text";
  text.textContent = whisper.text;

  const replies = document.createElement("div");
  replies.className = "reply-list";

  const renderReplies = (currentWhisper) => {
    replies.innerHTML = "";

    if (!currentWhisper.replies.length) {
      const empty = document.createElement("p");
      empty.className = "meta-text";
      empty.textContent = "No replies yet. Be the first to answer gently.";
      replies.append(empty);
      return;
    }

    currentWhisper.replies
      .slice()
      .reverse()
      .forEach((reply) => replies.append(createReply(reply)));
  };

  renderReplies(whisper);

  card.append(top, text, replies);

  if (withReplyForm) {
    const form = createReplyForm(whisper._id, (updatedWhisper) => {
      whisper.replies = updatedWhisper.replies || [];
      renderReplies(whisper);
    });

    card.append(form);
  }

  return card;
}

function renderWhispers(target, emptyState, whispers, options) {
  if (!target || !emptyState) {
    return;
  }

  target.innerHTML = "";

  if (!whispers.length) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";
  whispers.forEach((whisper) => target.append(createWhisperCard(whisper, options)));
}

async function loadHomeFeed() {
  const data = await request(`${API_BASE}?limit=3`);
  renderWhispers(homeFeed, homeEmpty, data.items, { withReplyForm: false });
}

async function loadWallFeed() {
  const data = await request(`${API_BASE}?limit=24`);
  wallCache = data.items;
  filterWall();
}

function filterWall() {
  const query = (searchInput?.value || "").trim().toLowerCase();
  const filtered = wallCache.filter((whisper) => whisper.text.toLowerCase().includes(query));
  renderWhispers(wallFeed, wallEmpty, filtered, { withReplyForm: true });
}

if (shareForm && whisperInput) {
  whisperInput.addEventListener("input", updateCounter);
  updateCounter();

  shareForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = whisperInput.value.trim();

    if (!text) {
      setStatus("Write something before sending.", true);
      return;
    }

    setStatus("Sending your whisper...");

    try {
      await request(API_BASE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      whisperInput.value = "";
      updateCounter();
      setStatus("Your whisper is now on the wall.");
      await loadHomeFeed();
    } catch (error) {
      setStatus(error.message, true);
    }
  });
}

if (page === "home") {
  loadHomeFeed().catch(() => {
    renderWhispers(homeFeed, homeEmpty, [], { withReplyForm: false });
    if (homeEmpty) {
      homeEmpty.textContent = "The wall could not be loaded right now. Check the API or database connection.";
    }
  });
}

if (page === "wall") {
  if (searchInput) {
    searchInput.addEventListener("input", filterWall);
  }

  loadWallFeed().catch(() => {
    renderWhispers(wallFeed, wallEmpty, [], { withReplyForm: true });
    if (wallEmpty) {
      wallEmpty.textContent = "The wall could not be loaded right now. Check the API or database connection.";
    }
  });
}
