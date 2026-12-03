// DEMO CONTENT: ready-made advice articles for the Advice tab.
// Written for the hackathon demo and credited to our made-up demo professionals
// (see data/professionals.js). The helpline numbers are real UK services.

export const TOPICS = [
  { id: "feelings", icon: "💙", label: "Feeling lonely" },
  { id: "cooking", icon: "🍳", label: "Cooking & food" },
  { id: "safety", icon: "🛡️", label: "Staying safe" },
  { id: "self", icon: "🌿", label: "Activities for yourself" },
  { id: "others", icon: "🤝", label: "Activities with others" },
  { id: "friends", icon: "👋", label: "Friends" },
  { id: "family", icon: "🏡", label: "Family" },
  { id: "strangers", icon: "🌍", label: "Meeting new people" },
];

// body: plain paragraphs, "## Heading" lines and "- bullet" lines
export const ARTICLES = [
  {
    id: "lonely-common", topic: "feelings", by: "p01", minutes: 3,
    title: "Feeling lonely is more common than you think",
    summary: "Loneliness isn't a weakness. Here's what it is, and the first small steps that help.",
    body: `Loneliness is the gap between the connection you have and the connection you'd like. You can feel it living alone, or in a busy house. It affects every age, from teenagers to people in their eighties.
## It's a signal, not a failing
Just like hunger tells us to eat, loneliness tells us we need people. It's a normal human feeling and nothing to be ashamed of.
## Small steps that help
- Say hello to one person today: a neighbour, a shop worker, someone on Soul Space.
- Plan one thing to look forward to this week, however small.
- Get outside in daylight for 10 minutes if you can.
- Write down three people you could get back in touch with.
## Be kind to yourself
Rebuilding connection takes time. Every small step counts, even the ones that feel awkward.`,
  },
  {
    id: "extra-help", topic: "feelings", by: "p05", minutes: 3,
    title: "When to get extra help (and where)",
    summary: "If low mood is sticking around, you don't have to cope alone. Free UK services you can contact today.",
    body: `Feeling down now and then is normal. But if you've felt low, hopeless or very anxious for more than two weeks, it's worth talking to someone.
## Signs it's time to talk to someone
- You've stopped enjoying things you used to like.
- Sleep or appetite has changed a lot.
- You feel like a burden, or you're thinking about harming yourself.
## Free places to turn (UK)
- Samaritans: call 116 123, free, any time, day or night.
- Shout: text SHOUT to 85258 for free text support, 24/7.
- Childline (under 19): call 0800 1111.
- NHS 111 if you need urgent advice, or speak to your GP.
- If someone's life is in danger right now, call 999.
## On Soul Space
You can also call or chat to a verified professional from the Call map.`,
  },
  {
    id: "life-change", topic: "feelings", by: "p09", minutes: 4,
    title: "Loneliness after a big life change",
    summary: "Moving home, retiring, a new baby or losing someone can shake up who we see. How to find your feet again.",
    body: `Big changes often take away the everyday contact we didn't notice we relied on: colleagues, the school run, a partner's company.
## Give it a name
Saying "I'm lonely because things have changed" helps. It's a reaction to a real loss, not something wrong with you.
## Rebuild your routine
- Keep one fixed point each day: a walk, a call, a café visit.
- Try one new group a month. It usually takes three visits to feel at home.
- Tell people what's changed. Most are glad to help but don't know how.
## Grief and loneliness
After a bereavement, the loneliness can come in waves. Grief support groups, faith communities and talking therapies can all help.`,
  },
  {
    id: "cook-for-one", topic: "cooking", by: "p13", minutes: 3,
    title: "Cooking for one without the waste",
    summary: "Simple tricks to make cooking for yourself cheaper, easier and more enjoyable.",
    body: `Cooking just for yourself can feel like a chore, but a hot meal is one of the kindest things you can do for your mood.
## Easy wins
- Cook once, eat twice: make 2–4 portions and freeze the rest in labelled tubs.
- Buy frozen veg: it's cheap, healthy and nothing goes off.
- Keep a "basics shelf": tinned tomatoes, lentils, beans, pasta, rice, stock cubes.
## Make it an occasion
Lay the table, put the radio on, or video-call a friend while you both eat. Eating with company, even on screen, makes a difference.
## Try something new
Use "What shall I cook?" in Advice to swipe through simple recipes and save the ones you like.`,
  },
  {
    id: "soup-and-chat", topic: "cooking", by: "p11", minutes: 2,
    title: "Host a simple \"soup and chat\"",
    summary: "One pot of soup is all you need to bring a few neighbours together.",
    body: `Sharing food is one of the oldest ways people connect, and it doesn't need to be fancy.
## How to do it
- Make a big pot of soup (see our tomato and lentil soup recipe).
- Invite two or three neighbours or Soul Space friends, by note or message.
- Keep it short: an hour is plenty.
- Ask everyone to bring bread or a pudding if they like.
## Not up for hosting?
Ask a local community centre, café or faith group. Many already run free lunch clubs you can join.`,
  },
  {
    id: "scams", topic: "safety", by: "p25", minutes: 3,
    title: "Spotting scams and money requests",
    summary: "Kind people get targeted too. The warning signs, and exactly what to do.",
    body: `Most people you'll meet are genuine. But scammers sometimes pretend to be friends to ask for money.
## Warning signs
- They ask for money, gift cards or your bank details, even "just a loan".
- There's a sad story and a rush: "I need it today".
- They want to move the chat off the app quickly.
- They ask you to keep it secret.
## What to do
- Never send money or share bank details with someone you've met online.
- Tap Report on Soul Space. Our safety team will look at it.
- If you've already sent money, tell your bank straight away.
- Forward scam texts to 7726 (it's free).
## Remember
A real friend will never be upset that you said no to sending money.`,
  },
  {
    id: "meet-safely", topic: "safety", by: "p02", minutes: 3,
    title: "Meeting a pen pal in person safely",
    summary: "Ready to meet up? Simple steps so it's safe and relaxed. Adults only.",
    body: `Meeting someone you've got to know on Soul Space can be lovely. Take it at your own pace.
## Before you meet
- Only meet when you both feel ready. There's no rush.
- Video call first so you know they are who they say.
- Tell a friend or family member where you're going and when you'll be back.
## On the day
- Meet somewhere public and busy, like a café or library, in the daytime.
- Get there and home under your own steam.
- Keep your home address private until you know someone well.
## Under 18?
Don't meet up with anyone from the internet without a parent or carer knowing and coming with you.`,
  },
  {
    id: "teen-online", topic: "safety", by: "p32", minutes: 3, audience: "teen",
    title: "Staying safe online for 13–17s",
    summary: "How to enjoy pen pals and chats while keeping yourself safe.",
    body: `On Soul Space, under-18s can only connect with other 13–17s and verified professionals, and your contact details are never shared. You're still the expert on what feels OK.
## Golden rules
- Never share your address, school, phone number or passwords.
- Don't send photos you wouldn't want everyone to see.
- If someone makes you uncomfortable, block and report them. You won't be in trouble.
## Trust your gut
If something feels off, talk to a trusted adult: a parent, carer, teacher or youth worker. You can also call Childline free on 0800 1111.`,
  },
  {
    id: "letters-safely", topic: "safety", by: "p27", minutes: 2,
    title: "Writing letters safely",
    summary: "Why written pen pals send letters through the Soul Space mailbox, and what not to include.",
    body: `Written pen pals are a wonderful way to connect, and many people treasure getting real post.
## Why the Soul Space mailbox?
Letters go to the Soul Space mailbox, not your pen pal's home. Our safety team checks each one, then forwards it. That way nobody ever learns your home address.
## What to leave out
- Your home address and phone number.
- Bank details, passwords or ID.
- Anything you'd be upset to see shared.
## What to put in
Stories, drawings, recipes, photos of your garden, puzzles. Track every letter in the app, from Posted to Delivered.`,
  },
  {
    id: "daily-habits", topic: "self", by: "p23", minutes: 3,
    title: "Small daily habits that lift your mood",
    summary: "Tiny routines that make the days feel fuller, even when you're on your own.",
    body: `When we feel low, days can blur together. A gentle routine gives your day shape.
## Try building in
- Daylight: open the curtains and get outside for 10 minutes.
- Movement: a short walk, chair exercises or stretching.
- Something with your hands: cooking, gardening, knitting, drawing.
- One contact: a message, call or chat with someone.
## Keep it small
Pick just one or two to start. Doing a little every day beats doing a lot once.`,
  },
  {
    id: "ten-solo", topic: "self", by: "p03", minutes: 2,
    title: "Ten things to try on your own this week",
    summary: "Ideas that are free or cheap and get you out and about.",
    body: `Doing things alone can feel daunting, but lots of activities are naturally sociable.
## Ideas
- Visit your local library: many have free talks and reading groups.
- Join a free parkrun or parkwalk on a Saturday morning.
- Go to a museum or gallery on a quiet weekday.
- Try a beginners' class: art, pottery, dance or language.
- Sit in a café with a book or crossword.
- Listen to a new podcast on a walk.
- Plant something, even on a windowsill.
- Write a letter to an old friend.
- Visit a place of worship or community centre open day.
- Learn something online and tell someone about it.`,
  },
  {
    id: "volunteering", topic: "others", by: "p29", minutes: 3,
    title: "Volunteering: helping others helps you too",
    summary: "Giving a little time is one of the best ways to meet people and feel useful.",
    body: `Volunteering gives you a reason to get out, a team to be part of and the good feeling of helping.
## Ways to help
- Charity shops, food banks and community cafés.
- Befriending: chatting by phone to someone who's lonely.
- Gardening, litter picks or conservation groups.
- Reading with children at school or helping at a youth club.
## Getting started
Ask at your library or community centre, or search for volunteering near you. Start with an hour a week and see how it feels.`,
  },
  {
    id: "kind-neighbour", topic: "others", by: "p15", minutes: 2,
    title: "Kindness ideas for a neighbour",
    summary: "Small gestures that brighten someone's day and might start a friendship.",
    body: `Someone near you might be feeling just as lonely as anyone. A small gesture can mean a lot.
## Ideas
- Pop a friendly note through their door with your name.
- Offer to pick something up when you go to the shops.
- Share spare veg, cake or a book you've finished.
- Say hello and ask how they are, then really listen.
## Take it slowly
Not everyone will want to chat, and that's OK. Kindness is never wasted.`,
  },
  {
    id: "old-friend", topic: "friends", by: "p14", minutes: 3,
    title: "Reconnecting with an old friend",
    summary: "It's not as awkward as you think. What to say, and how to keep in touch.",
    body: `Many people would love to hear from an old friend but worry it'll be awkward. Usually, they're delighted.
## What to say
- "I was thinking about you the other day. How are you doing?"
- "This made me think of you" with a photo or memory.
- "It's been too long. Fancy a call next week?"
## Keep it going
Suggest a regular catch-up, like a monthly call or a walk. Friendships stay strong with little and often.
## If they don't reply
People are busy. Don't take it personally. Try once more, or reach out to someone else on your list.`,
  },
  {
    id: "family-far", topic: "family", by: "p10", minutes: 3,
    title: "Staying close to family who live far away",
    summary: "Distance doesn't have to mean drifting apart. Ideas that work for all ages.",
    body: `When family live in another town or country, it's easy to only talk on birthdays. A few habits keep you close.
## Ideas
- Set a regular call time, like Sunday at 6pm.
- Watch the same film or match at the same time and message about it.
- Send post: letters, drawings and photos are lovely to receive.
- Cook the same recipe together over video.
## For grandparents
Ask grandchildren to teach you a game or app. They love being the expert.`,
  },
  {
    id: "parent-lonely", topic: "family", by: "p19", minutes: 4,
    title: "Supporting an older parent who seems lonely",
    summary: "Worried about Mum or Dad? Gentle ways to help without taking over.",
    body: `Loneliness in later life is common, especially after losing a partner or giving up driving.
## Signs to look out for
- They've stopped going to things they used to enjoy.
- They talk about having "nobody to talk to".
- Changes in sleep, eating or looking after themselves.
## How to help
- Talk about it gently: "I've been worried you're on your own a lot."
- Help them find local groups, lunch clubs or a befriending service.
- Set up a regular call, and share the rota with siblings.
- Help them try Soul Space: written pen pals are great if typing is tricky.
## Look after yourself too
Caring from a distance is tiring. It's OK to ask for support.`,
  },
  {
    id: "start-conversation", topic: "strangers", by: "p20", minutes: 3,
    title: "How to start a conversation with someone new",
    summary: "Easy openers and tips for when you feel shy.",
    body: `Most people feel nervous talking to someone new, even if they don't show it.
## Easy openers
- Comment on what's around you: "This queue's moving fast today!"
- Ask about something they're doing: "What are you reading?"
- Give a genuine compliment: "I love your garden."
## Keep it going
Ask open questions that start with "what" or "how", and share a little about yourself too.
## If it doesn't flow
That's fine. Not every chat turns into a friendship, and that's not about you.`,
  },
  {
    id: "local-groups", topic: "strangers", by: "p11", minutes: 3,
    title: "Finding local groups and clubs",
    summary: "Where to look for people who like the same things as you.",
    body: `Shared interests make meeting people much easier: you already have something to talk about.
## Where to look
- Library and community centre noticeboards.
- Soul Space Forums: look for your local area or a topic you love.
- Walking groups, choirs, men's sheds, knit-and-natters and quiz nights.
- Ask your GP about social prescribing: they can link you to local activities.
## Going for the first time
Arrive a little early, introduce yourself to the organiser, and give it a few visits.`,
  },
];

