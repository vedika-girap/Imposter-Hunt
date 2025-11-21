// Game state
let currentUser = null;
let currentRoom = null;
let database = null;
let isHost = false;
let heartbeatInterval = null;
let healthCheckInterval = null;
let connectedListener = null;

// Sound Manager
const sounds = {
    enabled: true,
    context: null,
    initialized: false,
    backgroundOscillators: [],
    backgroundGain: null,
    
    init() {
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
        }
        // Resume context if suspended (browser autoplay policy)
        if (this.context.state === 'suspended') {
            this.context.resume();
        }
        this.initialized = true;
    },
    
    async playTone(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this.enabled) return;
        
        try {
            this.init();
            
            // Ensure context is running
            if (this.context.state === 'suspended') {
                await this.context.resume();
            }
            
            const oscillator = this.context.createOscillator();
            const gainNode = this.context.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.context.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = type;
            gainNode.gain.value = volume;
            
            oscillator.start(this.context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration);
            oscillator.stop(this.context.currentTime + duration);
        } catch (error) {
            console.error('Sound playback error:', error);
        }
    },
    
    startBackgroundMusic() {
        if (!this.enabled) return;
        this.stopBackgroundMusic(); // Stop any existing background music
        
        try {
            this.init();
            
            console.log('Starting background music, context state:', this.context.state);
            
            // Ensure context is running
            if (this.context.state === 'suspended') {
                this.context.resume().then(() => {
                    console.log('AudioContext resumed');
                    this.createBackgroundOscillators();
                });
            } else {
                this.createBackgroundOscillators();
            }
        } catch (error) {
            console.error('Background music error:', error);
        }
    },
    
    createBackgroundOscillators() {
        try {
            // Create a spooky ambient background
            this.backgroundGain = this.context.createGain();
            this.backgroundGain.gain.value = 0.08; // Very low volume for ambience
            this.backgroundGain.connect(this.context.destination);
            
            // Low ominous drone
            const drone1 = this.context.createOscillator();
            drone1.type = 'sine';
            drone1.frequency.value = 55; // Low A
            drone1.connect(this.backgroundGain);
            drone1.start();
            this.backgroundOscillators.push(drone1);
            
            // Slightly higher drone for depth
            const drone2 = this.context.createOscillator();
            drone2.type = 'triangle';
            drone2.frequency.value = 82.5; // E
            drone2.connect(this.backgroundGain);
            drone2.start();
            this.backgroundOscillators.push(drone2);
            
            // Very low rumble
            const drone3 = this.context.createOscillator();
            drone3.type = 'sawtooth';
            drone3.frequency.value = 27.5; // Very low A
            drone3.connect(this.backgroundGain);
            drone3.start();
            this.backgroundOscillators.push(drone3);
            
            console.log('Background music oscillators started:', this.backgroundOscillators.length);
        } catch (error) {
            console.error('Error creating oscillators:', error);
        }
    },
    
    stopBackgroundMusic() {
        try {
            this.backgroundOscillators.forEach(osc => {
                try {
                    osc.stop();
                } catch (e) {
                    // Oscillator might already be stopped
                }
            });
            this.backgroundOscillators = [];
            if (this.backgroundGain) {
                this.backgroundGain.disconnect();
                this.backgroundGain = null;
            }
            console.log('Background music stopped');
        } catch (error) {
            console.error('Error stopping background music:', error);
        }
    },
    
    roomJoin() {
        console.log('Playing roomJoin sound');
        this.playTone(440, 0.2, 'sine', 0.2);
        setTimeout(() => this.playTone(554, 0.2, 'sine', 0.2), 100);
    },
    
    gameStart() {
        console.log('Playing gameStart sound');
        this.playTone(330, 0.15, 'triangle', 0.25);
        setTimeout(() => this.playTone(440, 0.15, 'triangle', 0.25), 150);
        setTimeout(() => this.playTone(554, 0.3, 'triangle', 0.25), 300);
    },
    
    voteCast() {
        console.log('Playing voteCast sound');
        this.playTone(600, 0.1, 'square', 0.15);
    },
    
    reveal() {
        console.log('Playing reveal sound');
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                this.playTone(220 + (i * 110), 0.15, 'sawtooth', 0.2);
            }, i * 100);
        }
    },
    
    win() {
        // Triumphant victory fanfare
        const notes = [523, 659, 784, 1047, 1319]; // C, E, G, C, E (major chord progression)
        notes.forEach((note, i) => {
            setTimeout(() => this.playTone(note, 0.3, 'sine', 0.3), i * 120);
        });
        // Add a final celebratory chord
        setTimeout(() => {
            this.playTone(523, 0.5, 'triangle', 0.2);
            this.playTone(659, 0.5, 'triangle', 0.2);
            this.playTone(784, 0.5, 'triangle', 0.2);
        }, 600);
    },
    
    lose() {
        // Ominous descending tones with horror vibe
        const notes = [440, 415, 392, 370, 349, 330, 294, 277]; // Chromatic descent
        notes.forEach((note, i) => {
            setTimeout(() => this.playTone(note, 0.35, 'sawtooth', 0.25), i * 180);
        });
        // Add low rumble at the end
        setTimeout(() => {
            this.playTone(55, 1.2, 'square', 0.3);
        }, 1500);
    },
    
    imposterWins() {
        // Evil victory - creepy ascending/descending pattern
        const pattern = [220, 233, 220, 196, 220, 185, 220, 165];
        pattern.forEach((note, i) => {
            setTimeout(() => this.playTone(note, 0.25, 'sawtooth', 0.3), i * 150);
        });
        // Add unsettling low frequencies
        setTimeout(() => {
            this.playTone(82.5, 0.8, 'square', 0.25);
            this.playTone(55, 0.8, 'triangle', 0.2);
        }, 1300);
    },
    
    playersWin() {
        // Heroic victory - major key celebration
        const melody = [659, 784, 880, 1047, 880, 784, 1047];
        melody.forEach((note, i) => {
            setTimeout(() => this.playTone(note, 0.25, 'sine', 0.28), i * 110);
        });
        // Final triumphant chord
        setTimeout(() => {
            this.playTone(523, 0.6, 'triangle', 0.25);
            this.playTone(659, 0.6, 'triangle', 0.25);
            this.playTone(784, 0.6, 'sine', 0.25);
        }, 850);
    },
    
    eerie() {
        console.log('Playing eerie sound');
        this.playTone(110, 1.5, 'triangle', 0.15);
        setTimeout(() => this.playTone(130, 1.5, 'sine', 0.1), 200);
    },
    
    toggle() {
        this.enabled = !this.enabled;
        console.log('Sound toggled:', this.enabled);
        return this.enabled;
    }
};

