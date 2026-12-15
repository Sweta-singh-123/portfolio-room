# Portfolio Room (3D office)

An interactive 3D office for your portfolio. Click the **monitor** to zoom into a close-up of your character (speech bubbles, "see my cv", poke, bring coffee, email), the **phone** (contact), the **poster** (about) or the **dog** (pet it).
The light follows the real time on the visitor's device (day, evening, night), and there is a time slider and a "now" button.

## 1. Make it yours (2 minutes)
Open `config.js` and change your name, role, city, CV highlights, and your links (leave a link as '' to hide it).
For a downloadable CV: put `cv.pdf` in this folder and set `cv.file: 'cv.pdf'`.
Optional: change `accent` to your favourite colour.

## 2. Try it on your computer
In this folder run:  `python3 -m http.server 8000`  then open http://localhost:8000
(Opening index.html by double-click also works, but needs internet for the 3D library.)

Handy test links:  `?t=21` shows 9 PM,  `?open=cv` opens the CV panel,  `?mode=desk` starts in the close-up.
In `config.js` you can also write your own project list (`projects`) and the jokes your character says (`lines`).

## 3. Put it online for free (pick one)
- **Netlify Drop (easiest):** go to app.netlify.com/drop and drag this whole folder in. You get a link in seconds.
- **Cloudflare Pages / Vercel:** upload the folder as a static site.
- **GitHub Pages:** needs a PUBLIC repository on a free GitHub account, so use a separate public repo with only these files.

## 4. Share it
Post the link on LinkedIn with a short screen recording (drag the slider from day to night). Caption idea:
"I wanted to update my portfolio. Somehow ended up building a tiny version of my office where you can snoop around. Click the monitor, the phone and the poster :)"

## Files
- `index.html`: the whole 3D scene (Three.js r128 from cdnjs).
- `config.js`: your content.
