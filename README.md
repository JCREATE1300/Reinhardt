# Reinhardt

## Run the desktop game

Install [Node.js 26.14.0](https://nodejs.org/) (the version is also recorded
in `.nvmrc`), then run:

```sh
npm ci
npm start
```

Node 26 is used for project tooling and builds. Electron bundles its own Node
runtime for the desktop app, so changing the system Node version does not
change the game's runtime.

The game opens fullscreen without a title bar, browser controls, or menu. To
build an installer for the current platform, run `npm run dist`; output is
written to `dist/`.

The GitHub Actions workflow also builds a Windows installer on pushes, pull
requests, and manual runs. Download it from the workflow run's
`windows-installer` artifact.

Tailwind CSS, Three.js, and the Inter/Cinzel fonts are bundled locally, so the
installed game can run without an internet connection.