// Word pairs (regular word and imposter word)
const wordPairs = [
    
    // Indian Slang & Street Words
    { regular: "JUGAAD", imposter: "SHORTCUT" },
    { regular: "BINDAAS", imposter: "FEARLESS" },
    { regular: "FOKAT", imposter: "BONUS" },
    { regular: "TIMEPASS", imposter: "SCROLLING" },
    { regular: "GUPSHUP", imposter: "WHISPERS" },
    { regular: "CHAPRI", imposter: "DRIP" },
    { regular: "DHOKEBAAZ", imposter: "PLOTTER" },
    { regular: "LUKKHA", imposter: "BENCHWARMER" },
    { regular: "TAPORI", imposter: "NOISY" },
    { regular: "CHOMU", imposter: "POTATO" },
    { regular: "BAKLOL", imposter: "CLOWN" },
    { regular: "FATTU", imposter: "TREMBLE" },
    { regular: "NAUTANKI", imposter: "SPOTLIGHT" },
    { regular: "CHAPPALJABARI", imposter: "SERMON" },
    { regular: "BAKWAAS", imposter: "STATIC" },
    { regular: "TAANGADANA", imposter: "INTERRUPT" },
    { regular: "KADAK", imposter: "BOLD" },
    { regular: "JHAKAAS", imposter: "PREMIUM" },
    { regular: "PAKKA", imposter: "SEALED" },
    { regular: "DHINCHAK", imposter: "BLING" },
    { regular: "BANDAR", imposter: "ACROBAT" },
    { regular: "KHICHDI", imposter: "MEDLEY" },
    { regular: "CHILLAR", imposter: "CRUMBS" },
    { regular: "DHASU", imposter: "THUNDER" },
    { regular: "PAKAO", imposter: "DRAGGING" },
    { regular: "DHAMAAL", imposter: "BLAST" },
    { regular: "JHAGDA", imposter: "SPARKS" },
    { regular: "BHUKKAD", imposter: "BEAST" },
    { regular: "VEELA", imposter: "IDLING" },
    { regular: "PHATPHATIYA", imposter: "RUSTBUCKET" },
    { regular: "PADHAKU", imposter: "OWL" },
    { regular: "DABBA", imposter: "CARRIER" },
    { regular: "CHUGLI", imposter: "LEAK" },
    { regular: "JHALLA", imposter: "FRENZY" },
    { regular: "SENTI", imposter: "TEARBURST" },
    { regular: "HAWABAAZI", imposter: "INFLATED" },
    { regular: "JHOL", imposter: "TANGLE" },
    { regular: "FENKNA", imposter: "STRETCHING" },
    { regular: "CHIRKUT", imposter: "GLITCH" },
    { regular: "CHATPATA", imposter: "ZING" },
    { regular: "KAMINA", imposter: "RASCAL" },
    { regular: "RAITA", imposter: "SHUFFLE" },
    { regular: "MAST", imposter: "SPARKLY" },
    { regular: "JHAND", imposter: "COLLAPSE" },
    { regular: "KACHRA", imposter: "ASSIGNMENTS" },
    { regular: "TOTLA", imposter: "TONGUE" },
    { regular: "DUMDAR", imposter: "GRANITE" },
    { regular: "PARIWARWAAD", imposter: "CIRCLE" },
    { regular: "CHADDIBUDDY", imposter: "ROOTS" },
    { regular: "PATAKHA", imposter: "FLARE" },
    { regular: "TASHAN", imposter: "ATTITUDE" },
    { regular: "LAFANGA", imposter: "WANDERER" },
    { regular: "CHANTA", imposter: "STINGER" },
    { regular: "DHOL", imposter: "ECHO" },
    { regular: "KADDU", imposter: "PUMPKIN" },
    { regular: "JHAKAASPLUS", imposter: "OVERDRIVE" },
    { regular: "KUKKAD", imposter: "STRUT" },
    { regular: "GHOCHU", imposter: "MUFFIN" },
    { regular: "CHHUPARUSTAM", imposter: "SURPRISE" },
    { regular: "BINDASSPLUS", imposter: "VIBE" },
    { regular: "JUGAADIX", imposter: "MANEUVER" },
    { regular: "BHAUKAAL", imposter: "AURA" },
    { regular: "TULLU", imposter: "PUFF" },
    { regular: "JHILMIL", imposter: "SPARK" },
    { regular: "CHIKNA", imposter: "SLICK" },
    { regular: "CHOMUPLUS", imposter: "MARBLE" },
    { regular: "CHIKNI", imposter: "GLIDE" },
    { regular: "BAWLI", imposter: "SPIRAL" },
    { regular: "TAPORIPLUS", imposter: "BOUNCE" },
    { regular: "GHANTA", imposter: "ZERO" },
    { regular: "GYAANI", imposter: "OWLMODE" },
    { regular: "PONGA", imposter: "DOODLE" },
    { regular: "FOKATIYA", imposter: "AIRTIME" },
    { regular: "JHAMP", imposter: "FLIP" },
    { regular: "CHHAPRIPLUS", imposter: "FLASH" },
    { regular: "LULU", imposter: "BEAN" },
    { regular: "JHANDU", imposter: "MISMATCH" },
    { regular: "CHIPKU", imposter: "GLUE" },
    { regular: "KAMEENAPLUS", imposter: "JOKER" },
    { regular: "FOKACHAND", imposter: "WANDER" },
    { regular: "BHOOTNI", imposter: "SHADE" },
    { regular: "CHIPMUNK", imposter: "NIBBLE" },
    { regular: "DIMAAGKHARAB", imposter: "ERUPTION" },
    { regular: "CHWAT", imposter: "TWIST" },
    { regular: "DIMDIM", imposter: "LANTERN" },
    { regular: "JHINGALALA", imposter: "RIPPLE" },
    { regular: "BALLE", imposter: "CHEER" },
    { regular: "CHASKAA", imposter: "CRAVE" },
    { regular: "GHISSU", imposter: "SCRIBE" },
    { regular: "GANDA", imposter: "STAIN" },
    { regular: "DHEET", imposter: "STONE" },
    { regular: "FIRKI", imposter: "SPIN" },
    { regular: "JHOLACHAAP", imposter: "KNOCKOFF" },
    { regular: "KAMEENAPAN", imposter: "CHAOS" },
    { regular: "CHAPPAL", imposter: "SLAPBACK" },
    { regular: "PONGAPUNDIT", imposter: "LECTURE" },
    { regular: "GEDI", imposter: "LOOP" },
    { regular: "THULLA", imposter: "PATROL" },
    { regular: "KADKI", imposter: "DRY" },
    { regular: "CHIKCHIK", imposter: "NAG" },
    { regular: "BHASAD", imposter: "UPROAR" },
    { regular: "ANDEKHA", imposter: "MIRAGE" },
    { regular: "JHATKA", imposter: "JOLT" },
    { regular: "CHIPCHIPA", imposter: "STICKY" },
    { regular: "DIMAAGI", imposter: "GRID" },
    { regular: "TEDA", imposter: "TILT" },
    { regular: "PATLIGALI", imposter: "ESCAPE" },
    { regular: "ANDHA", imposter: "BLINDSPOT" },
    { regular: "BAWANDAR", imposter: "VORTEX" },
    { regular: "BHOOT", imposter: "HOLLOW" },
    { regular: "BHOOTNATH", imposter: "FOG" },
    { regular: "CHALU", imposter: "SLICKER" },
    { regular: "CHATORA", imposter: "SNACKMAN" },
    { regular: "CHATUR", imposter: "SOLVER" },
    { regular: "FOKATSINGH", imposter: "IDLECOIN" },
    { regular: "GHOTALA", imposter: "MIXUP" },
    { regular: "GUNDA", imposter: "THUMP" },
    { regular: "HALKAT", imposter: "WILDCARD" },
    { regular: "CHAPPALKING", imposter: "THREAT" },
    { regular: "GAPPA", imposter: "BUBBLE" },
    { regular: "MASALA", imposter: "SPICEWAVE" },
    { regular: "PHISALNA", imposter: "SLIP" },
    { regular: "THARKI", imposter: "ZOOM" },
    { regular: "BEBAS", imposter: "LOOSE" },
    { regular: "BEWAKOOF", imposter: "MARSHMALLOW" },
    { regular: "BESHARAM", imposter: "FUSION" },
    { regular: "LAFDA", imposter: "CLUTTER" },
    { regular: "CHIP", imposter: "BYTE" },
    { regular: "BILLA", imposter: "STRIPE" },
    { regular: "JHAKAASMAX", imposter: "ULTRA" },
    { regular: "TURRU", imposter: "CHIRP" },
    { regular: "THANDA", imposter: "FREEZE" },
    { regular: "BOHTHARD", imposter: "STEEL" },
    { regular: "JHANDPLUS", imposter: "VOID" },
    { regular: "FADDU", imposter: "POP" },
    { regular: "TADI", imposter: "THUMP" },
    { regular: "BIGDI", imposter: "WARP" },
    { regular: "RASSI", imposter: "TWINE" },
    { regular: "CHASHMISH", imposter: "LENS" },
    { regular: "PALTU", imposter: "FLIPFLOP" },
    { regular: "BAWLA", imposter: "WHIRL" },
    { regular: "MOOSE", imposter: "FUR" },
    { regular: "DHOOM", imposter: "BLASTWAVE" },
    { regular: "LEHSUN", imposter: "STINGY" },
    { regular: "THOPU", imposter: "ROOKIE" },
    { regular: "MOSAMMI", imposter: "CITRUS" },
    { regular: "BHIDU", imposter: "BUDDYCODE" },
    { regular: "TOTA", imposter: "PARROT" },
    { regular: "KACHORI", imposter: "CRUNCH" },
    { regular: "LOLWA", imposter: "SNORT" },
    { regular: "DABBAPLUS", imposter: "CASE" },
    { regular: "CHAPAD", imposter: "SLAP" },
    { regular: "FUDDU", imposter: "JELLY" },
    { regular: "FUDDUMAX", imposter: "GUMMY" },
    { regular: "LODU", imposter: "CUBE" },
    { regular: "BAKAR", imposter: "RAMBLE" },
    { regular: "PATAKHAGUDDI", imposter: "FEATHER" },
    { regular: "CHIKNAPLUS", imposter: "WAX" },
    { regular: "BHOOTBANGLA", imposter: "CREAK" },
    { regular: "CHARGA", imposter: "CHARCOAL" },
    { regular: "BAGRA", imposter: "CLAW" },
    { regular: "GHUSPAIT", imposter: "CRAWL" },
    { regular: "CHUMMA", imposter: "PECK" },
    { regular: "FAALTU", imposter: "EXTRA" },
    { regular: "CHIKMIK", imposter: "FLASHCUT" },
    { regular: "DHANSU", imposter: "HAMMER" },
    { regular: "TUNN", imposter: "TIPSY" },
    { regular: "DHOLAK", imposter: "DRUM" },
    { regular: "CHULGUL", imposter: "TICKLE" },
    { regular: "FATAFAT", imposter: "SWIFT" },
    { regular: "GHOTU", imposter: "FROTH" },
    { regular: "KALAKAND", imposter: "SWEETSPARK" },
    { regular: "TIKKI", imposter: "PATTY" },
    { regular: "LALLA", imposter: "JUNIOR" },
    { regular: "LALLANTOP", imposter: "SUPREME" },
    { regular: "JUGAADUMAX", imposter: "PIVOT" },
    { regular: "CHAMATKARI", imposter: "SPARKWISH" },
    { regular: "BHOOTJAISA", imposter: "VEIL" },
    { regular: "PELNA", imposter: "FLATTEN" },
    { regular: "CHAMAK", imposter: "SHINE" },
    { regular: "DUKHI", imposter: "SIGH" },
    { regular: "GHAGHRA", imposter: "SWIRL" },
    { regular: "BHOOTPRET", imposter: "SHADECAST" },
    { regular: "AUNTYJI", imposter: "CLASSIC" },
    { regular: "UNCLEJI", imposter: "RETRO" },
    { regular: "KARELA", imposter: "BITTERBITE" },
    { regular: "GHAASPHOOS", imposter: "FILLER" },
    { regular: "TOTO", imposter: "CHIRPY" },
    { regular: "CHIPCHIP", imposter: "CLING" },
    { regular: "DHOLU", imposter: "THUMPKIN" },
    { regular: "TAPAK", imposter: "DROP" },
    { regular: "GHARJAMAI", imposter: "GUEST" },
    { regular: "FATTUPLUS", imposter: "FLUTTER" },
    { regular: "PAKKADOST", imposter: "ANCHOR" },
    { regular: "NAUTANKIPLUS", imposter: "STAGE" },
    { regular: "RAITAMIX", imposter: "SCRAMBLE" },
    { regular: "JHAKAASLITE", imposter: "FLARELITE" }


    // English Easy Words
// { regular: "CAT", imposter: "KITTEN" },
// { regular: "DOG", imposter: "PUPPY" },
// { regular: "HOUSE", imposter: "APARTMENT" },
// { regular: "CAR", imposter: "TRUCK" },
// { regular: "TREE", imposter: "PLANT" },
// { regular: "BOOK", imposter: "NOVEL" },
// { regular: "CHAIR", imposter: "STOOL" },
// { regular: "TABLE", imposter: "DESK" },
// { regular: "APPLE", imposter: "ORANGE" },
// { regular: "BANANA", imposter: "MANGO" },
// { regular: "BALL", imposter: "PUCK" },
// { regular: "MILK", imposter: "JUICE" },
// { regular: "WATER", imposter: "SODA" },
// { regular: "SUN", imposter: "MOON" },
// { regular: "MOON", imposter: "PLANET" },
// { regular: "STAR", imposter: "COMET" },
// { regular: "CLOUD", imposter: "FOG" },
// { regular: "RAIN", imposter: "DRIZZLE" },
// { regular: "SNOW", imposter: "HAIL" },
// { regular: "SHOE", imposter: "SNEAKER" },
// { regular: "SOCK", imposter: "STOCKING" },
// { regular: "HAT", imposter: "CAP" },
// { regular: "BED", imposter: "COUCH" },
// { regular: "DOOR", imposter: "GATE" },
// { regular: "KEY", imposter: "LOCK" },
// { regular: "PHONE", imposter: "TABLET" },
// { regular: "CLOCK", imposter: "WATCH" },
// { regular: "BAG", imposter: "BACKPACK" },
// { regular: "PEN", imposter: "PENCIL" },
// { regular: "PENCIL", imposter: "ERASER" },
// { regular: "PAPER", imposter: "CARD" },
// { regular: "WINDOW", imposter: "MIRROR" },
// { regular: "ROAD", imposter: "STREET" },
// { regular: "BRIDGE", imposter: "TUNNEL" },
// { regular: "RIVER", imposter: "STREAM" },
// { regular: "LAKE", imposter: "POND" },
// { regular: "MOUNTAIN", imposter: "HILL" },
// { regular: "BEACH", imposter: "SHORE" },
// { regular: "SAND", imposter: "DUST" },
// { regular: "BIRD", imposter: "EAGLE" },
// { regular: "FISH", imposter: "SHARK" },
// { regular: "HORSE", imposter: "PONY" },
// { regular: "COW", imposter: "BULL" },
// { regular: "SHEEP", imposter: "LAMB" },
// { regular: "GOAT", imposter: "KID" },
// { regular: "PIG", imposter: "HOG" },
// { regular: "CHICKEN", imposter: "TURKEY" },
// { regular: "FLOWER", imposter: "BLOOM" },
// { regular: "GRASS", imposter: "LAWN" },
// { regular: "FOREST", imposter: "WOODS" },
// { regular: "KITCHEN", imposter: "PANTRY" },
// { regular: "SPOON", imposter: "FORK" },
// { regular: "FORK", imposter: "KNIFE" },
// { regular: "KNIFE", imposter: "CUTLERY" },
// { regular: "PLATE", imposter: "BOWL" },
// { regular: "CUP", imposter: "MUG" },
// { regular: "GLASS", imposter: "GOBLET" },
// { regular: "BOTTLE", imposter: "FLASK" },
// { regular: "LAMP", imposter: "BULB" },
// { regular: "TV", imposter: "RADIO" },
// { regular: "RADIO", imposter: "PODCAST" },
// { regular: "MUSIC", imposter: "SONG" },
// { regular: "DANCE", imposter: "SING" },
// { regular: "SING", imposter: "HUM" },
// { regular: "RUN", imposter: "JOG" },
// { regular: "WALK", imposter: "STROLL" },
// { regular: "JUMP", imposter: "LEAP" },
// { regular: "LAUGH", imposter: "SMILE" },
// { regular: "CRY", imposter: "SOB" },
// { regular: "SMILE", imposter: "GRIN" },
// { regular: "FRIEND", imposter: "PAL" },
// { regular: "FAMILY", imposter: "RELATIVES" },
// { regular: "CHILD", imposter: "KID" },
// { regular: "ADULT", imposter: "GROWNUP" },
// { regular: "TEACHER", imposter: "TUTOR" },
// { regular: "STUDENT", imposter: "PUPIL" },
// { regular: "SCHOOL", imposter: "COLLEGE" },
// { regular: "DOCTOR", imposter: "NURSE" },
// { regular: "HOSPITAL", imposter: "CLINIC" },
// { regular: "POLICE", imposter: "OFFICER" },
// { regular: "FIRE", imposter: "FLAME" },
// { regular: "MAP", imposter: "GUIDE" },
// { regular: "CITY", imposter: "TOWN" },
// { regular: "VILLAGE", imposter: "HAMLET" },
// { regular: "MARKET", imposter: "BAZAAR" },
// { regular: "STORE", imposter: "SHOP" },
// { regular: "MONEY", imposter: "CASH" },
// { regular: "COIN", imposter: "BILL" },
// { regular: "SHIP", imposter: "BOAT" },
// { regular: "PLANE", imposter: "JET" },
// { regular: "TRAIN", imposter: "TRAM" },
// { regular: "BIKE", imposter: "MOTORBIKE" },
// { regular: "BUS", imposter: "COACH" },
// { regular: "TRUCK", imposter: "LORRY" },
// { regular: "PAINT", imposter: "DRAW" },
// { regular: "COLOR", imposter: "HUE" },
// { regular: "BLUE", imposter: "CYAN" },
// { regular: "RED", imposter: "PINK" },
// { regular: "GREEN", imposter: "LIME" },
// { regular: "YELLOW", imposter: "GOLD" }
];

