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
