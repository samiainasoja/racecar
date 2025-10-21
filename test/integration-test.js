const io = require('socket.io-client');
const assert = require('assert');

const FRONT_URL = 'http://localhost:3000';
const RECEPTIONIST_KEY = process.env.RECEPTIONIST_KEY || 'test-reception';
const SAFETY_KEY = process.env.SAFETY_KEY || 'test-safety';

function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }

(async function(){
  console.log('Starting integration test...');

  const front = io(FRONT_URL);
  await new Promise(resolve=>front.once('connect', resolve));

  // Authenticate as front-desk
  front.emit('authenticate', { interface: 'front-desk', accessKey: RECEPTIONIST_KEY });
  await new Promise(resolve=>front.once('authenticated', resolve));

  // Create a session
  const sessionCreated = new Promise(resolve=>{
    front.once('stateUpdate', (data)=>{
      const s = data.sessions[data.sessions.length-1];
      resolve(s);
    });
  });
  front.emit('createSession', { drivers: [{ name: 'Alice', carNumber: 1 }] });
  const session = await sessionCreated;
  console.log('Created session', session.id);

  // Authenticate race-control client
  const rc = io(FRONT_URL);
  await new Promise(resolve=>rc.once('connect', resolve));
  rc.emit('authenticate', { interface: 'race-control', accessKey: SAFETY_KEY });
  await new Promise(resolve=>rc.once('authenticated', resolve));

  // Start the race
  rc.emit('startRace', { sessionId: session.id });
  // Wait a moment for server to update
  await wait(200);

  // Attempt to edit the session while active - should receive an error event
  let receivedError = false;
  const errHandler = (d)=>{ if (d && d.message) receivedError = true; };
  front.on('error', errHandler);
  front.emit('updateSession', { sessionId: session.id, updates: { drivers: [{ name: 'Alice', carNumber: 1 }, { name: 'Bob', carNumber: 2 }] } });

  await wait(200);
  assert(receivedError, 'Expected server to reject edit while race active');
  front.off('error', errHandler);
  console.log('Edit-block during active race: OK');

  // End the race (manually)
  rc.emit('endRace');
  await wait(200);

  // Verify session is marked finished in stateUpdate
  const state = await new Promise(resolve=> front.once('stateUpdate', resolve));
  const archived = state.sessions.find(s=>s.id===session.id && s.finishedAt);
  assert(archived, 'Expected session to be archived with finishedAt');
  console.log('Session archived on end: OK');

  front.disconnect(); rc.disconnect();
  console.log('Integration test passed');
  process.exit(0);
})();