// Initialize Firebase
window.addEventListener('DOMContentLoaded', () => {
    if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
        database = firebase.database();
        
        // Initialize sound system on first user interaction
        document.body.addEventListener('click', () => {
            if (!sounds.initialized) {
                sounds.init();
                console.log('Sound system initialized');
            }
        }, { once: true });
        
        // Try to restore session from localStorage
        const savedSession = localStorage.getItem('gameSession');
        if (savedSession) {
            try {
                const session = JSON.parse(savedSession);
                currentUser = session.currentUser;
                currentRoom = session.currentRoom;
                isHost = session.isHost;
                
                console.log('Restored session:', session);
                
                // Rejoin the room
                rejoinRoom(currentRoom, currentUser);
            } catch (error) {
                console.error('Failed to restore session:', error);
                localStorage.removeItem('gameSession');
            }
        }
        
        initializeGame();
    } else {
        alert('Firebase configuration is missing. Please set up firebase-config.js');
    }
});

function initializeGame() {
    // Sound toggle button
    const soundToggle = document.getElementById('soundToggle');
    if (soundToggle) {
        soundToggle.addEventListener('click', async () => {
            const enabled = sounds.toggle();
            soundToggle.textContent = enabled ? '🔊 Sound ON' : '🔇 Sound OFF';
            soundToggle.classList.toggle('btn-danger', !enabled);
            soundToggle.classList.toggle('btn-secondary', enabled);
            
            // Play a test sound and log status
            if (enabled) {
                console.log('Sound enabled, initializing audio context...');
                sounds.init();
                console.log('AudioContext state:', sounds.context?.state);
                await sounds.playTone(440, 0.2, 'sine', 0.2);
                console.log('Test tone played');
            } else {
                console.log('Sound disabled');
                sounds.stopBackgroundMusic();
            }
        });
    }
    
    // Screen navigation
    document.getElementById('createRoomBtn').addEventListener('click', () => showScreen('createRoomScreen'));
    document.getElementById('joinRoomBtn').addEventListener('click', () => showScreen('joinRoomScreen'));
    document.getElementById('backFromCreate').addEventListener('click', () => showScreen('homeScreen'));
    document.getElementById('backFromJoin').addEventListener('click', () => showScreen('homeScreen'));
    document.getElementById('backToWaitingBtn').addEventListener('click', () => showScreen('waitingScreen'));
    
    // Form submissions
    document.getElementById('createRoomForm').addEventListener('submit', handleCreateRoom);
    document.getElementById('joinRoomForm').addEventListener('submit', handleJoinRoom);
    document.getElementById('customWordsForm').addEventListener('submit', handleCustomWordsSubmit);
    
    // Room actions
    document.getElementById('startGameBtn').addEventListener('click', handleStartGame);
    document.getElementById('leaveRoomBtn').addEventListener('click', leaveRoom);
    document.getElementById('endGameBtn').addEventListener('click', endGame);
    document.getElementById('exitGameBtn').addEventListener('click', exitGame);
    document.getElementById('backToHomeBtn').addEventListener('click', () => {
        sounds.stopBackgroundMusic();
        clearSession();
        showScreen('homeScreen');
        resetGame();
    });
    document.getElementById('playAgainBtn').addEventListener('click', playAgain);
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function generateRoomKey() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Save session to localStorage
function saveSession() {
    if (currentUser && currentRoom) {
        const session = {
            currentUser: currentUser,
            currentRoom: currentRoom,
            isHost: isHost
        };
        localStorage.setItem('gameSession', JSON.stringify(session));
    }
}

// Clear session from localStorage
function clearSession() {
    localStorage.removeItem('gameSession');
}

// Rejoin room after page reload
async function rejoinRoom(roomKey, user) {
    try {
        const roomSnapshot = await database.ref(`rooms/${roomKey}`).once('value');
        const room = roomSnapshot.val();
        
        if (!room) {
            console.log('Room no longer exists');
            clearSession();
            showScreen('homeScreen');
            return;
        }
        
        // Check if user still exists in room
        if (!room.players || !room.players[user.id]) {
            console.log('User no longer in room');
            clearSession();
            showScreen('homeScreen');
            return;
        }
        
        // Update lastSeen timestamp
        await database.ref(`rooms/${roomKey}/players/${user.id}`).update({
            lastSeen: Date.now()
        });
        
        // Set up presence detection
        setupPresenceDetection(roomKey, user.id);
        
        // Listen to room updates
        listenToRoom(roomKey);
        
        // Show appropriate screen based on room status
        document.getElementById('displayRoomKey').textContent = roomKey;
        document.getElementById('displayGameMode').textContent = room.gameMode === 'host' ? 'Host Mode (Custom Words)' : 'Normal Mode (Random Words)';
        
        // Start background music
        sounds.startBackgroundMusic();
        
        if (room.status === 'waiting') {
            showScreen('waitingScreen');
            document.getElementById('startGameBtn').style.display = isHost ? 'block' : 'none';
        } else if (room.status === 'playing') {
            // Game is in progress - will be handled by listenToRoom which triggers displayGame
            // Don't show any screen yet, let listenToRoom handle it
        } else if (room.status === 'results') {
            // Results screen will be shown by listenToRoom
        }
        
        console.log('Successfully rejoined room');
        
    } catch (error) {
        console.error('Failed to rejoin room:', error);
        clearSession();
        showScreen('homeScreen');
    }
}

async function handleCreateRoom(e) {
    e.preventDefault();
    
    const hostName = document.getElementById('hostName').value.trim();
    const playerCount = parseInt(document.getElementById('playerCount').value);
    const gameMode = document.getElementById('gameMode').value;
    
    if (!hostName) {
        alert('Please enter your name');
        return;
    }
    
    if (!playerCount || playerCount < 3 || playerCount > 20) {
        alert('Player count must be between 3 and 20');
        return;
    }
    
    // Generate unique room key
    let roomKey = generateRoomKey();
    let attempts = 0;
    
    // Check if room key already exists (rare collision)
    while (attempts < 5) {
        const existingRoom = await database.ref(`rooms/${roomKey}`).once('value');
        if (!existingRoom.val()) {
            break; // Room key is unique
        }
        roomKey = generateRoomKey();
        attempts++;
    }
    
    if (attempts >= 5) {
        alert('Failed to generate unique room key. Please try again.');
        return;
    }
    
    currentUser = {
        id: Date.now().toString(),
        name: hostName,
        isHost: true
    };
    
    currentRoom = roomKey;
    isHost = true;
    
    // Create room in Firebase
    try {
        await database.ref(`rooms/${roomKey}`).set({
            hostId: currentUser.id,
            maxPlayers: playerCount,
            gameMode: gameMode,
            status: 'waiting',
            players: {
                [currentUser.id]: {
                    name: hostName,
                    isHost: true,
                    joinedAt: Date.now(),
                    lastSeen: Date.now()
                }
            },
            createdAt: Date.now()
        });
        
        // Set up presence detection for host
        setupPresenceDetection(roomKey, currentUser.id);
        
        // Save session
        saveSession();
        
        // Listen for player changes
        listenToRoom(roomKey);
        
        // Start background music
        sounds.startBackgroundMusic();
        
        document.getElementById('displayRoomKey').textContent = roomKey;
        document.getElementById('displayGameMode').textContent = gameMode === 'host' ? 'Host Mode (Custom Words)' : 'Normal Mode (Random Words)';
        showScreen('waitingScreen');
        document.getElementById('startGameBtn').style.display = 'block';
        
    } catch (error) {
        console.error('Room creation error:', error);
        alert('Failed to create room: ' + error.message);
        resetGame();
    }
}

async function handleJoinRoom(e) {
    e.preventDefault();
    
    const playerName = document.getElementById('playerName').value.trim();
    const roomKey = document.getElementById('roomKey').value.trim().toUpperCase();
    const joinBtn = e.target.querySelector('button[type="submit"]');
    
    if (!playerName || !roomKey) {
        alert('Please fill in all fields');
        return;
    }
    
    // Prevent double-clicking
    if (joinBtn && joinBtn.disabled) {
        return;
    }
    
    try {
        // Disable button to prevent multiple clicks
        if (joinBtn) {
            joinBtn.disabled = true;
            joinBtn.textContent = 'Joining...';
        }
        
        const roomSnapshot = await database.ref(`rooms/${roomKey}`).once('value');
        const room = roomSnapshot.val();
        
        if (!room) {
            alert('Room not found');
            if (joinBtn) {
                joinBtn.disabled = false;
                joinBtn.textContent = 'Join';
            }
            return;
        }
        
        if (room.status !== 'waiting') {
            alert('Game has already started');
            if (joinBtn) {
                joinBtn.disabled = false;
                joinBtn.textContent = 'Join';
            }
            return;
        }
        
        const playerCount = Object.keys(room.players || {}).length;
        if (playerCount >= room.maxPlayers) {
            alert('Room is full');
            if (joinBtn) {
                joinBtn.disabled = false;
                joinBtn.textContent = 'Join';
            }
            return;
        }
        
        currentUser = {
            id: Date.now().toString(),
            name: playerName,
            isHost: false
        };
        
        currentRoom = roomKey;
        isHost = false;
        
        // Add player to room
        await database.ref(`rooms/${roomKey}/players/${currentUser.id}`).set({
            name: playerName,
            isHost: false,
            joinedAt: Date.now(),
            lastSeen: Date.now()
        });
        
        // Play join sound
        sounds.roomJoin();
        
        // Start background music when entering waiting room
        sounds.startBackgroundMusic();
        
        // Set up presence detection for player
        setupPresenceDetection(roomKey, currentUser.id);
        
        // Save session
        saveSession();
        
        listenToRoom(roomKey);
        
        document.getElementById('displayRoomKey').textContent = roomKey;
        showScreen('waitingScreen');
        document.getElementById('startGameBtn').style.display = 'none';
        
        // Reset button (will be hidden anyway since we switched screens)
        if (joinBtn) {
            joinBtn.disabled = false;
            joinBtn.textContent = 'Join';
        }
        
    } catch (error) {
        alert('Failed to join room: ' + error.message);
        if (joinBtn) {
            joinBtn.disabled = false;
            joinBtn.textContent = 'Join';
        }
    }
}

// Set up presence detection for automatic cleanup on disconnect
function setupPresenceDetection(roomKey, userId) {
    const playerRef = database.ref(`rooms/${roomKey}/players/${userId}`);
    const connectedRef = database.ref('.info/connected');
    
    // Clear any existing intervals
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
    }
    if (connectedListener) {
        connectedRef.off('value', connectedListener);
    }
    
    // Update lastSeen timestamp every 5 seconds
    heartbeatInterval = setInterval(() => {
        if (currentRoom === roomKey && currentUser && currentUser.id === userId) {
            playerRef.update({ lastSeen: Date.now() }).catch((error) => {
                // Player was removed, stop heartbeat
                console.log('Heartbeat stopped:', error);
                clearInterval(heartbeatInterval);
                heartbeatInterval = null;
            });
        } else {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
        }
    }, 5000);
    
    // Set up onDisconnect handler - but CANCEL it since we want session persistence
    // Only use lastSeen monitoring for cleanup
    connectedListener = (snapshot) => {
        if (snapshot.val() === true) {
            // Cancel any existing onDisconnect to avoid conflicts with session persistence
            playerRef.onDisconnect().cancel().then(() => {
                console.log('OnDisconnect cancelled for session persistence:', userId);
            });
        }
    };
    
    connectedRef.on('value', connectedListener);
}

