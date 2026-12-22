// Everything a fan sees on the Shorts page. Edit here; index.html does the rest.
// LINKS: paste the full https:// address of each girl's page. "all" is used when hers is empty.
const LINKS = { all: "", saylor: "", marnie: "", leona: "", aiko: "" };

const GIRLS = {
  saylor: { name: "Saylor", bio: "Malibu, candles, and very bad excuses to stay." },
  marnie: { name: "Marnie", bio: "London grin. Never lets you skip the last set." },
  leona: { name: "Leona", bio: "Cool, blonde, and already winning." },
  aiko: { name: "Aiko", bio: "Pours the last drink. Decides who stays." },
};

// ask: her line. picks: [word on the button, her reply]. No picks = straight to the gold button.
const SHORTS = [
  { id: "spa-1", girls: ["saylor"], title: "The Spa Closed for One Guest", part: "Part 1", sound: true,
    ask: "The masseuse cancelled. Any volunteers?",
    picks: [["Me", "That was fast. Door's open, phone off. One problem: someone just knocked, and I didn't book anyone. Come see who it is."],
            ["Tea", "Playing it safe? Fine, I'll pour two cups. But someone just knocked, and I didn't book anyone. Come see who it is."]] },
  { id: "marnie-gym-lockin", girls: ["marnie"], title: "The Trainer Locked the Door",
    ask: "Spot me? I promise I'll make it worth it.",
    picks: [["Spot", "Hands ready, eyes up. Well, try. The security light just came on, and I'm not the only one with a key."],
            ["Count", "Out loud, and no skipping. The security light just came on, and I'm not the only one with a key."]] },
  { id: "aiko-spicy-last-call", girls: ["aiko"], title: "Aiko Doesn't Flirt. Until Tonight.",
    ask: "Last call. Last chance. Your move.",
    picks: [["Pour", "One more, then. It's not on the menu. And I'm locking up after, so decide which side of the door you're on."],
            ["Name", "You want my name before the drink? Nobody asks that. Sit. It's Aiko. I lock up in ten minutes."]] },
  { id: "leona-yacht-rivals", girls: ["leona"], title: "She Hates You. She Wore That Anyway.",
    ask: "Admit it. You only compete so you can watch me.",
    picks: [["Admit", "Finally, some honesty. It won't help you win. Round two is tonight, and I already picked the outfit."],
            ["Never", "Liar. You looked twice. Round two is tonight, and I already picked the outfit."]] },
  { id: "spa-2", girls: ["saylor"], title: "The Spa Closed for One Guest", part: "Part 2", sound: true,
    ask: "Her 5pm just walked in. You're still here." },
  { id: "marnie-leona-gym", girls: ["marnie", "leona"], title: "Locked In the Gym After Midnight",
    ask: "I'm all sweaty and you're still staring. Bold.",
    picks: [["Marnie", "Good taste. Leona says you're wrong and she wants a rematch. Doors are locked, so nobody's leaving until it's settled."],
            ["Leona", "Marnie is going to be unbearable about this. She wants a rematch. Doors are locked, so nobody's leaving until it's settled."]] },
  { id: "saylor-malibu-outage", girls: ["saylor"], title: "She Turned the Lights Back Off",
    ask: "One candle left. Guess we'll have to sit really close.",
    picks: [["Closer", "Good answer. Yes, the power is back. No, I'm not turning it on. Come closer and I'll tell you why."],
            ["Matches", "You'd rather find more candles? Cute. The power has been back for a while. I'm the one keeping it off. Come find out why."]] },
  { id: "aiko-backstage", girls: ["aiko"], title: "The Encore Nobody Was Supposed to See",
    ask: "Lost my friends. Found you. Fair trade.",
    picks: [["Dance", "Then keep up. I got an invite tonight that just says 'Villa. 4am.' I'm going. Are you?"],
            ["Water", "Taking care of me already? Noted. I got an invite that just says 'Villa. 4am.' I'm going. Are you?"]] },
  { id: "spa-3", girls: ["saylor"], title: "The Spa Closed for One Guest", part: "Part 3", sound: true,
    ask: "She's about to say something she shouldn't." },
  { id: "marnie-leona-cabo", girls: ["marnie", "leona"], title: "The Cabo Bet Nobody Wanted to Win",
    ask: "I lost on purpose. Don't tell anyone.",
    picks: [["Secret", "Our secret, then. She already wants a rematch, and the stakes go up tomorrow. You're the judge."],
            ["Tell", "You wouldn't. Okay, you would. Now she wants a rematch and the stakes go up tomorrow. You're the judge."]] },
  { id: "saylor-spicy-storm-lockin", girls: ["saylor"], title: "Trapped 48 Hours With Saylor",
    ask: "48 hours, one blanket. I call the middle.",
    picks: [["Share", "Smart. It's a small blanket. The roads opened this morning, by the way. I'm still here."],
            ["Fire", "You do the fire, I'll do the wine. The roads opened this morning, by the way. I'm still here."]] },
];

// The front page. Each cover: covers/<id>.mp4 + covers/<id>.jpg and its lettering titles/<id>.png.
// clip = where the story starts in SHORTS.
const COVERS = {
  "private-spa": { title: "Dirty Massage", clip: "spa-1", note: "3 parts" },
  "only-one-bed": { title: "Share My Bed", clip: "saylor-spicy-storm-lockin" },
  "personal-trainer": { title: "Sweat For Me", clip: "marnie-gym-lockin" },
  "dirty-bet": { title: "Loser Obeys", clip: "marnie-leona-cabo" },
  "last-call": { title: "Midnight Sins", clip: "aiko-spicy-last-call" },
  "my-hot-rival": { title: "Hate Me Harder", clip: "leona-yacht-rivals" },
  "lights-out": { title: "Dark Desire", clip: "saylor-malibu-outage" },
  "locked-in": { title: "Take Us Both", clip: "marnie-leona-gym" },
  "backstage-pass": { title: "Backstage Affair", clip: "aiko-backstage" },
};
const HERO = "private-spa";
const ROWS = [
  { name: "Our top 5", ranked: true, covers: ["only-one-bed", "personal-trainer", "dirty-bet", "last-call", "my-hot-rival"] },
  { name: "After dark", covers: ["lights-out", "locked-in", "backstage-pass"] },
];
