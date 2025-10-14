#!/bin/bash

echo "Starting ngrok tunnel on port $PORT..."
# Start the Beachside Racetrack server and ngrok tunnel

PORT=3000

# Set required environment variables
export RECEPTIONIST_KEY=8ded6076
export OBSERVER_KEY=662e0f6c
export SAFETY_KEY=a2d393bc

# Kill any existing ngrok processes to avoid tunnel conflicts
if pgrep ngrok > /dev/null; then
	echo "Stopping existing ngrok processes..."
	pkill ngrok
	sleep 2
fi

# Start the server in the foreground for easier debugging
echo "Starting the server on port $PORT..."
RECEPTIONIST_KEY=8ded6076 OBSERVER_KEY=662e0f6c SAFETY_KEY=a2d393bc npm run dev &
SERVER_PID=$!

# Wait for the server to start
sleep 5

# Start ngrok in the foreground
echo "Starting ngrok tunnel on port $PORT..."
ngrok http $PORT

# When ngrok exits, stop the server
echo "Stopping the server..."
kill $SERVER_PID