// Monitor for stale players and handle host migration
function monitorRoomHealth(roomKey) {
    const roomRef = database.ref(`rooms/${roomKey}`);
    
    // Clear any existing health check
    if (healthCheckInterval) {
        clearInterval(healthCheckInterval);
    }
    
    // Check every 10 seconds for stale players
    healthCheckInterval = setInterval(async () => {
        if (currentRoom !== roomKey) {
            clearInterval(healthCheckInterval);
            healthCheckInterval = null;
            return;
        }
        
        try {
            const snapshot = await roomRef.once('value');
            const room = snapshot.val();
            
            if (!room || !room.players) {
                clearInterval(healthCheckInterval);
                healthCheckInterval = null;
                return;
            }
            
            const now = Date.now();
            const staleThreshold = 15000; // 15 seconds
            const playerArray = Object.entries(room.players);
            
            // Remove stale players
            for (const [playerId, player] of playerArray) {
                if (player.lastSeen && (now - player.lastSeen) > staleThreshold) {
                    console.log('Removing stale player:', playerId);
                    await database.ref(`rooms/${roomKey}/players/${playerId}`).remove();
                }
            }
            
            // Check if host is gone and migrate host role
            const updatedSnapshot = await roomRef.once('value');
            const updatedRoom = updatedSnapshot.val();
            
            if (!updatedRoom || !updatedRoom.players) {
                clearInterval(healthCheckInterval);
                healthCheckInterval = null;
                return;
            }
            
            const hostExists = Object.values(updatedRoom.players).some(p => p.isHost);
            
            if (!hostExists && Object.keys(updatedRoom.players).length > 0) {
                // Migrate host to oldest remaining player
                const remainingPlayers = Object.entries(updatedRoom.players)
                    .sort((a, b) => a[1].joinedAt - b[1].joinedAt);
                
                if (remainingPlayers.length > 0) {
                    const [newHostId, newHost] = remainingPlayers[0];
                    console.log('Migrating host to:', newHostId);
                    
                    await database.ref(`rooms/${roomKey}`).update({
                        hostId: newHostId
                    });
                    
                    await database.ref(`rooms/${roomKey}/players/${newHostId}`).update({
                        isHost: true
                    });
                    
                    // Update local state if this player is the new host
                    if (currentUser && currentUser.id === newHostId) {
                        isHost = true;
                        currentUser.isHost = true;
                        saveSession(); // Update session with new host status
                        alert('You are now the host!');
                    }
                }
            }
            
        } catch (error) {
            console.error('Health check error:', error);
            // Stop monitoring on persistent errors
            if (error.code === 'PERMISSION_DENIED') {
                clearInterval(healthCheckInterval);
                healthCheckInterval = null;
            }
        }
        
    }, 10000);
}