// Recipes for the "What shall I cook?" swiper
export const RECIPES = [
  { id: "veg-pasta", emoji: "🍝", title: "One-pan veggie pasta", minutes: 20, serves: 2, cost: "£", veggie: true,
    colour: ["#ff9a5a", "#e8504a"],
    blurb: "Everything cooks in one pan, so there's hardly any washing up.",
    ingredients: ["150g pasta", "1 tin chopped tomatoes", "1 courgette or a handful of frozen veg", "1 garlic clove", "Handful of spinach", "Grated cheese to serve"],
    steps: ["Chop the veg and garlic.", "Put the pasta, tomatoes, veg, garlic and 400ml water in a big pan.", "Simmer for 12–15 minutes, stirring often, until the pasta is cooked.", "Stir in the spinach, season and top with cheese."],
    share: "Make double and invite a neighbour or pen pal round." },
  { id: "lentil-soup", emoji: "🍅", title: "Tomato and lentil soup", minutes: 35, serves: 4, cost: "£", veggie: true,
    colour: ["#ff6b6b", "#c0392b"],
    blurb: "Cheap, filling and freezes brilliantly. Perfect for a soup and chat.",
    ingredients: ["1 onion", "1 carrot", "100g red lentils", "1 tin chopped tomatoes", "1 litre vegetable stock", "1 tsp cumin (optional)"],
    steps: ["Chop the onion and carrot and soften in a little oil for 5 minutes.", "Add the lentils, tomatoes, stock and cumin.", "Simmer for 25 minutes until the lentils are soft.", "Blend (or mash) and season to taste."],
    share: "Freeze in portions, or take a tub to someone who could do with a hot meal." },
  { id: "egg-rice", emoji: "🍳", title: "Egg fried rice", minutes: 15, serves: 1, cost: "£", veggie: true,
    colour: ["#ffd166", "#f4a261"],
    blurb: "A great way to use up leftover rice and odds and ends of veg.",
    ingredients: ["1 portion cooked, cooled rice", "1 egg", "Handful of frozen peas", "1 spring onion", "1 tbsp soy sauce"],
    steps: ["Heat a little oil in a frying pan.", "Fry the peas for 2 minutes, then add the rice and stir-fry until piping hot.", "Push the rice to one side, scramble the egg, then mix it all together.", "Add soy sauce and sliced spring onion."],
    share: "Food safety: cool leftover rice quickly and only reheat it once." },
  { id: "jacket-potato", emoji: "🥔", title: "Quick jacket potato", minutes: 12, serves: 1, cost: "£", veggie: false,
    colour: ["#c49a6c", "#8d6e63"],
    blurb: "Done in the microwave in minutes. Top it with whatever you fancy.",
    ingredients: ["1 large potato", "Small tin of tuna or beans", "Sweetcorn", "Spoonful of mayo or a little butter", "Salad to serve"],
    steps: ["Prick the potato all over with a fork.", "Microwave on high for 8–10 minutes, turning halfway, until soft.", "Mix the tuna, sweetcorn and mayo (or heat the beans).", "Split the potato and pile on the filling."],
    share: "Have a 'potato night' with friends and everyone brings a topping." },
  { id: "chickpea-curry", emoji: "🍛", title: "Chickpea and spinach curry", minutes: 25, serves: 3, cost: "££", veggie: true,
    colour: ["#f6c453", "#e07a1f"],
    blurb: "Mild, warming and full of goodness. Spice it up if you like.",
    ingredients: ["1 onion", "1 tin chickpeas", "1 tin chopped tomatoes", "2 tbsp curry paste", "Half a tin of coconut milk", "2 handfuls of spinach", "Rice or naan to serve"],
    steps: ["Soften the chopped onion in a little oil.", "Stir in the curry paste for a minute.", "Add the chickpeas, tomatoes and coconut milk and simmer for 15 minutes.", "Stir in the spinach until wilted. Serve with rice."],
    share: "Swap recipes with your pen pal: what's their favourite curry?" },
  { id: "banana-pancakes", emoji: "🥞", title: "Banana oat pancakes", minutes: 15, serves: 2, cost: "£", veggie: true,
    colour: ["#ffe29a", "#f7b267"],
    blurb: "Three ingredients, no flour, and a lovely weekend treat.",
    ingredients: ["1 ripe banana", "2 eggs", "4 tbsp oats", "Berries or yoghurt to serve"],
    steps: ["Mash the banana, then whisk in the eggs and oats.", "Heat a little oil in a non-stick pan.", "Cook small spoonfuls for 2 minutes each side.", "Serve with berries or yoghurt."],
    share: "Great to make with grandchildren over video call." },
  { id: "traybake", emoji: "🥕", title: "Sausage and veg traybake", minutes: 40, serves: 2, cost: "££", veggie: false,
    colour: ["#a8e063", "#56ab2f"],
    blurb: "Chuck it all on one tray and let the oven do the work.",
    ingredients: ["4 sausages (or veggie sausages)", "2 potatoes", "1 red onion", "1 pepper", "Handful of cherry tomatoes", "Dried herbs"],
    steps: ["Heat the oven to 200°C (180°C fan).", "Chop the veg into chunks, toss with oil and herbs on a tray.", "Add the sausages and roast for 35 minutes, turning halfway.", "Check the sausages are cooked through before serving."],
    share: "Leftovers make a great lunch the next day." },
  { id: "overnight-oats", emoji: "🥣", title: "Overnight oats", minutes: 5, serves: 1, cost: "£", veggie: true,
    colour: ["#cfd9df", "#8ea6c9"],
    blurb: "Make it before bed, and breakfast is ready when you wake up.",
    ingredients: ["40g oats", "100ml milk", "2 tbsp yoghurt", "Handful of fruit", "Drizzle of honey"],
    steps: ["Mix the oats, milk and yoghurt in a jar or bowl.", "Cover and leave in the fridge overnight.", "In the morning, top with fruit and honey."],
    share: "Try a new topping each day and tell your pen pal your favourite." },
];

export const topicOf = (id) => TOPICS.find((t) => t.id === id);
