const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Environment variables for access keys
const RECEPTIONIST_KEY = process.env.RECEPTIONIST_KEY;
const OBSERVER_KEY = process.env.OBSERVER_KEY;
const SAFETY_KEY = process.env.SAFETY_KEY;

// Check if all access keys are defined
if (!RECEPTIONIST_KEY || !OBSERVER_KEY || !SAFETY_KEY) {
  console.error('Error: Missing required environment variables');
  console.error('Please set the following environment variables:');
  console.error('  RECEPTIONIST_KEY - Access key for front desk interface');
  console.error('  OBSERVER_KEY - Access key for lap-line tracker interface');
  console.error('  SAFETY_KEY - Access key for race control interface');
  console.error('');
  console.error('Example:');
  console.error('  export RECEPTIONIST_KEY=8ded6076');
  console.error('  export OBSERVER_KEY=662e0f6c');
  console.error('  export SAFETY_KEY=a2d393bc');
  console.error('  npm start');
  process.exit(1);
}

// Race duration (10 minutes in production, 1 minute in dev)
const RACE_DURATION = parseInt(process.env.RACE_DURATION) || 600000; // 10 minutes default

// Data persistence file
const DATA_FILE = path.join(__dirname, 'data.json');

// Load persistent data
let raceData = {
  sessions: [],
  currentSession: null,
  raceMode: 'Danger', // Safe, Hazard, Danger, Finish
  raceStartTime: null,
  raceEndTime: null,
  lapTimes: {},
  currentLaps: {},
  previousLapTimes: {}, // Track previous lap crossing times
  isRaceActive: false
};

// Load data from file if it exists
if (fs.existsSync(DATA_FILE)) {
  try {
    const savedData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    raceData = { ...raceData, ...savedData };
  } catch (error) {
    console.error('Error loading saved data:', error);
  }
}

// Save data to file
function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(raceData, null, 2));
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes for different interfaces
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/front-desk', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'front-desk.html'));
});

app.get('/race-control', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'race-control.html'));
});

app.get('/lap-line-tracker', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'lap-line-tracker.html'));
});

app.get('/leader-board', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'leader-board.html'));
});

app.get('/next-race', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'next-race.html'));
});

app.get('/race-countdown', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'race-countdown.html'));
});