function listenToRoom(roomKey) {
    // Start health monitoring
    monitorRoomHealth(roomKey);
    
    database.ref(`rooms/${roomKey}`).on('value', (snapshot) => {
        const room = snapshot.val();
        
        if (!room) {
            alert('Room has been closed');
            clearSession();
            resetGame();
            showScreen('homeScreen');
            return;
        }
        
        // Check if current user has been removed from the room
        if (currentUser && (!room.players || !room.players[currentUser.id])) {
            alert('You have been removed from the room');
            clearSession();
            resetGame();
            showScreen('homeScreen');
            return;
        }
        
        // Update host status if it changed
        if (currentUser && room.players && room.players[currentUser.id]) {
            const wasHost = isHost;
            isHost = room.players[currentUser.id].isHost;
            currentUser.isHost = isHost;
            
            if (!wasHost && isHost) {
                // Just became host - update session
                saveSession();
                if (document.getElementById('waitingScreen').classList.contains('active')) {
                    document.getElementById('startGameBtn').style.display = 'block';
                }
            } else if (wasHost !== isHost) {
                // Host status changed - update session
                saveSession();
            }
        }
        
        updatePlayerList(room.players, room.maxPlayers);
        
        // Update game mode display
        const gameModeDisplay = document.getElementById('displayGameMode');
        if (gameModeDisplay && room.gameMode) {
            gameModeDisplay.textContent = room.gameMode === 'host' ? 'Host Mode (Custom Words)' : 'Normal Mode (Random Words)';
        }
        
        // Check if game started - ensure all game data is present
        if (room.status === 'playing' && room.gameData && room.gameData.words) {
            // Hide start button if visible
            const startBtn = document.getElementById('startGameBtn');
            if (startBtn) {
                startBtn.style.display = 'none';
            }
            displayGame(room);
        } else if (room.status === 'results') {
            displayResults(room);
        } else if (room.status === 'settingWords') {
            // Host is setting custom words - keep current screen
            // Non-hosts stay on results screen with waiting message
            if (!isHost && document.getElementById('resultsScreen').classList.contains('active')) {
                // Keep results screen visible for non-hosts
            } else if (isHost && !document.getElementById('customWordsScreen').classList.contains('active')) {
                // Ensure host sees custom words screen
                showScreen('customWordsScreen');
            }
        } else if (room.status === 'waiting') {
            // Already in waiting screen, just update player list
            if (document.getElementById('waitingScreen').classList.contains('active')) {
                // Update start button visibility based on host status
                document.getElementById('startGameBtn').style.display = isHost ? 'block' : 'none';
            }
        }
    });
}

