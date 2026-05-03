# Knowledge Hub

## Prerequisites

- Git - [Download & Install Git](https://git-scm.com/downloads).
- Node.js - [Download & Install Node.js](https://nodejs.org/en/download/) and the npm package manager.

## Downloading

```
git clone {repository URL}
```

## Installing NPM modules

```
npm install
```

## Running application

```
npm start
```

After starting the app on port (4000 as default) you can open
in your browser OpenAPI documentation by typing http://localhost:4000/doc/.
For more information about OpenAPI/Swagger please visit https://swagger.io/.

## Running with Docker

### Prerequisites

- [Docker](https://docs.docker.com/engine/install/) installed
- Copy `.env.example` to `.env` and fill in the values

### Start all services

```bash
docker-compose up --build
```

The API will be available at http://localhost:4000  
OpenAPI docs: http://localhost:4000/doc/

### Start with Adminer (database UI)

```bash
docker-compose --profile debug up --build
```

Adminer UI will be available at http://localhost:8080

### Docker Hub

The application image is published at:  
**https://hub.docker.com/r/mkovbasiuk/knowledge-hub**

```bash
docker pull mkovbasiuk/knowledge-hub:latest
```

## Testing

After application running open new terminal and enter:

To run all tests without authorization

```
npm run test
```

To run only one of all test suites

```
npm run test -- <path to suite>
```

To run all test with authorization

```
npm run test:auth
```

To run only specific test suite with authorization

```
npm run test:auth -- <path to suite>
```

To run refresh token tests

```
npm run test:refresh
```

To run RBAC (role-based access control) tests

```
npm run test:rbac
```

### Auto-fix and format

```
npm run lint
```

```
npm run format
```

### Debugging in VSCode

Press <kbd>F5</kbd> to debug.

For more information, visit: https://code.visualstudio.com/docs/editor/debugging

---

## AI Integration (Google Gemini)

The API includes AI-powered endpoints powered by the **Google Gemini** free-tier API (`gemini-2.5-flash` model by default).

### How to obtain a Gemini API key

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with a Google account
3. Click on **"Get Started"**
4. Click on **"Get API Key"** on left sidebar
5. Click on **"Create API key"**
6. Enter a name for your API key, choose a project and click **"Create key"**
7. Copy the generated key

> **Note:** The free tier has usage quotas. Regional availability may vary.

### Environment variables

Add the following to your `.env` file (copy from `.env.example`):

```dotenv
GEMINI_API_KEY=AIza...          # your API key from Google AI Studio
GEMINI_API_BASE_URL=https://generativelanguage.googleapis.com
GEMINI_MODEL=gemini-2.5-flash   # or another available model
AI_RATE_LIMIT_RPM=20            # max requests per minute to AI endpoints
AI_CACHE_TTL_SEC=300            # response cache TTL in seconds (5 min default)
```

### Known limitations

- **Free-tier quotas:** `gemini-2.5-flash` is limited to 10 requests per minute and 250 requests per day on the free tier. The app's own rate limiter (`AI_RATE_LIMIT_RPM`) adds a second layer of protection, but the underlying Gemini quota is enforced by Google.
- **Latency:** Cold responses typically take 1–4 seconds depending on article length and prompt complexity. Cached responses are instant.
- **Regional availability:** Gemini API access may be restricted in certain regions. If you encounter auth or connectivity errors, verify your region is supported at [Google AI Studio](https://aistudio.google.com).
- **Context window:** Very long articles may be truncated by the model's context window limits.
- **Response caching:** The in-memory cache resets on server restart. Responses are cached by `articleId + updatedAt + request params`, so editing an article automatically invalidates its cached AI responses.