app.get('/race-flags', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'race-flags.html'));
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Send current state to new client
  socket.emit('stateUpdate', raceData);

  // Authentication for employee interfaces
  socket.on('authenticate', (data) => {
    const { interface, accessKey } = data;
    let isValid = false;

    switch (interface) {
      case 'front-desk':
        isValid = accessKey === RECEPTIONIST_KEY;
        break;
      case 'race-control':
        isValid = accessKey === SAFETY_KEY;
        break;
      case 'lap-line-tracker':
        isValid = accessKey === OBSERVER_KEY;
        break;
    }

    if (isValid) {
      socket.authenticated = true;
      socket.interface = interface;
      socket.emit('authenticated', { success: true });
      console.log(`Client ${socket.id} authenticated for ${interface}`);
    } else {
      // Wait 500ms before responding with error
      setTimeout(() => {
        socket.emit('authenticated', { success: false, error: 'Invalid access key' });
      }, 500);
    }
  });

  // Front desk operations
  socket.on('createSession', (data) => {
    if (!socket.authenticated || socket.interface !== 'front-desk') return;

    const session = {
      id: uuidv4(),
      drivers: data.drivers || [],
      createdAt: new Date().toISOString()
    };

    raceData.sessions.push(session);
    saveData();
    io.emit('stateUpdate', raceData);
  });

  socket.on('updateSession', (data) => {
    if (!socket.authenticated || socket.interface !== 'front-desk') return;

    const sessionIndex = raceData.sessions.findIndex(s => s.id === data.sessionId);
    if (sessionIndex !== -1) {
      // Prevent editing of sessions that have already finished
      if (raceData.sessions[sessionIndex].finishedAt) {
        socket.emit('error', {
          message: 'Cannot edit a session that has already finished.'
        });
        return;
      }
      // Check if this session is currently active (race is running)
      const isCurrentSession = raceData.currentSession && raceData.currentSession.id === data.sessionId;
      // Allow edits while the race is in 'Safe' pre-start mode, but block edits once the race is actively running
      if (isCurrentSession && raceData.isRaceActive && raceData.raceMode !== 'Safe') {
        socket.emit('error', { 
          message: 'Cannot edit drivers during an active race. Please wait for the race to finish.' 
        });
        return;
      }

      // Check for duplicate driver names only in active/upcoming sessions
      if (data.updates.drivers) {
        const activeDrivers = [];
        raceData.sessions.forEach((session, index) => {
          if (index !== sessionIndex && !session.finishedAt) {
            activeDrivers.push(...session.drivers.map(d => d.name.toLowerCase()));
          }
        });
        
        const newDrivers = data.updates.drivers.map(d => d.name.toLowerCase());
        const duplicates = newDrivers.filter(name => activeDrivers.includes(name));
        
        if (duplicates.length > 0) {
          socket.emit('error', { 
            message: `Driver name(s) already exist in active/upcoming races: ${duplicates.join(', ')}. Please use different names.` 
          });
          return;
        }
      }
      
      raceData.sessions[sessionIndex] = { ...raceData.sessions[sessionIndex], ...data.updates };
      saveData();
      io.emit('stateUpdate', raceData);
    }
  });

  socket.on('deleteSession', (data) => {
  if (!socket.authenticated || socket.interface !== 'front-desk') return;

  // Check if this session is currently active (race is running)
  const isCurrentSession = raceData.currentSession && raceData.currentSession.id === data.sessionId;
  if (isCurrentSession && raceData.isRaceActive) {
    socket.emit('error', { 
      message: 'Cannot delete a session during an active race. Please wait for the race to finish.' 
    });
    return;
  }

  // Also prevent deletion if this is the next upcoming session and a race is active
  const upcomingSessions = raceData.sessions.filter(session => 
    session.id !== (raceData.currentSession?.id) && 
    session.drivers && 
    session.drivers.length > 0
  );
  
  const isNextUpcomingSession = upcomingSessions.length > 0 && upcomingSessions[0].id === data.sessionId;
  if (isNextUpcomingSession && raceData.isRaceActive) {
    socket.emit('error', { 
      message: 'Cannot delete the next upcoming session during an active race.' 
    });
    return;
  }

  raceData.sessions = raceData.sessions.filter(s => s.id !== data.sessionId);
  saveData();
  io.emit('stateUpdate', raceData);
});

  // Race control operations
  socket.on('startRace', (data) => {
    // Only allow authenticated Race Control sockets to start a race
    if (!socket.authenticated || socket.interface !== 'race-control') {
      // Inform the caller that they are not authorized
      socket.emit('error', { message: 'Not authorized to start races. Start races from Race Control only.' });
      console.warn(`Unauthorized startRace attempt from socket ${socket.id} (interface=${socket.interface})`);
      return;
    }

    // Prevent starting if a race is already active
    if (raceData.isRaceActive) {
      socket.emit('error', { message: 'A race is already active. End the current race before starting another.' });
      return;
    }

    const session = raceData.sessions.find(s => s.id === data.sessionId);
    if (session) {
      // Prevent starting a session that is already finished
      if (session.finishedAt) {
        socket.emit('error', { message: 'Cannot start a session that has already finished.' });
        return;
      }
      raceData.currentSession = session;
      raceData.raceMode = 'Safe';
      raceData.raceStartTime = Date.now();
      raceData.raceEndTime = raceData.raceStartTime + RACE_DURATION;
      raceData.isRaceActive = true;
      raceData.lapTimes = {};
      raceData.currentLaps = {};
      raceData.previousLapTimes = {};

      // Initialize lap tracking for each driver
      session.drivers.forEach((driver, index) => {
        raceData.lapTimes[driver.carNumber] = null;
        raceData.currentLaps[driver.carNumber] = 0;
        raceData.previousLapTimes[driver.carNumber] = null;
      });

      saveData();
      io.emit('stateUpdate', raceData);
    }
  });

  socket.on('setRaceMode', (data) => {
    if (!socket.authenticated || socket.interface !== 'race-control') return;

    if (raceData.raceMode !== 'Finish') {
      raceData.raceMode = data.mode;
      saveData();
      io.emit('stateUpdate', raceData);
    }
  });

  socket.on('endRace', () => {
    if (!socket.authenticated || socket.interface !== 'race-control') return;

    // End the current race and archive the session
    raceData.raceMode = 'Finish';
    raceData.isRaceActive = false;
    if (raceData.currentSession && raceData.currentSession.id) {
      const idx = raceData.sessions.findIndex(s => s.id === raceData.currentSession.id);
      if (idx !== -1) {
        raceData.sessions[idx] = { ...raceData.sessions[idx], finishedAt: new Date().toISOString() };
      }
      raceData.currentSession = null;
    }
    saveData();
    io.emit('stateUpdate', raceData);
  });

  socket.on('endSession', () => {
  if (!socket.authenticated || socket.interface !== 'race-control') return;
  // When ending a session, do NOT remove it from the sessions list automatically.
  // Sessions should only be deleted when an explicit deleteSession command is issued by the receptionist.
  // We simply clear the currentSession pointer and reset race state so the session remains available in the archive.
  raceData.currentSession = null;
  raceData.raceMode = 'Danger';
  raceData.isRaceActive = false;
  raceData.raceStartTime = null;
  raceData.raceEndTime = null;
  raceData.lapTimes = {};
  raceData.currentLaps = {};
  raceData.previousLapTimes = {};

  saveData();
  io.emit('stateUpdate', raceData);
});

  // Lap tracking
  socket.on('recordLap', (data) => {
    if (!socket.authenticated || socket.interface !== 'lap-line-tracker') return;
    if (!raceData.isRaceActive || raceData.raceMode === 'Finish') return;

    const { carNumber } = data;
    const currentTime = Date.now();

    // Increment lap count (crossing recorded)
    raceData.currentLaps[carNumber] = (raceData.currentLaps[carNumber] || 0) + 1;

    // Calculate lap time only if we have a previous crossing timestamp.
    // This avoids treating the very first crossing as a full lap time
    // measured from race start; instead the first crossing initializes
    // the timer for subsequent lap duration calculations.
    const previousLapTime = raceData.previousLapTimes[carNumber];
    if (previousLapTime) {
      const lapTime = currentTime - previousLapTime;
      // Update fastest lap if this is faster
      if (!raceData.lapTimes[carNumber] || lapTime < raceData.lapTimes[carNumber]) {
        raceData.lapTimes[carNumber] = lapTime;
      }
    } else {
      // First crossing: do NOT set a lap time yet. The next crossing will
      // produce the duration between crossings (a true lap time).
      // (previousLapTimes will be set below)
    }

    // Store current time as previous lap time for next calculation
    raceData.previousLapTimes[carNumber] = currentTime;

    saveData();
    io.emit('stateUpdate', raceData);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Race timer
setInterval(() => {
  if (raceData.isRaceActive && raceData.raceEndTime && Date.now() >= raceData.raceEndTime) {
    // Mark race as finished, archive the current session with a finished timestamp,
    // clear active race state so front-desk no longer treats it as current.
    raceData.raceMode = 'Finish';
    raceData.isRaceActive = false;
    raceData.raceStartTime = null;
    raceData.raceEndTime = null;
    
    // Mark the session in sessions[] as finishedAt so it can be filtered from upcoming lists
    if (raceData.currentSession && raceData.currentSession.id) {
      const idx = raceData.sessions.findIndex(s => s.id === raceData.currentSession.id);
      if (idx !== -1) {
        raceData.sessions[idx] = { ...raceData.sessions[idx], finishedAt: new Date().toISOString() };
      }
      // clear the current session pointer and all race state
      raceData.currentSession = null;
      raceData.lapTimes = {};
      raceData.currentLaps = {};
      raceData.previousLapTimes = {};
    }
    saveData();
    io.emit('stateUpdate', raceData);
  }
}, 1000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Racetrack Info System running on port ${PORT}`);
  console.log('Available interfaces:');
  console.log(`  Front Desk: http://localhost:${PORT}/front-desk`);
  console.log(`  Race Control: http://localhost:${PORT}/race-control`);
  console.log(`  Lap-line Tracker: http://localhost:${PORT}/lap-line-tracker`);
  console.log(`  Leader Board: http://localhost:${PORT}/leader-board`);
  console.log(`  Next Race: http://localhost:${PORT}/next-race`);
  console.log(`  Race Countdown: http://localhost:${PORT}/race-countdown`);
  console.log(`  Race Flags: http://localhost:${PORT}/race-flags`);
});