function updatePlayerList(players, maxPlayers) {
    const playerList = document.getElementById('playerList');
    const playerCounter = document.getElementById('playerCounter');
    
    const playerArray = Object.entries(players || {});
    playerCounter.textContent = `${playerArray.length}/${maxPlayers}`;
    
    playerList.innerHTML = playerArray.map(([id, player]) => `
        <div class="player-item">
            <span class="player-icon">👤</span>
            <span class="player-name">${player.name}</span>
            ${player.isHost ? '<span class="host-badge">HOST</span>' : ''}
        </div>
    `).join('');
}

// Handle start game based on mode
async function handleStartGame() {
    if (!isHost || !currentRoom) {
        alert('Only the host can start the game');
        return;
    }
    
    try {
        const roomSnapshot = await database.ref(`rooms/${currentRoom}`).once('value');
        const room = roomSnapshot.val();
        
        if (!room) {
            alert('Room not found');
            return;
        }
        
        const gameMode = room.gameMode || 'normal';
        
        if (gameMode === 'host') {
            // Update room status before showing custom words screen
            await database.ref(`rooms/${currentRoom}`).update({
                status: 'settingWords'
            });
            
            // Show custom words screen
            showScreen('customWordsScreen');
            // Clear previous words
            document.getElementById('regularWord').value = '';
            document.getElementById('imposterWord').value = '';
        } else {
            // Start game with random words
            startGame();
        }
    } catch (error) {
        console.error('Error checking game mode:', error);
        alert('Failed to start game: ' + error.message);
    }
}

