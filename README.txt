AYESHA'S LITTLE UNIVERSE — PRIVATE WEBSITE

IMPORTANT PRIVACY SETUP
1. Keep the GitHub repository PRIVATE. Do not upload private photos to a public repository.
2. This project protects photo URLs with a server-side login session. Photos belong in the private-photos folder, NOT public/.
3. Set these environment variables on your hosting service:
   SITE_PASSWORD = choose a long, unique password privately (do not send it in chat)
   SESSION_SECRET = a long random secret string (at least 32 characters)
   NODE_ENV = production
4. Deploy as a Node Web Service, not a Static Site:
   Build Command: npm install
   Start Command: npm start
5. Node.js 20 or newer is required.

ADDING PHOTOS
- Put .jpg, .jpeg, .png, .webp, or .gif files into private-photos/.
- Use simple filenames such as ayesha-01.jpg, our-memory-02.jpg.
- Commit and redeploy. The Memories page loads them after login.
- Do not put private photos in public/ or in a public GitHub repository.

RENDER NOTE
Create a new Web Service connected to this PRIVATE GitHub repo. Set Build Command to `npm install`, Start Command to `npm start`, and add SITE_PASSWORD, SESSION_SECRET, NODE_ENV=production under Environment.
This starter uses Express in-memory sessions. For a small personal site it is a starter; sessions may reset when the service restarts. Render free web services may sleep when idle. A persistent session store can be added later if needed.

The letters are sample copy. Edit public/app.js to personalize them.
