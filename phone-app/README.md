# Soul Space (phone app, Naeem's version)

Soul Space is the phone version of our loneliness app. It looks and feels like an iPhone app and runs on its own,
with a built-in demo backend, so no database or Python server is needed for the demo.

## Run it
**Windows:** double-click `start-phone-demo.bat`. It installs packages the first time, starts the app and
prints an address like `http://192.168.x.x:3000` to open on phones on the same Wi-Fi (they all share one copy
of the demo data). **Mac/Linux:** `cd phone-app && npm install && npm start`. Locally, `/api` is forwarded to the online website
(`proxy` in package.json), so the laptop demo shares forums and messages with the live site too.

On a computer, add `?view=phone` to the address to see it inside a phone frame.

## Shared with the website
Forums and direct messages are shared with the Nearby website through its real backend (`/api`):
- The website's forums show in the phone app's Forums with a 🌐 Website badge. Posts go both ways and
  refresh on their own every few seconds.
- Pals → Digital has a **Website members** section: add someone from the website, and once they accept you can
  message each other (website DMs, kept for 7 days). Under-18s can't message website members.
- Each phone account gets a matching website account automatically (`phone_<username>`). The swear filter and
  strikes still apply before anything is sent.
- Everything else (Ada Group Chat, letters, swipe, reports...) stays in the phone app's own demo data.

Code: `src/services/live.js`, `src/Components/WebPals.jsx`, `src/Views/WebChat.jsx`.

## Online
Phones share Ada Group Chat, pen pals, letters, reports etc. through `/api/phone-demo/db` on the website's
backend (one small JSON document in MongoDB), the same way phones on the laptop's Wi-Fi share the dev server's copy.

Deployed with the website as a third Vercel service (see `vercel.json`):
`https://soulspace-ada.vercel.app/phone` is the phone app, `/` the website and `/api` the shared backend.
Computers that open `/phone` are sent to the website, unless you add `?view=phone`. Build: `npm run build:vercel`.

## Try it
- **Log in as Ada:** quick guest account to test everything.
- **Log in as** a PA persona (Julia, Rishi, Darren, Ella, Sara, Priya) or **Admin** (demo password `pass`, local only).
- **Languages:** the first time you open Pals it asks which languages you speak fluently. You're only paired with
  pen pals (and website members) who share at least one of them. Change it in Settings > Languages I speak.
- Features: Call map of DBS-checked professionals, Forums + Ada Group Chat, written/digital pen pals with a letter
  flight tracker, Swipe to match pen pals, Advice articles + recipe swiper, swear filter with strikes, admin reports,
  teen safe mode, age check, dyslexia font and narrator voice.

---

### Requirements
* node v20.3+ (install here: nodejs.org)
* npm v9.6+ (installed when you install node) 
* docker v24+ (install docker desktop https://docs.docker.com/desktop/)
    Alternatively use Rancher Desktop (https://rancherdesktop.io/)
* visual studio code (code.visualstudio.com)

### 3\. React Quick Start

Ensure Node.js (`node` and `npm`) is installed:
    -   Install via official site\
        OR
    -   macOS:

        brew install npm

Install dependencies and start the React app:

    sh

    npm install

    npm start

* * * * *

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).


[⬅️ Back](../README.md)
