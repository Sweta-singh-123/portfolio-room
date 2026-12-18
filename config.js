// ============================================================
//  EDIT THIS FILE - it is the only file you need to change.
//  Leave a value as '' to hide that button.
// ============================================================
window.CONFIG = {
  name: 'Sweta Singh',
  role: 'Software Engineer  |  Java · Spring Boot · 3D Animation',
  location: 'Hyderabad',              // shown next to the clock, e.g. 'Berlin'
  tagline: 'I build backend software in Java and Spring Boot, and make 3D animation to explain code simply.',
  bio: 'Software engineer at Enfec in Hyderabad, building with Java and Spring Boot. Full-stack MERN background, strong in DSA. I also make 3D animation and explainer content.',
  accent: '#2f6df6',                  // one accent colour (screens, buttons, lights)

  // Click the MONITOR to open this panel
  cv: {
    title: 'CV / Resume',
    file: 'cv.pdf',                         // e.g. 'cv.pdf' (put the file next to index.html)
    highlights: [
      'Software Engineer at Enfec, Hyderabad: Java and Spring Boot backend work in a production team.',
      'B.Tech Computer Science, Lovely Professional University (Class of 2026), CGPA 7.5.',
      'HackerRank Gold Medal in C++, 200+ coding problems solved.'
    ]
  },

  // Each project gets its own scene in the room. focus: 'bag' | 'shelf' | 'cube' | 'monitor'.
  // images: ['shots/home.png', ...] adds a "see the screens" gallery (put images in a shots/ folder).
  // url: adds an "open project" button. Shown in the CV panel (click "see my cv" or "all projects"). Add as many as you like.
  // the window view (click the window in the room): a project shown like a photo viewfinder.
  // set url to a live site and images to screenshots (['shots/a.png', ...]) to show 'open project' / 'see the app'.
  window: { name: 'my window', desc: 'the view from my desk — it follows the time of day.', url: '', images: [] },
  projects: [
    { icon: '🏍️', name: 'Spring Ride', focus: 'bag', images: [], desc: 'A ride booking (auto/bike taxi) travels through a real Spring Boot API on a Hyderabad map: OTP filter, controller, service, JPA repository. Live mode replays the real server trace. 8 automated tests. (Java 21, Spring Boot 3, JPA)', url: 'spring-ride/', tags: [{ label: 'code', url: 'https://github.com/Sweta-singh-123/portfolio-room/tree/main/spring-ride' }] },
    { icon: '🎞️', name: 'CodeReel', focus: 'shelf', images: [], desc: 'Paste Java and watch it run line by line: call stack, variables and console animate as the code executes. Has its own Java-subset interpreter written in JavaScript, with tests. (JavaScript, parser, interpreter)', url: 'codereel/', tags: [{ label: 'code', url: 'https://github.com/Sweta-singh-123/portfolio-room/tree/main/codereel' }] }
  ],


  // What your character says in the close-up (click the monitor). Write your own jokes!
  lines: {
    greeting: ['hi. you found my desk.', 'oh, a visitor. let me save this file.'],
    idle: [
      'compiling… or procrastinating. hard to tell.',
      'it works on my machine.',
      'one more cup, then I fix it.',
      'the bug is definitely not in my code.',
      'this is becoming a very long standup.'
    ],
    poke: ['hey! I was in the zone.', 'careful, I just saved that.', 'do that again and I rename your variables.'],
    coffee: ['thanks, I needed that.', 'a fresh cup. now I can see the bug.', 'ah, caffeine. compiling at full speed.']
  },
  dogLines: ['good dog ♥', 'who is a good dog? you are.', 'tail wag level: maximum.'],

  // Click the PHONE to open this panel
  contact: {
    title: 'Say hello',
    message: 'Open to interesting projects and conversations.',
    email: 'imsweta2022@gmail.com',                        // e.g. 'you@example.com'
    linkedin: 'https://www.linkedin.com/in/sweta-singh-076093255/',                     // full URL
    github: 'https://github.com/Sweta-singh-123',                       // full URL
    instagram: ''                     // full URL
  },

  // Click the FRAMED POSTER to open this panel
  about: {
    title: 'About',
    text: 'I am a software engineer at Enfec in Hyderabad, working with Java and Spring Boot. I like turning hard ideas into simple ones, through code and through 3D animation.'
  }
};