// Handle custom words form submission
async function handleCustomWordsSubmit(e) {
    e.preventDefault();
    
    const regularWord = document.getElementById('regularWord').value.trim().toUpperCase();
    const imposterWord = document.getElementById('imposterWord').value.trim().toUpperCase();
    
    if (!regularWord || !imposterWord) {
        alert('Please enter both words');
        return;
    }
    
    if (regularWord === imposterWord) {
        alert('Regular word and imposter word must be different');
        return;
    }
    
    // Start game with custom words
    await startGame({ regular: regularWord, imposter: imposterWord });
}

async function startGame(customWordPair = null) {
    console.log('Start game clicked', { isHost, currentRoom });
    
    if (!isHost || !currentRoom) {
        console.error('Cannot start game:', { isHost, currentRoom });
        alert('Only the host can start the game');
        return;
    }
    
    const startBtn = document.getElementById('startGameBtn');
    
    // Prevent double-clicking
    if (startBtn.disabled) {
        console.log('Button already disabled, ignoring click');
        return;
    }
    
    const originalText = startBtn.textContent;
    
    try {
        // Disable button and show loading state
        startBtn.disabled = true;
        startBtn.textContent = 'Starting...';
        
        console.log('Fetching room data...');
        const roomSnapshot = await database.ref(`rooms/${currentRoom}`).once('value');
        const room = roomSnapshot.val();
        
        console.log('Room data:', room);
        
        if (!room) {
            alert('Room not found');
            startBtn.disabled = false;
            startBtn.textContent = originalText;
            return;
        }
        
        const playerArray = Object.entries(room.players || {});
        console.log('Players:', playerArray.length);
        
        if (playerArray.length < 3) {
            alert('Need at least 3 players to start');
            startBtn.disabled = false;
            startBtn.textContent = originalText;
            return;
        }
        
        // Validate wordPairs is not empty
        if (!customWordPair && (!wordPairs || wordPairs.length === 0)) {
            alert('Error: No word pairs available. Please contact administrator.');
            startBtn.disabled = false;
            startBtn.textContent = originalText;
            return;
        }
        
        // Select word pair - use custom if provided, otherwise random
        const wordPair = customWordPair || wordPairs[Math.floor(Math.random() * wordPairs.length)];
        console.log('Selected word pair:', wordPair);
        
        // Select random imposter
        const imposterIndex = Math.floor(Math.random() * playerArray.length);
        const imposterId = playerArray[imposterIndex][0];
        console.log('Imposter:', imposterId);
        
        // Assign words to players
        const gameData = {
            regularWord: wordPair.regular,
            imposterWord: wordPair.imposter,
            imposterId: imposterId,
            words: {},
            votes: {},
            startedAt: Date.now()
        };
        
        playerArray.forEach(([id, player]) => {
            gameData.words[id] = id === imposterId ? wordPair.imposter : wordPair.regular;
        });
        
        console.log('Game data prepared:', gameData);
        console.log('Updating room status to playing...');
        
        // Update room status
        await database.ref(`rooms/${currentRoom}`).update({
            status: 'playing',
            gameData: gameData
        });
        
        // Play game start sound
        sounds.gameStart();
        
        console.log('Game started successfully!');
        
        // Reset button state after successful start
        startBtn.disabled = false;
        startBtn.textContent = originalText;
        
    } catch (error) {
        console.error('Error starting game:', error);
        alert('Failed to start game: ' + error.message);
        startBtn.disabled = false;
        startBtn.textContent = originalText;
    }
}

function displayGame(room) {
    console.log('Displaying game:', room);
    
    // Safety checks - verify all required data exists
    if (!room) {
        console.error('Room is null or undefined');
        return;
    }
    
    if (!room.gameData) {
        console.error('gameData is missing from room');
        return;
    }
    
    if (!room.gameData.words) {
        console.error('words object is missing from gameData');
        return;
    }
    
    if (!room.players) {
        console.error('players object is missing from room');
        return;
    }
    
    if (!currentUser || !currentUser.id) {
        console.error('currentUser is not set:', currentUser);
        return;
    }
    
    const word = room.gameData.words[currentUser.id];
    const isImposter = currentUser.id === room.gameData.imposterId;
    
    if (!word) {
        console.error('No word assigned to current user:', currentUser.id);
        console.error('Available word assignments:', Object.keys(room.gameData.words));
        alert('Error: No word assigned. Please restart the game.');
        return;
    }
    
    document.getElementById('yourWord').textContent = word;
    
    const playerArray = Object.entries(room.players || {});
    document.getElementById('gamePlayerCount').textContent = playerArray.length;
    
    // Display player list
    const gamePlayerList = document.getElementById('gamePlayerList');
    gamePlayerList.innerHTML = playerArray.map(([id, player]) => `
        <div class="player-item">
            <span class="player-icon">👤</span>
            <span class="player-name">${player.name}</span>
        </div>
    `).join('');
    
    // Display voting buttons
    const votingButtons = document.getElementById('votingButtons');
    const currentVote = room.gameData.votes ? room.gameData.votes[currentUser.id] : null;
    
    votingButtons.innerHTML = '';
    // Only show voting buttons for players who are still in the room
    const activePlayersList = playerArray.filter(([id]) => id !== currentUser.id);
    
    activePlayersList.forEach(([id, player]) => {
        const btn = document.createElement('button');
        btn.className = `vote-btn ${currentVote === id ? 'voted' : ''}`;
        btn.textContent = player.name;
        btn.addEventListener('click', () => vote(id));
        votingButtons.appendChild(btn);
    });
    
    // Show appropriate buttons based on host status
    if (isHost) {
        document.getElementById('endGameBtn').style.display = 'inline-block';
        document.getElementById('exitGameBtn').style.display = 'none';
    } else {
        document.getElementById('endGameBtn').style.display = 'none';
        document.getElementById('exitGameBtn').style.display = 'inline-block';
    }
    
    // Play eerie sound when game screen is displayed
    sounds.eerie();
    
    showScreen('gameScreen');
}

async function vote(targetId) {
    if (!currentRoom || !currentUser) return;
    
    try {
        await database.ref(`rooms/${currentRoom}/gameData/votes/${currentUser.id}`).set(targetId);
        // Play vote sound
        sounds.voteCast();
    } catch (error) {
        alert('Failed to vote: ' + error.message);
    }
}

