# Imposter Hunt Game

A multiplayer social deduction game where players must find the imposter among them.

## Features

- 🎮 Real-time multiplayer gameplay
- 🔐 Room-based system with secret keys
- 🎭 Random imposter selection
- 🗳️ In-game voting system
- 📱 Responsive design for mobile and desktop

## How to Play

1. **Create a Room**: One player creates a room and gets a unique room key
2. **Join the Room**: Other players join using the room key
3. **Get Your Word**: All players receive a word - except the imposter who gets a different word
4. **Discuss**: Players describe their word without saying it directly
5. **Vote**: Vote for who you think is the imposter
6. **Win**: Players win if they identify the imposter; imposter wins if they stay hidden

## Setup Instructions

### 1. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use an existing one)
3. Enable **Realtime Database**:

   - Go to Build > Realtime Database
   - Click "Create Database"
   - Start in **test mode** (for development)
   - Note the database URL

4. Get your Firebase configuration:
   - Go to Project Settings (gear icon)
   - Scroll down to "Your apps"
   - Click the web icon (</>)
   - Copy the configuration values

### 2. Configure the Game

1. Open `firebase-config.js`
2. Replace the placeholder values with your Firebase configuration:

```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id",
};
```

### 3. Database Rules (Optional - for production)

For production, update your Firebase Realtime Database rules:

```json
{
  "rules": {
    "rooms": {
      "$roomId": {
        ".read": true,
        ".write": true,
        ".indexOn": ["createdAt", "status"]
      }
    }
  }
}
```

### 4. Run the Game

Simply open `index.html` in a web browser. For best experience:

- Use a local server (e.g., Live Server extension in VS Code)
- Or deploy to a web hosting service

## Technologies Used

- HTML5
- CSS3
- JavaScript (ES6+)
- Firebase Realtime Database

## Game Rules

- Minimum 3 players required
- Maximum 10 players per room
- One random player is selected as the imposter
- Regular players get one word, imposter gets a similar but different word
- Players must find the imposter through discussion
- Voting determines the outcome

## File Structure

```
imposter-hunt/
├── index.html          # Main HTML file
├── style.css           # Styling
├── game.js             # Game logic
├── firebase-config.js  # Firebase configuration
└── README.md           # This file
```

## Tips for Playing

- **For Regular Players**: Describe your word specifically but don't make it too obvious
- **For the Imposter**: Listen carefully and try to blend in with vague descriptions
- **Discussion Phase**: Take turns describing your word to find inconsistencies

## Troubleshooting

- **"Firebase configuration is missing"**: Make sure you've updated `firebase-config.js` with your credentials
- **"Room not found"**: Check that the room key is entered correctly (case-sensitive)
- **Players can't join**: Ensure Firebase Realtime Database is enabled and rules allow read/write access

## License

Free to use and modify for personal and educational purposes.

Enjoy playing Imposter Hunt! 🕵️‍♂️
