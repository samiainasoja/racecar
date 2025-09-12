# Beachside Racetrack Information System

A real-time racetrack information system for Beachside Racetrack that manages race sessions, tracks lap times, and provides live information displays for spectators and race officials.

## Features

### Employee Interfaces (Password Protected)
- **Front Desk** (`/front-desk`) - Configure race sessions and manage drivers
- **Race Control** (`/race-control`) - Control race modes and manage race flow
- **Lap-line Tracker** (`/lap-line-tracker`) - Record lap times as cars cross the line

### Public Displays
- **Leader Board** (`/leader-board`) - Real-time race results and lap times
- **Next Race** (`/next-race`) - Upcoming race information for drivers
- **Race Countdown** (`/race-countdown`) - Live race timer and countdown
- **Race Flags** (`/race-flags`) - Current race status and safety flags

## Technology Stack

- **Backend**: Node.js with Express
- **Real-time Communication**: Socket.IO
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Data Persistence**: JSON file storage

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm

### Environment Variables
Before starting the server, you must set the following environment variables for access keys:

```bash
export RECEPTIONIST_KEY=your_receptionist_key_here
export OBSERVER_KEY=your_observer_key_here
export SAFETY_KEY=your_safety_key_here
```

### Installation
1. Clone the repository:
```bash
git clone https://gitea.kood.tech/johansebastianrodriguez/racetrack.git
cd racetrack
```

2. Install dependencies:
```bash
npm install
```

3. Set environment variables:
```bash
export RECEPTIONIST_KEY=8ded6076
export OBSERVER_KEY=662e0f6c
export SAFETY_KEY=a2d393bc
```

4. Start the server:
```bash
npm start
```

For development (1-minute races instead of 10-minute):
```bash
npm run dev
```

The server will start on port 3000 by default.

## Usage Guide

### 1. Front Desk - Race Session Management

**Access**: Navigate to `/front-desk` and enter the receptionist access key.

**Features**:
- Create new race sessions
- Add/remove drivers to sessions
- Assign car numbers to drivers
- Delete race sessions

**How to use**:
1. Enter the receptionist access key
2. Click "Create Session" to create a new race
3. Add drivers by entering their name and car number (1-8)
4. Remove drivers by clicking the "Remove" button
5. Delete entire sessions using the "Delete" button

### 2. Race Control - Safety Official Interface

**Access**: Navigate to `/race-control` and enter the safety official access key.

**Features**:
- Start races from available sessions
- Control race modes (Safe, Hazard, Danger, Finish)
- End races and sessions
- Monitor race timer

**How to use**:
1. Enter the safety official access key
2. Select a race session and click "Start Race"
3. Use the mode buttons to control race conditions:
   - **Safe** (Green): Normal racing conditions
   - **Hazard** (Yellow): Slow down, caution
   - **Danger** (Red): Stop immediately
   - **Finish** (Checkered): Return to pit lane
4. Click "End Race" when the timer expires or to finish early
5. Click "End Session" when all cars have returned to pit lane

### 3. Lap-line Tracker - Observer Interface

**Access**: Navigate to `/lap-line-tracker` and enter the observer access key.

**Features**:
- Record lap times for each car
- View current lap counts
- Monitor race status

**How to use**:
1. Enter the observer access key
2. Wait for a race to be started
3. Click the car number button each time that car crosses the lap line
4. Monitor the current lap times and counts
5. Buttons become disabled when race ends

### 4. Public Displays

#### Leader Board (`/leader-board`)
- Shows real-time race results
- Displays fastest lap times
- Updates automatically as cars complete laps
- Shows race timer and current mode

#### Next Race (`/next-race`)
- Shows upcoming race information
- Displays driver assignments and car numbers
- Shows "Proceed to Paddock" message when race is starting

#### Race Countdown (`/race-countdown`)
- Large countdown timer for current race
- Shows race mode with color coding
- Full-screen optimized for large displays

#### Race Flags (`/race-flags`)
- Full-screen flag display
- Shows current race mode with appropriate colors
- Designed for track-side displays

## Race Flow

1. **Setup**: Receptionist creates race sessions and adds drivers
2. **Preparation**: Drivers check the "Next Race" display for their assignments
3. **Start**: Safety Official starts the race from Race Control
4. **Racing**: Lap-line Observer records lap times, Safety Official controls race modes
5. **Finish**: Race automatically ends after 10 minutes or when manually ended
6. **Cleanup**: Safety Official ends the session when all cars return to pit lane

## Race Modes

- **Safe** (Green): Normal racing conditions - drivers can race at full speed
- **Hazard** (Yellow): Caution conditions - drivers must slow down
- **Danger** (Red): Stop conditions - drivers must stop immediately
- **Finish** (Checkered): Race finished - drivers must return to pit lane

## Data Persistence

The system automatically saves all data to `data.json` in the project root. This includes:
- Race sessions and driver assignments
- Current race state and timing
- Lap times and counts
- Race mode and status

Data persists across server restarts, allowing the system to maintain state.

## Security

- Employee interfaces require access keys set via environment variables
- Access keys are validated before allowing any race control operations
- Failed authentication attempts have a 500ms delay to prevent brute force
- Public displays require no authentication

## Development

### Project Structure
```
racetrack/
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── data.json             # Persistent data storage
├── README.md             # This file
└── public/               # Frontend files
    ├── index.html        # Main landing page
    ├── front-desk.html   # Receptionist interface
    ├── race-control.html # Safety official interface
    ├── lap-line-tracker.html # Observer interface
    ├── leader-board.html # Public leader board
    ├── next-race.html    # Next race display
    ├── race-countdown.html # Countdown display
    └── race-flags.html   # Flag display
```

### Adding Features
- All real-time communication uses Socket.IO
- Server state is managed in `raceData` object
- Frontend interfaces listen for `stateUpdate` events
- Data is automatically persisted to JSON file

## Troubleshooting

### Server won't start
- Ensure all required environment variables are set
- Check that port 3000 is available
- Verify Node.js and npm are installed

### Interfaces not updating
- Check browser console for JavaScript errors
- Verify Socket.IO connection is established
- Ensure server is running and accessible

### Access denied
- Verify correct access keys are set in environment variables
- Check that the correct key is being entered in the interface
- Wait 500ms between failed authentication attempts

## License

MIT License - See LICENSE file for details.

## Support

For issues or questions, please contact the development team or create an issue in the repository.
