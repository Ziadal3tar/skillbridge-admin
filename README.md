# SkillBridge Admin

Use Node 22.23.5. Run `npm ci` and `npm start`, then open http://localhost:4201/login. The default development API is http://localhost:3000/api.

## GitHub Pages

Set the repository Actions variable `API_BASE_URL` to the public HTTPS API base ending in `/api`. Both portals share the API and the browser origin `https://ziadal3tar.github.io`. Configure CORS on the backend.

Select GitHub Actions as the Pages publishing source. Push to `main` or dispatch the Pages workflow after changing the API variable. Set the same environment variable locally and run `npm run build:pages` to generate `dist/lmsadmin/browser`. Hash routes support bookmarks and refreshes under the repository prefix.
