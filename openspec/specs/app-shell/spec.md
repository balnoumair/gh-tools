# App Shell Specification

## Purpose

Define the Electron shell for PR Pulse: app lifecycle, the menubar tray + popover, the desktop Review window, deep links, and the renderer IPC boundary. The application is a macOS-oriented menu bar app that opens a compact pull request popover from the tray and a full-size two-pane Review window ("Pulse") on demand.

## Requirements

### Requirement: Menu bar app lifecycle

The system SHALL run as a tray/menu bar application and SHALL remain alive when windows are closed.

#### Scenario: App starts on macOS

- **WHEN** the app starts on macOS
- **THEN** the dock icon SHALL be set from the Pulse `.icns` (PNG fallback) and then hidden
- **AND** the popover window SHALL be created before the tray icon
- **AND** the tray icon SHALL be a template image so macOS recolors it for the menu bar

#### Scenario: All windows are closed

- **WHEN** all app windows are closed
- **THEN** the app SHALL continue running in the menu bar
- **AND** background polling SHALL stop only when the app quits

#### Scenario: Second instance is launched

- **WHEN** a second app instance starts
- **THEN** the second instance SHALL quit immediately (single-instance lock)
- **AND** any `gh-viewer://` deep links in its argv SHALL be handled by the first instance

### Requirement: Tray icon behavior

The tray icon SHALL toggle the popover on click and expose a context menu on right-click.

#### Scenario: User clicks the tray icon while the popover is hidden

- **WHEN** the user clicks the tray icon while the popover is hidden
- **THEN** the app SHALL position the popover centered under the tray icon
- **AND** the horizontal position SHALL be clamped inside the nearest display work area
- **AND** the app SHALL show and focus the popover

#### Scenario: User clicks the tray icon while the popover is visible

- **WHEN** the user clicks the tray icon while the popover is visible
- **THEN** the app SHALL hide the popover

#### Scenario: User right-clicks the tray icon

- **WHEN** the user right-clicks the tray icon
- **THEN** a context menu SHALL open with "Open Pulse" (opens the Review window) and "Quit PR Pulse"

### Requirement: Popover window

The system SHALL show a frameless, fixed-size popover window for the tray experience.

#### Scenario: Popover window is created

- **WHEN** the popover window is created
- **THEN** it SHALL be 380×520, frameless, non-resizable, non-movable, and excluded from the taskbar
- **AND** on macOS it SHALL be transparent with menu vibrancy
- **AND** it SHALL load the renderer in `tray` mode

#### Scenario: Popover loses focus

- **WHEN** the popover blurs
- **THEN** the app SHALL hide the popover

### Requirement: Review window

The system SHALL provide a single desktop Review window ("Pulse") for the two-pane review experience.

#### Scenario: Review window is requested

- **WHEN** the Review window is opened (tray menu "Open Pulse" or a deep link)
- **THEN** the app SHALL show the dock icon and apply the Pulse dock image
- **AND** SHALL create the window if none exists, otherwise show and focus the existing window
- **AND** SHALL load the renderer in `full` mode

#### Scenario: Review window sizing and chrome

- **WHEN** the Review window is created
- **THEN** it SHALL be 1280×820 with a minimum size of 800×600
- **AND** it SHALL be resizable, use the hidden-inset (traffic lights) title bar style, and use under-window vibrancy

#### Scenario: Review window is closed

- **WHEN** the Review window closes
- **THEN** the dock icon SHALL be hidden again
- **AND** the app SHALL keep running in the menu bar

### Requirement: Repo deep links

The system SHALL register the `gh-viewer://` protocol and open repositories in the Review window from `gh-viewer://repo?path=…&name=…` URLs.

#### Scenario: Deep link arrives while the app is running

- **WHEN** a `gh-viewer://repo` URL is received (open-url event or second-instance argv)
- **THEN** the app SHALL parse the repo path and name (falling back to the path basename for the name)
- **AND** SHALL record the repo in the shared recents file
- **AND** SHALL open or focus the Review window and deliver the repo to the renderer over the open-repo IPC channel

#### Scenario: Deep link arrives before the app is ready

- **WHEN** a deep link is received before Electron's ready event
- **THEN** the repo SHALL be queued and opened once the app is ready

#### Scenario: Deep link URL is invalid

- **WHEN** the URL has a different protocol or host, or is missing the `path` parameter
- **THEN** the deep link SHALL be ignored

### Requirement: Mode-specific renderer boot

The renderer SHALL choose the active experience from the `mode` query parameter.

#### Scenario: Renderer loads in tray mode

- **WHEN** the renderer receives `mode=tray` or no mode
- **THEN** it SHALL render the popover (PR Pulse tray) experience

#### Scenario: Renderer loads in full mode

- **WHEN** the renderer receives `mode=full`
- **THEN** it SHALL render the Review experience
- **AND** SHALL treat `repoPath`/`repoName` query parameters, when present, as an initial repository to record in recents

### Requirement: Secure preload API boundary

The system SHALL expose renderer capabilities through a context-isolated preload API.

#### Scenario: Renderer calls main-process behavior

- **WHEN** renderer code needs GitHub, app, Git, settings, or editor functionality
- **THEN** it SHALL use `window.electronAPI`
- **AND** the preload SHALL invoke named IPC channels
- **AND** Node integration SHALL remain disabled and context isolation enabled in all renderer windows

### Requirement: External URL opening

The system SHALL open external GitHub or web URLs through the Electron shell.

#### Scenario: Renderer requests an external URL

- **WHEN** the renderer invokes the open-external command with a URL
- **THEN** the main process SHALL pass the URL to Electron shell external opening
