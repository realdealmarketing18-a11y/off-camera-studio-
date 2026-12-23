// Everything a fan sees in the fan app. Edit here; index.html does the rest.
// LINKS: paste the full https:// address of each girl's page. "all" is used when hers is empty.
const LINKS = { all: "", saylor: "", marnie: "", leona: "", aiko: "", tessa: "" };

const GIRLS = {
  saylor: { name: "Saylor", age: 28, line: "Turns the lights off, then asks if you're scared of the dark.",
    about: [["Where to find her", "Malibu, on the terrace, in satin, with the phone face down."],
            ["What she's like", "Warm and playful. She'll laugh at you first and pull you closer second."],
            ["Her rule", "If the power comes back, nobody mentions it."]],
    photos: ["saylor", "saylor-poolside", "saylor-lounge", "saylor-corridor", "saylor-door", "saylor-knee"] },
  marnie: { name: "Marnie", age: 28, line: "Locks the gym at midnight. With you still in it.",
    about: [["Where to find her", "A London gym after closing, or a beach bar in Cabo."],
            ["What she's like", "Posh accent, filthy grin, terrible loser."],
            ["Her rule", "You don't leave before the last set."]],
    photos: ["marnie", "marnie-leona-gym"] },
  leona: { name: "Leona", age: 29, line: "She'll beat you, and make you thank her for it.",
    about: [["Where to find her", "The top deck of somebody else's yacht."],
            ["What she's like", "Ice cold until you win one. Then watch what happens."],
            ["Her rule", "Loser does what the winner says."]],
    photos: ["leona", "marnie-leona-gym"] },
  aiko: { name: "Aiko", age: 27, line: "Pours the last drink. Decides who stays.",
    about: [["Where to find her", "Behind the bar after last call, or backstage at 2am."],
            ["What she's like", "Slow smile, sharp tongue. She doesn't flirt, until tonight."],
            ["Her rule", "The door locks in ten minutes. Pick a side."]],
    photos: ["aiko"] },
  tessa: { name: "Tessa", age: 27, line: "She blushes first. Then she says what you were thinking.",
    about: [["Where to find her", "Her vintage dress shop in New Orleans, after closing."],
            ["What she's like", "Quiet for ten minutes. Then you forget who's supposed to be the shy one."],
            ["Her rule", "If you pick the dress, you have to see it on."]],
    photos: ["tessa", "tessa-close"] },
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

// The front page. Each cover: covers/<pic>.mp4 + covers/<pic>.jpg (pic is the id if left out) and its lettering titles/<id>.png.
// A new picture always gets a new pic name (-2, -3…): phones keep showing the old file when a name is reused.
// clips = the free parts, in order (ids from SHORTS). next = the locked part that opens her Fanvue page.
const COVERS = {
  "private-spa": { pic: "private-spa-3", title: "Dirty Massage", clips: ["spa-1", "spa-2", "spa-3"],
    line: "She booked out the whole spa. Then someone knocked.", next: "Her 5pm is in the room. So are you." },
  "only-one-bed": { pic: "only-one-bed-3", title: "Share My Bed", clips: ["saylor-spicy-storm-lockin"],
    line: "A snowstorm, one cabin, one blanket.", next: "The roads are open. She isn't leaving." },
  "personal-trainer": { pic: "personal-trainer-3", title: "Sweat For Me", clips: ["marnie-gym-lockin"],
    line: "Her last client left at midnight. You didn't.", next: "Someone else has a key." },
  "dirty-bet": { pic: "dirty-bet-2", title: "Loser Obeys", clips: ["marnie-leona-cabo"],
    line: "One bet in Cabo. The loser does whatever the winner says.", next: "She wants a rematch, and you're the judge." },
  "last-call": { pic: "last-call-3", title: "Midnight Sins", clips: ["aiko-spicy-last-call"],
    line: "Last call was an hour ago. She's still pouring.", next: "She locks up. You're inside." },
  "my-hot-rival": { pic: "my-hot-rival-3", title: "Hate Me Harder", clips: ["leona-yacht-rivals"],
    line: "Same yacht. Same sunset. She dressed to win.", next: "Round two is tonight." },
  "lights-out": { pic: "lights-out-3", title: "Dark Desire", clips: ["saylor-malibu-outage"],
    line: "The power came back at 11:52. She switched it off at 11:53.", next: "She tells you why." },
  "locked-in": { pic: "locked-in-2", title: "Take Us Both", clips: ["marnie-leona-gym"],
    line: "Two girls, one gym, and the only keys.", next: "Nobody leaves until it's settled." },
  "backstage-pass": { pic: "backstage-pass-4", title: "Backstage Affair", clips: ["aiko-backstage"],
    line: "The show ended at 2am. She didn't.", next: "The invite says: Villa. 4am." },
};
// Home page. The big sliding banner, then the category circles, then the rows.
const BANNER = ["private-spa", "only-one-bed", "dirty-bet", "last-call", "my-hot-rival"];
const KINDS = {
  "romance": { name: "Romance", covers: ["only-one-bed", "lights-out", "private-spa"] },
  "rivals": { name: "Rivals", covers: ["my-hot-rival", "dirty-bet", "locked-in"] },
  "after-hours": { name: "After hours", covers: ["last-call", "personal-trainer", "backstage-pass", "lights-out"] },
  "locked-in": { name: "Locked in", covers: ["personal-trainer", "only-one-bed", "locked-in"] },
  "two-girls": { name: "Two girls", covers: ["locked-in", "dirty-bet"] },
};
const ROWS = [
  { name: "Our top 5", ranked: true, covers: ["only-one-bed", "personal-trainer", "dirty-bet", "last-call", "my-hot-rival"] },
  { name: "New stories", id: "all", fresh: true, covers: ["backstage-pass", "locked-in", "lights-out", "private-spa"] },
  { kind: "after-hours" },
  { kind: "rivals" },
];