async function endGame() {
    if (!currentRoom) return;
    
    if (!isHost) {
        alert('Only the host can end the game');
        return;
    }
    
    try {
        const roomSnapshot = await database.ref(`rooms/${currentRoom}`).once('value');
        const room = roomSnapshot.val();
        
        if (!room || !room.gameData) {
            alert('Game data not found');
            return;
        }
        
        // Count votes
        const votes = room.gameData.votes || {};
        const voteCount = {};
        
        // Only count votes for players still in the room
        const activePlayers = new Set(Object.keys(room.players || {}));
        
        Object.entries(votes).forEach(([voterId, votedId]) => {
            // Only count votes from active players for active players
            if (activePlayers.has(voterId) && activePlayers.has(votedId)) {
                voteCount[votedId] = (voteCount[votedId] || 0) + 1;
            }
        });
        
        // Find most voted player
        let mostVoted = null;
        let maxVotes = 0;
        
        Object.entries(voteCount).forEach(([id, count]) => {
            if (count > maxVotes) {
                maxVotes = count;
                mostVoted = id;
            }
        });
        
        const imposterId = room.gameData.imposterId;
        const playersWon = mostVoted === imposterId;
        
        // Check if imposter is still in room
        const imposterStillPresent = activePlayers.has(imposterId);
        const imposterName = imposterStillPresent && room.players[imposterId] 
            ? room.players[imposterId].name 
            : 'Unknown (left game)';
        
        await database.ref(`rooms/${currentRoom}`).update({
            status: 'results',
            results: {
                imposterId: imposterId,
                imposterName: imposterName,
                mostVoted: mostVoted,
                mostVotedName: mostVoted && room.players[mostVoted] ? room.players[mostVoted].name : 'No one',
                playersWon: playersWon,
                regularWord: room.gameData.regularWord,
                imposterWord: room.gameData.imposterWord
            }
        });
        
        // Play reveal sound
        sounds.reveal();
        
    } catch (error) {
        alert('Failed to end game: ' + error.message);
    }
}

function displayResults(room) {
    const results = room.results;
    const wasImposter = currentUser.id === results.imposterId;
    
    let resultHTML = '';
    
    if (results.playersWon) {
        resultHTML = `
            <h3 class="winner-text">🎉 Players Win!</h3>
            <p>The imposter was: <strong>${results.imposterName}</strong></p>
            <p>Most voted: <strong>${results.mostVotedName}</strong></p>
        `;
        // Play appropriate sound based on player role
        if (wasImposter) {
            sounds.lose();
        } else {
            sounds.playersWin(); // Players caught the imposter!
        }
    } else {
        resultHTML = `
            <h3 class="loser-text">😈 Imposter Wins!</h3>
            <p>The imposter was: <strong>${results.imposterName}</strong></p>
            <p>Most voted: <strong>${results.mostVotedName}</strong></p>
        `;
        // Play appropriate sound based on player role
        if (wasImposter) {
            sounds.imposterWins(); // Imposter escaped!
        } else {
            sounds.lose();
        }
    }
    
    resultHTML += `
        <p style="margin-top: 30px;">Regular word: <strong>${results.regularWord}</strong></p>
        <p>Imposter word: <strong>${results.imposterWord}</strong></p>
    `;
    
    if (wasImposter) {
        resultHTML += `<p style="margin-top: 20px; color: #667eea; font-weight: bold;">You were the imposter!</p>`;
    }
    
    document.getElementById('resultsContent').innerHTML = resultHTML;
    showScreen('resultsScreen');
}

async function leaveRoom() {
    if (!currentRoom || !currentUser) return;
    
    try {
        // Stop background music
        sounds.stopBackgroundMusic();
        
        if (isHost) {
            // Host leaves, delete room
            await database.ref(`rooms/${currentRoom}`).remove();
        } else {
            // Player leaves, remove from players list
            await database.ref(`rooms/${currentRoom}/players/${currentUser.id}`).remove();
        }
        
        clearSession();
        resetGame();
        showScreen('homeScreen');
        
    } catch (error) {
        alert('Failed to leave room: ' + error.message);
    }
}

async function exitGame() {
    if (!currentRoom || !currentUser) return;
    
    try {
        // Stop background music
        sounds.stopBackgroundMusic();
        
        // Player exits game, remove from players list
        await database.ref(`rooms/${currentRoom}/players/${currentUser.id}`).remove();
        
        clearSession();
        resetGame();
        showScreen('homeScreen');
        
    } catch (error) {
        alert('Failed to exit game: ' + error.message);
    }
}

function resetGame() {
    // Stop background music
    sounds.stopBackgroundMusic();
    
    // Clean up all listeners and intervals
    if (currentRoom) {
        database.ref(`rooms/${currentRoom}`).off();
    }
    
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
    }
    
    if (healthCheckInterval) {
        clearInterval(healthCheckInterval);
        healthCheckInterval = null;
    }
    
    if (connectedListener) {
        database.ref('.info/connected').off('value', connectedListener);
        connectedListener = null;
    }
    
    currentUser = null;
    currentRoom = null;
    isHost = false;
    
    // Clear forms
    document.getElementById('hostName').value = '';
    document.getElementById('playerName').value = '';
    document.getElementById('roomKey').value = '';
}

async function playAgain() {
    if (!currentRoom) return;
    
    try {
        const roomSnapshot = await database.ref(`rooms/${currentRoom}`).once('value');
        const room = roomSnapshot.val();
        
        if (!room || !room.players) {
            alert('Room data not found');
            return;
        }
        
        const playerArray = Object.entries(room.players);
        
        if (playerArray.length < 3) {
            alert('Need at least 3 players to start');
            return;
        }
        
        const gameMode = room.gameMode || 'normal';
        
        if (gameMode === 'host' && isHost) {
            // Update room status to prevent listener from switching screens
            await database.ref(`rooms/${currentRoom}`).update({
                status: 'settingWords',
                results: null
            });
            
            // Show custom words screen for host
            showScreen('customWordsScreen');
            // Clear previous words
            document.getElementById('regularWord').value = '';
            document.getElementById('imposterWord').value = '';
        } else if (gameMode === 'host' && !isHost) {
            // Non-host players wait - update status so they see waiting state
            if (isHost === false) {
                // Only non-hosts should see this
                alert('Waiting for host to set new words...');
            }
        } else {
            // Normal mode - start with random words
            // Validate wordPairs is not empty
            if (!wordPairs || wordPairs.length === 0) {
                alert('Error: No word pairs available. Please contact administrator.');
                return;
            }
            
            // Select random word pair
            const wordPair = wordPairs[Math.floor(Math.random() * wordPairs.length)];
            
            // Select random imposter
            const imposterIndex = Math.floor(Math.random() * playerArray.length);
            const imposterId = playerArray[imposterIndex][0];
            
            // Assign words to players
            const gameData = {
                regularWord: wordPair.regular,
                imposterWord: wordPair.imposter,
                imposterId: imposterId,
                words: {},
                votes: {},
                startedAt: Date.now()
            };
            
            playerArray.forEach(([id, player]) => {
                gameData.words[id] = id === imposterId ? wordPair.imposter : wordPair.regular;
            });
            
            // Start new game immediately
            await database.ref(`rooms/${currentRoom}`).update({
                status: 'playing',
                gameData: gameData,
                results: null
            });
        }
        
    } catch (error) {
        alert('Failed to restart: ' + error.message);
    }
}

// Handle visibility changes (update lastSeen when page becomes visible again)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        // Page visible again, update lastSeen
        if (currentRoom && currentUser) {
            database.ref(`rooms/${currentRoom}/players/${currentUser.id}`)
                .update({ lastSeen: Date.now() })
                .catch(() => {});
        }
    }
});
