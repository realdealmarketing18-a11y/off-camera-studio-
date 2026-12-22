// The fan side's fixed HTML. public/fan/app.js fills it in and runs it.
export const FAN_HTML = `<section id="gate">
  <img src="fan/clips/spa-1.jpg" alt="Saylor, an AI-generated character, in an emerald satin dress">
  <div>
    <h1>She stops right before the good part</h1>
    <p>Short stories with fictional, AI-generated women. Watch her, answer her, then keep talking. For adults 18 and over.</p>
    <button class="go" id="enter">I'm 18 or older, come in</button>
    <a href="https://www.google.com/">I'm under 18</a>
  </div>
</section>
<main id="page" hidden></main>
<div id="stick" hidden></div>
<nav id="tabs" hidden aria-label="Main"><b>AI Model Agency</b>
<button data-nav=""><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>Home</button>
<button data-nav="watch"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M10.5 9v6l4.5-3z"/></svg>Shorts</button>
<button data-nav="girls"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7z"/></svg>Girls</button>
<button data-nav="chat"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg>Chat</button>
<button data-nav="following"><svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15.5 3.5 9.3A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.700c0 6.200-8.5 11.200-8.5 11.200z"/></svg>Following</button>
<button data-nav="studio" hidden><svg viewBox="0 0 24 24"><path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"/></svg>Studio</button></nav>
<section id="room" aria-label="Chat" hidden></section>
<section id="feed" tabindex="0" aria-label="Shorts" hidden></section>
<div class="nav" hidden><button id="prev" aria-label="Previous clip">↑</button><button id="next" aria-label="Next clip">↓</button></div>
<dialog id="view" aria-label="Photos"></dialog>`;
