const $ = selector => document.querySelector(selector);
const app = $('#app');
const loader = $('#loader');
const loginForm = $('#auth-form');
const loginNotice = $('#notice');
const memberApp = $('#welcome');
const chatMessages = $('#messages');
const emojiCategories = {
  smileys: { label: 'Smileys', icon: '☺', items: ['😀 Grinning face','😃 Smiling face','😄 Smile','😁 Beaming','😆 Laughing','😅 Sweat smile','😂 Tears of joy','🤣 Rolling laugh','🥲 Smiling tear','😊 Blush','😇 Halo','🙂 Slight smile','🙃 Upside down','😉 Wink','😌 Relieved','😍 Heart eyes','🥰 Smiling hearts','😘 Kiss','😗 Kissing','😙 Smile kiss','😋 Yummy','😛 Tongue','😜 Winking tongue','🤪 Zany','😝 Squint tongue','🤑 Money face','🤗 Hug','🤭 Hand over mouth','🫢 Peeking','🫣 Peeking eye','🤫 Shush','🤔 Thinking','🫡 Salute','🤐 Zipper mouth','🤨 Raised brow','😐 Neutral','😑 Expressionless','😶 Silent','🫥 Dotted line','😏 Smirk','😒 Unamused','🙄 Eye roll','😬 Grimace','😮‍💨 Sigh','🤥 Lying','😔 Pensive','😪 Sleepy','🤤 Drool','😴 Sleeping','🥱 Yawn','😷 Mask','🤒 Thermometer','🤕 Bandage','🤢 Nausea','🤮 Vomit','🥵 Hot','🥶 Cold','🥴 Woozy','😵 Dizzy','🤯 Exploding head','🥳 Party','🥹 Holding back tears','🥺 Pleading','😢 Cry','😭 Sobbing','😤 Triumph','😠 Angry','😡 Rage','🤬 Swearing','😈 Devil','👿 Angry devil','💀 Skull','☠️ Crossbones','💩 Pile','🤡 Clown','👻 Ghost','👽 Alien','🤖 Robot','🎃 Pumpkin'] },
  people: { label: 'People', icon: '♙', items: ['👋 Wave','🤚 Raised back hand','🖐️ Hand fingers','✋ Raised hand','🖖 Vulcan','🫱 Right hand','🫲 Left hand','🫳 Palm down','🫴 Palm up','👌 OK','🤌 Pinched fingers','🤏 Pinching','✌️ Victory','🤞 Crossed fingers','🫰 Finger heart','🤟 Love you','🤘 Rock on','🤙 Call me','👈 Point left','👉 Point right','👆 Point up','👇 Point down','☝️ Index up','🫵 Point at you','👍 Thumbs up','👎 Thumbs down','✊ Fist','👊 Punch','🤛 Left fist','🤜 Right fist','👏 Clap','🙌 Raise hands','🫶 Heart hands','👐 Open hands','🤲 Palms up','🤝 Handshake','🙏 Pray','✍️ Writing','💅 Nail polish','💪 Flex','🦾 Mechanical arm','🧠 Brain','👀 Eyes','👁️ Eye','👄 Mouth','🫦 Biting lip','👶 Baby','🧑 Person','👩 Woman','👨 Man','🧑‍💻 Technologist','🧑‍🎨 Artist','🧑‍🚀 Astronaut','🕵️ Detective','🧙 Mage','🧛 Vampire','🧟 Zombie','🧜 Mermaid','🧝 Elf','🧞 Genie','🧚 Fairy','🧌 Troll','🧑‍🚒 Firefighter','🧑‍⚕️ Health worker','🧑‍🏫 Teacher','🧑‍🍳 Cook','🧑‍🔧 Mechanic'] },
  nature: { label: 'Nature', icon: '♧', items: ['🐶 Dog','🐱 Cat','🐭 Mouse','🐹 Hamster','🐰 Rabbit','🦊 Fox','🐻 Bear','🐼 Panda','🐨 Koala','🐯 Tiger','🦁 Lion','🐮 Cow','🐷 Pig','🐸 Frog','🐵 Monkey','🐧 Penguin','🐦 Bird','🦆 Duck','🦉 Owl','🦇 Bat','🐺 Wolf','🐗 Boar','🐴 Horse','🦄 Unicorn','🐝 Bee','🦋 Butterfly','🐌 Snail','🐞 Ladybug','🐜 Ant','🪲 Beetle','🕷️ Spider','🦂 Scorpion','🐢 Turtle','🐍 Snake','🦎 Lizard','🦖 T-Rex','🦕 Dino','🐙 Octopus','🦑 Squid','🦀 Crab','🦞 Lobster','🐠 Tropical fish','🐬 Dolphin','🐳 Whale','🦈 Shark','🐊 Crocodile','🐅 Tiger','🦓 Zebra','🦍 Gorilla','🦧 Orangutan','🌵 Cactus','🌲 Evergreen','🌳 Tree','🌴 Palm tree','🌱 Seedling','🌿 Herb','☘️ Shamrock','🍀 Four leaf clover','🍁 Maple leaf','🍂 Fallen leaf','🍃 Leaves','🌾 Sheaf','🌷 Tulip','🌹 Rose','🥀 Wilted rose','🌺 Hibiscus','🌸 Blossom','🌼 Daisy','🌻 Sunflower','🌞 Sun face','🌝 Moon face','🌚 New moon','🌙 Crescent moon','⭐ Star','🌟 Glowing star','🌌 Milky Way','☁️ Cloud','🌧️ Rain','⛈️ Storm','❄️ Snowflake','🌈 Rainbow','⚡ Lightning','🔥 Fire','💧 Droplet','🌊 Wave'] },
  food: { label: 'Food', icon: '♨', items: ['🍏 Green apple','🍎 Red apple','🍐 Pear','🍊 Orange','🍋 Lemon','🍌 Banana','🍉 Watermelon','🍇 Grapes','🍓 Strawberry','🫐 Blueberries','🍒 Cherries','🍑 Peach','🥭 Mango','🍍 Pineapple','🥥 Coconut','🥝 Kiwi','🍅 Tomato','🥑 Avocado','🍆 Eggplant','🥔 Potato','🥕 Carrot','🌽 Corn','🌶️ Chili','🫑 Pepper','🥒 Cucumber','🥬 Leafy green','🥦 Broccoli','🧄 Garlic','🧅 Onion','🍄 Mushroom','🥜 Peanuts','🌰 Chestnut','🍞 Bread','🥐 Croissant','🥨 Pretzel','🧀 Cheese','🥚 Egg','🍳 Cooking','🧇 Waffle','🥞 Pancakes','🧈 Butter','🍖 Meat','🍗 Poultry','🥩 Steak','🥓 Bacon','🍔 Burger','🍟 Fries','🍕 Pizza','🌭 Hot dog','🥪 Sandwich','🌮 Taco','🌯 Burrito','🫔 Tamale','🥗 Salad','🍝 Pasta','🍜 Noodles','🍣 Sushi','🍱 Bento','🥟 Dumpling','🍤 Shrimp','🍙 Rice ball','🍚 Rice','🍦 Soft serve','🍨 Ice cream','🍩 Donut','🍪 Cookie','🎂 Cake','🍰 Shortcake','🧁 Cupcake','🍫 Chocolate','🍿 Popcorn','🍭 Lollipop','🍬 Candy','☕ Coffee','🫖 Teapot','🍵 Tea','🧋 Boba','🥤 Cup with straw','🍺 Beer','🍷 Wine','🥂 Cheers','🍹 Cocktail','🧃 Juice'] },
  activity: { label: 'Activity', icon: '⚽', items: ['⚽ Soccer','🏀 Basketball','🏈 Football','⚾ Baseball','🥎 Softball','🎾 Tennis','🏐 Volleyball','🏉 Rugby','🥏 Disc','🎱 Billiards','🪀 Yo-yo','🏓 Ping pong','🏸 Badminton','🏒 Hockey','🥅 Goal','⛳ Golf','🪁 Kite','🏹 Archery','🎣 Fishing','🤿 Diving','🥊 Boxing','🥋 Martial arts','🎽 Running shirt','🛹 Skateboard','🛼 Roller skate','🛷 Sled','⛸️ Ice skate','🥌 Curling','🎿 Ski','⛷️ Skier','🏂 Snowboard','🏋️ Weight lifting','🤼 Wrestling','🤸 Cartwheel','⛹️ Basketball player','🤺 Fencing','🤾 Handball','🏌️ Golf player','🏇 Horse racing','🧘 Meditation','🏄 Surfing','🚣 Rowing','🧗 Climbing','🚵 Mountain bike','🚴 Cycling','🏆 Trophy','🥇 Gold medal','🥈 Silver medal','🥉 Bronze medal','🏅 Medal','🎖️ Military medal','🎗️ Reminder ribbon','🎟️ Admission tickets','🎫 Ticket','🎪 Circus','🤹 Juggling','🎭 Theater','🩰 Ballet','🎨 Palette','🎬 Clapper','🎤 Microphone','🎧 Headphones','🎼 Music','🎹 Piano','🥁 Drum','🎷 Saxophone','🎺 Trumpet','🎸 Guitar','🪕 Banjo','🎻 Violin','🎲 Dice','♟️ Chess','🎯 Bullseye','🎳 Bowling','🎮 Video game','🕹️ Joystick','🎰 Slot machine','🧩 Puzzle'] },
  travel: { label: 'Travel', icon: '✈', items: ['🚗 Car','🚕 Taxi','🚙 SUV','🚌 Bus','🚎 Trolley','🏎️ Race car','🚓 Police car','🚑 Ambulance','🚒 Fire engine','🚐 Minibus','🛻 Pickup','🚚 Delivery truck','🚛 Articulated truck','🚜 Tractor','🛵 Scooter','🏍️ Motorcycle','🛺 Rickshaw','🚲 Bicycle','🛴 Kick scooter','🛹 Skateboard','🛼 Roller skate','🚏 Bus stop','🛣️ Motorway','🛤️ Railway','🛢️ Oil drum','⛽ Fuel pump','🛞 Wheel','🚨 Light','🚥 Traffic light','🚦 Traffic light','🚧 Construction','⚓ Anchor','🛟 Life ring','⛵ Sailboat','🛶 Canoe','🚤 Speedboat','🛳️ Passenger ship','⛴️ Ferry','🛥️ Motor boat','🚢 Ship','✈️ Airplane','🛩️ Small plane','🛫 Departure','🛬 Arrival','🪂 Parachute','💺 Seat','🚁 Helicopter','🚟 Cable car','🚠 Mountain cableway','🚡 Aerial tramway','🛰️ Satellite','🚀 Rocket','🛸 UFO','🌍 Earth Europe','🌎 Earth Americas','🌏 Earth Asia','🌋 Volcano','🏔️ Mountain','⛰️ Mountain','🗻 Mount Fuji','🏕️ Camping','🏖️ Beach','🏜️ Desert','🏝️ Island','🏞️ Park','🏟️ Stadium','🏛️ Classical building','🏗️ Building under construction','🧱 Brick','🏘️ Houses','🏠 Home','🏰 Castle','🏯 Japanese castle','🗼 Tower','🗽 Statue of Liberty','⛲ Fountain','⛺ Tent','🌁 Fog','🌃 Night stars','🌆 City dusk','🌇 Sunset','🌉 Bridge at night','🎠 Carousel','🎡 Ferris wheel','🎢 Roller coaster','💈 Barber pole','🎪 Circus tent'] },
  symbols: { label: 'Symbols', icon: '✦', items: ['❤️ Red heart','🧡 Orange heart','💛 Yellow heart','💚 Green heart','💙 Blue heart','💜 Purple heart','🖤 Black heart','🤍 White heart','🤎 Brown heart','🩶 Gray heart','🩷 Pink heart','🩵 Light blue heart','🩷 Pink heart','💔 Broken heart','❤️‍🔥 Heart on fire','❤️‍🩹 Mending heart','💕 Two hearts','💞 Revolving hearts','💓 Beating heart','💗 Growing heart','💖 Sparkling heart','💘 Heart arrow','💝 Heart ribbon','💟 Heart decoration','☮️ Peace','✝️ Cross','☪️ Star crescent','🕉️ Om','☸️ Dharma wheel','✡️ Star of David','🔯 Six pointed star','🕎 Menorah','☯️ Yin yang','☦️ Orthodox cross','🛐 Place of worship','⛎ Ophiuchus','♈ Aries','♉ Taurus','♊ Gemini','♋ Cancer','♌ Leo','♍ Virgo','♎ Libra','♏ Scorpio','♐ Sagittarius','♑ Capricorn','♒ Aquarius','♓ Pisces','🆔 ID button','⚛️ Atom','🉑 Accept','☢️ Radioactive','☣️ Biohazard','📴 Mobile off','📳 Vibration','🈶 Japanese here','🈚 Free','🈸 Application','🈺 Open','🈷️ Monthly','✴️ Eight point star','🆚 VS button','💮 White flower','🉐 Bargain','㊙️ Secret','㊗️ Congratulations','🈴 Passing grade','🈵 No vacancy','🈹 Discount','🈲 Prohibited','🅰️ A button','🅱️ B button','🆎 AB button','🆑 CL button','🅾️ O button','🆘 SOS','❌ Cross mark','⭕ Hollow red circle','🛑 Stop sign','⛔ No entry','📛 Name badge','🚫 Prohibited','💯 Hundred points','💢 Anger symbol','♨️ Hot springs','🚷 No pedestrians','🚯 No littering','🚳 No bicycles','🚱 Non-potable water','🔞 No minors','📵 No phones','🔕 Bell slash','🔔 Bell','🎵 Music note','🎶 Musical notes','🕒 Clock','🔒 Locked','🔓 Unlocked','🔑 Key','🗝️ Old key','🔗 Link','🧲 Magnet','🪄 Magic wand','✨ Sparkles','🌟 Star','💫 Dizzy','⚡ Lightning','🔥 Fire','💥 Collision','🎉 Party popper','🎊 Confetti','🎈 Balloon','🎁 Gift','🏁 Checkered flag','🚩 Flag','🏴 Black flag','🏳️ White flag','🏳️‍🌈 Rainbow flag','🏳️‍⚧️ Trans flag'] }
};
let member = null;
let ownProfile = null;
let activeTab = 'home';
let chatLoaded = false;
let chatTimer = null;
let lastMessageId = '0';
let activeChannel = 'chat';
let chatGeneration = 0;
let pendingAvatar;
let pendingBanner;
let hasPendingAvatar = false;
let hasPendingBanner = false;
let pendingChatPhoto = null;
let replyingTo = null;
const reactionChoices = ['😀','😂','🥲','😮','😢','🔥','👍','👎','🎉','👀','🤍','🖤','🙌','✨','💯','🤝'];
let cropBitmap = null;
let cropKind = null;
let cropImage = null;
let cropImageUrl = null;
let toastTimer;

async function request(path, method = 'GET', data) {
  const options = { method, cache: 'no-store', headers: {} };
  if (data !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

function showToast(message, error = false) {
  const toast = $('#app-toast');
  toast.textContent = message;
  toast.classList.toggle('toast-error', error);
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

function validMemberNumber(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 999999;
}

function setAvatar(img, fallback, source) {
  if (!source) {
    img.hidden = true;
    fallback.hidden = false;
    img.removeAttribute('src');
    return;
  }
  fallback.hidden = true;
  img.hidden = false;
  img.onerror = () => {
    img.hidden = true;
    fallback.hidden = false;
  };
  img.src = source;
}

function effectClass(node, effect) {
  node.classList.remove('profile-effect-none', 'profile-effect-halo', 'profile-effect-scanline', 'profile-effect-glitch', 'profile-effect-orbit', 'profile-effect-frost');
  node.classList.add('profile-effect-' + (['none', 'halo', 'scanline', 'glitch', 'orbit', 'frost'].includes(effect) ? effect : 'none'));
}

function frameClass(node, frame) {
  node.classList.remove('avatar-frame-circle', 'avatar-frame-rounded', 'avatar-frame-square');
  node.classList.add('avatar-frame-' + (['circle', 'rounded', 'square'].includes(frame) ? frame : 'circle'));
}

function styleClass(node, prefix, value, allowed, fallback) {
  if (!node) return;
  allowed.forEach(item => node.classList.remove(prefix + item));
  node.classList.add(prefix + (allowed.includes(value) ? value : fallback));
}

function applyProfileStyle(profile) {
  const decorationTargets = document.querySelectorAll('.large-avatar,.rail-avatar-button,.avatar-preview,.profile-shortcut .avatar-frame,#modal-avatar-frame');
  decorationTargets.forEach(node => styleClass(node, 'avatar-decoration-', profile.decoration, ['none','crest','laurel','diamond','halo','orbit'], 'none'));
  styleClass($('#home-username'), 'profile-name-', profile.nameFont, ['clean','serif','mono','rounded'], 'clean');
  styleClass($('#modal-display-name'), 'profile-name-', profile.nameFont, ['clean','serif','mono','rounded'], 'clean');
  styleClass($('#home-profile-card'), 'profile-card-', profile.cardStyle, ['classic','compact','showcase'], 'classic');
  styleClass($('#modal-profile-card'), 'profile-card-', profile.cardStyle, ['classic','compact','showcase'], 'classic');
  styleClass($('.home-profile-line'), 'profile-tone-', profile.accent, ['silver','ash','charcoal'], 'silver');
  styleClass($('#modal-profile-card'), 'profile-tone-', profile.accent, ['silver','ash','charcoal'], 'silver');
  const colorOne = /^#[0-9a-f]{6}$/i.test(profile.colorOne || '') ? profile.colorOne : '#303033';
  const colorTwo = /^#[0-9a-f]{6}$/i.test(profile.colorTwo || '') ? profile.colorTwo : '#111113';
  const profileCards = [$('.home-profile-line'),$('#modal-profile-card'),$('#profile-live-preview')];
  const profileBanners = [$('.dashboard-banner'),$('#modal-banner').parentElement];
  [...profileCards,...profileBanners].forEach(node=>{node.style.setProperty('--profile-color-one',colorOne);node.style.setProperty('--profile-color-two',colorTwo);});
  profileCards.forEach(node=>{
    styleClass(node,'profile-bg-',profile.profileBackground,['solid','gradient'],'gradient');
    styleClass(node,'profile-motion-',profile.gradientMotion,['none','drift','shimmer'],'drift');
    styleClass(node,'profile-border-',profile.borderStyle,['solid','double','glow'],'glow');
    styleClass(node,'profile-ambient-',profile.ambientEffect,['none','grain','spark'],'none');
  });
  profileBanners.forEach(node=>{styleClass(node,'profile-bg-',profile.profileBackground,['solid','gradient'],'gradient');styleClass(node,'profile-motion-',profile.gradientMotion,['none','drift','shimmer'],'drift');styleClass(node,'profile-banner-motion-',profile.bannerMotion,['static','drift','shine'],'static');});
  $('#home-member-title').textContent = profile.memberTitle || '';
  $('#home-member-title').hidden = !profile.memberTitle;
  $('#modal-member-title').textContent = profile.memberTitle || '';
  $('#modal-member-title').hidden = !profile.memberTitle;
  $('#home-profile-quote').textContent = profile.quote ? '“' + profile.quote + '”' : '';
  $('#home-profile-quote').hidden = !profile.quote;
  $('#modal-profile-quote').textContent = profile.quote ? '“' + profile.quote + '”' : '';
  $('#modal-profile-quote').hidden = !profile.quote;
}

function applyProfile(profile) {
  ownProfile = profile;
  if (!member) return;
  const displayName = profile.displayName || member.username;
  const number = String(member.accountNumber).padStart(6, '0');
  $('#app-display-name').textContent = displayName;
  $('#app-member-number').textContent = '#' + number;
  $('#home-username').textContent = member.username;
  $('#home-bio-preview').textContent = profile.bio || 'Your private space is ready whenever you are.';
  $('#home-profile-status').textContent = profile.status || '';
  $('#home-profile-status').hidden = !profile.status;
  $('#home-member-id').textContent = number;
  $('#home-banner-id').textContent = number;
  $('#settings-username').textContent = member.username;
  $('#settings-member-number').textContent = number;
  $('#account-detail-username').textContent = member.username;
  $('#account-detail-number').textContent = number;
  $('#chat-self-name').textContent = displayName;
  $('#home-avatar-fallback').textContent = displayName[0]?.toUpperCase() || 'L';
  $('#app-avatar-fallback').textContent = displayName[0]?.toUpperCase() || 'L';
  $('#chat-self-fallback').textContent = displayName[0]?.toUpperCase() || 'L';
  setAvatar($('#app-avatar'), $('#app-avatar-fallback'), profile.avatar);
  setAvatar($('#home-avatar'), $('#home-avatar-fallback'), profile.avatar);
  setAvatar($('#chat-self-avatar'), $('#chat-self-fallback'), profile.avatar);
  const banner = $('#home-banner');
  if (profile.banner) {
    banner.src = profile.banner;
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.removeAttribute('src');
  }
  document.querySelectorAll('.profile-shortcut,.large-avatar,.rail-avatar-button,.avatar-preview,.modal-avatar').forEach(node => effectClass(node, profile.effect));
  document.querySelectorAll('.profile-shortcut,.large-avatar,.rail-avatar-button,.avatar-preview,.modal-avatar').forEach(node => frameClass(node, profile.frame));
  $('.dashboard-banner').classList.remove('banner-effect-grid', 'banner-effect-soft', 'banner-effect-scan', 'banner-effect-none');
  $('.dashboard-banner').classList.add('banner-effect-' + (profile.bannerEffect || 'grid'));
  $('#modal-banner').parentElement.classList.remove('banner-effect-grid', 'banner-effect-soft', 'banner-effect-scan', 'banner-effect-none');
  $('#modal-banner').parentElement.classList.add('banner-effect-' + (profile.bannerEffect || 'grid'));
  $('#profile-display-name').value = profile.displayName || member.username;
  $('#profile-bio').value = profile.bio || '';
  $('#profile-status').value = profile.status || '';
  $('#profile-pronouns').value = profile.pronouns || '';
  $('#bio-count').textContent = $('#profile-bio').value.length + ' / 350';
  $('#profile-effect').value = profile.effect || 'none';
  $('#profile-frame').value = profile.frame || 'circle';
  $('#banner-effect').value = profile.bannerEffect || 'grid';
  $('#profile-decoration').value = profile.decoration || 'none';
  $('#profile-name-font').value = profile.nameFont || 'clean';
  $('#profile-card-style').value = profile.cardStyle || 'classic';
  $('#profile-accent').value = profile.accent || 'silver';
  $('#profile-member-title').value = profile.memberTitle || '';
  $('#profile-quote').value = profile.quote || '';
  $('#profile-color-one').value = profile.colorOne || '#303033';
  $('#profile-color-two').value = profile.colorTwo || '#111113';
  $('#profile-color-one-label').textContent = $('#profile-color-one').value.toUpperCase();
  $('#profile-color-two-label').textContent = $('#profile-color-two').value.toUpperCase();
  $('#profile-background').value = profile.profileBackground || 'gradient';
  $('#profile-gradient-motion').value = profile.gradientMotion || 'drift';
  $('#profile-border-style').value = profile.borderStyle || 'glow';
  $('#profile-ambient-effect').value = profile.ambientEffect || 'none';
  $('#profile-banner-motion').value = profile.bannerMotion || 'static';
  $('#title-count').textContent = ($('#profile-member-title').value.length) + ' / 32';
  $('#quote-count').textContent = ($('#profile-quote').value.length) + ' / 120';
  $('#avatar-preview').src = profile.avatar || '';
  $('#avatar-preview').hidden = !profile.avatar;
  $('#avatar-placeholder').hidden = !!profile.avatar;
  $('#banner-preview').src = profile.banner || '';
  $('#banner-preview').hidden = !profile.banner;
  $('#banner-placeholder').hidden = !!profile.banner;
  applyProfileStyle(profile);
  syncProfilePreview();
}

async function loadOwnProfile() {
  try {
    const result = await request('/api/profile');
    applyProfile(result.profile);
  } catch (error) {
    showToast(error.message, true);
  }
}

function showMemberApp(user) {
  member = user;
  app.classList.add('member-view');
  $('#auth').hidden = true;
  memberApp.hidden = false;
  const number = String(user.accountNumber ?? user.account_number ?? '').padStart(6, '0');
  const username = user.username || 'Member';
  $('#app-display-name').textContent = username;
  $('#home-username').textContent = username;
  $('#home-member-id').textContent = number;
  $('#home-banner-id').textContent = number;
  $('#app-member-number').textContent = '#' + number;
  $('#settings-username').textContent = username;
  $('#settings-member-number').textContent = number;
  $('#account-detail-username').textContent = username;
  $('#account-detail-number').textContent = number;
  $('#chat-self-name').textContent = username;
  $('#home-avatar-fallback').textContent = username[0].toUpperCase();
  $('#app-avatar-fallback').textContent = username[0].toUpperCase();
  $('#chat-self-fallback').textContent = username[0].toUpperCase();
  const now = new Date();
  $('#home-welcome').textContent = 'Welcome,';
  $('#home-date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  switchTab('home');
  loadOwnProfile();
}

function revealHomepage() {
  const nodes = document.querySelectorAll('.tab-page.active .reveal:not(.revealed)');
  if (!('IntersectionObserver' in window)) {
    nodes.forEach(node => node.classList.add('revealed'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -25px 0px' });
  nodes.forEach(node => observer.observe(node));
}

function switchTab(tab) {
  if (!['home', 'chat', 'tools', 'apis', 'settings'].includes(tab)) return;
  activeTab = tab;
  document.querySelectorAll('[data-tab-button]').forEach(button => {
    const selected = button.dataset.tabButton === tab;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', String(selected));
  });
  document.querySelectorAll('.tab-page').forEach(page => {
    const selected = page.id === 'tab-' + tab;
    page.hidden = !selected;
    page.classList.toggle('active', selected);
  });
  clearTimeout(chatTimer);
  if (tab === 'chat') {
    const loading = loadChat();
    scheduleChatPoll();
    revealHomepage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return loading;
  }
  revealHomepage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-tab-button]').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tabButton)));
document.querySelectorAll('[data-open-tab]').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.openTab)));
$('#profile-shortcut').addEventListener('click', () => openMemberProfile(member?.accountNumber));
$('#home-avatar-button').addEventListener('click', () => openMemberProfile(member?.accountNumber));
$('#chat-self-profile').addEventListener('click', () => openMemberProfile(member?.accountNumber));
$('#edit-profile-shortcut').addEventListener('click', () => switchTab('settings'));
$('#chat-profile-settings').addEventListener('click', () => switchTab('settings'));

async function openMemberProfile(memberNumber) {
  if (!memberNumber) return;
  const modal = $('#profile-modal');
  modal.hidden = false;
  $('#modal-display-name').textContent = 'Loading profile…';
  $('#modal-bio').textContent = '';
  $('#modal-pronouns').textContent = ''; $('#modal-pronouns').hidden = true;
  $('#modal-status').textContent = ''; $('#modal-status').hidden = true;
  try {
    const result = await request('/api/member-profile?memberNumber=' + encodeURIComponent(memberNumber));
    const profile = result.profile;
    const number = String(profile.accountNumber).padStart(6, '0');
    $('#modal-display-name').textContent = profile.displayName || profile.username;
    $('#modal-username').textContent = '@' + profile.username;
    $('#modal-member-id').textContent = '#' + number;
    $('#modal-pronouns').textContent = profile.pronouns || '';
    $('#modal-pronouns').hidden = !profile.pronouns;
    $('#modal-status').textContent = profile.status || '';
    $('#modal-status').hidden = !profile.status;
    $('#modal-bio').textContent = profile.bio || 'No profile bio yet.';
    applyProfileStyle(profile);
    effectClass($('.modal-avatar'), profile.effect);
    frameClass($('.modal-avatar'), profile.frame);
    const imageBase = '/api/member-image?memberNumber=' + encodeURIComponent(memberNumber);
    setAvatar($('#modal-avatar'), $('#modal-avatar-fallback'), imageBase + '&kind=avatar');
    const banner = $('#modal-banner');
    banner.parentElement.classList.remove('banner-effect-grid', 'banner-effect-soft', 'banner-effect-scan', 'banner-effect-none');
    banner.parentElement.classList.add('banner-effect-' + (profile.bannerEffect || 'grid'));
    banner.hidden = false;
    banner.src = imageBase + '&kind=banner';
    banner.onerror = () => { banner.hidden = true; };
    if (Number(memberNumber) === Number(member?.accountNumber) && ownProfile) {
      setAvatar($('#modal-avatar'), $('#modal-avatar-fallback'), ownProfile.avatar);
      if (ownProfile.banner) {
        banner.src = ownProfile.banner;
        banner.hidden = false;
      }
    }
  } catch (error) {
    $('#modal-display-name').textContent = 'Profile unavailable';
    $('#modal-bio').textContent = error.message;
  }
}

document.querySelectorAll('[data-close-profile]').forEach(button => button.addEventListener('click', () => { $('#profile-modal').hidden = true; }));
document.addEventListener('keydown', event => { if (event.key === 'Escape') $('#profile-modal').hidden = true; });

function memberImageUrl(accountNumber) {
  return '/api/member-image?memberNumber=' + encodeURIComponent(accountNumber) + '&kind=avatar';
}

function renderMessage(message) {
  const existing = [...chatMessages.children].find(node => node.dataset.messageId === String(message.id));
  const signature = JSON.stringify({content:message.content,deleted:message.deleted,editedAt:message.editedAt,replyTo:message.replyTo,reactions:message.reactions,attachment:message.attachment,sender:message.sender});
  if (existing?.dataset.signature === signature) return;
  const row = document.createElement('article');
  row.className = 'chat-message';
  row.dataset.messageId = String(message.id);
  row.dataset.signature = signature;
  row.dataset.senderNumber = String(message.sender.accountNumber);
  row.id = 'message-' + String(message.id);
  const senderTone = /^#[0-9a-f]{6}$/i.test(message.sender.colorOne || '') ? message.sender.colorOne : '#d7d7da';
  row.style.setProperty('--sender-tone',senderTone);
  const previous = existing?.previousElementSibling || chatMessages.lastElementChild;
  if (previous?.dataset.senderNumber === row.dataset.senderNumber) row.classList.add('continued');
  const avatarButton = document.createElement('button');
  avatarButton.className = 'message-avatar profile-effect-' + (message.sender.effect || 'none') + ' avatar-frame-' + (message.sender.frame || 'circle') + ' avatar-decoration-' + (message.sender.decoration || 'none');
  avatarButton.type = 'button';
  avatarButton.setAttribute('aria-label', 'Open ' + message.sender.displayName + ' profile');
  const fallback = document.createElement('span');
  fallback.textContent = (message.sender.displayName || message.sender.username || 'L')[0].toUpperCase();
  const image = document.createElement('img');
  image.alt = '';
  image.hidden = true;
  setAvatar(image, fallback, memberImageUrl(message.sender.accountNumber));
  avatarButton.append(image, fallback);
  avatarButton.addEventListener('click', () => openMemberProfile(message.sender.accountNumber));

  const body = document.createElement('div');
  body.className = 'message-body';
  const head = document.createElement('div');
  head.className = 'message-head';
  const author = document.createElement('button');
  author.type = 'button';
  author.className = 'message-author';
  author.classList.add('profile-name-' + (['clean','serif','mono','rounded'].includes(message.sender.nameFont) ? message.sender.nameFont : 'clean'));
  author.textContent = message.sender.displayName || message.sender.username;
  author.addEventListener('click', () => openMemberProfile(message.sender.accountNumber));
  head.append(author);
  if (message.sender.pronouns) {
    const pronouns = document.createElement('span');
    pronouns.className = 'message-pronouns';
    pronouns.textContent = message.sender.pronouns;
    head.append(pronouns);
  }
  const number = document.createElement('span');
  number.className = 'message-member-number';
  number.textContent = '#' + String(message.sender.accountNumber).padStart(6, '0');
  const time = document.createElement('time');
  time.className = 'message-time';
  const created = new Date(message.createdAt);
  time.dateTime = created.toISOString();
  time.textContent = created.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  head.append(number, time);
  if (message.sender.memberTitle) {
    const title = document.createElement('span'); title.className = 'message-member-title'; title.textContent = message.sender.memberTitle; head.append(title);
  }
  const menuArea = document.createElement('div');
  menuArea.className = 'message-action-area';
  const menuToggle = document.createElement('button');
  menuToggle.className = 'message-menu-toggle'; menuToggle.type = 'button'; menuToggle.textContent = '···';
  menuToggle.title = 'Message actions'; menuToggle.setAttribute('aria-label','Message actions'); menuToggle.setAttribute('aria-expanded','false');
  const menu = document.createElement('div'); menu.className = 'message-menu'; menu.hidden = true; menu.setAttribute('role','menu');
  const isOwn = Number(message.sender.accountNumber) === Number(member?.accountNumber ?? member?.account_number);
  const addMenuAction = (label, action, icon) => {
    const option = document.createElement('button'); option.type = 'button'; option.className = 'message-menu-item'; option.setAttribute('role','menuitem');
    const glyph = document.createElement('span'); glyph.textContent = icon; const text = document.createElement('span'); text.textContent = label; option.append(glyph,text);
    option.addEventListener('click', async () => { menu.hidden = true; menuToggle.setAttribute('aria-expanded','false'); await action(); }); menu.append(option);
  };
  if (!message.deleted) {
    addMenuAction('Reply', () => setReplyTarget(message), '↩');
    addMenuAction('Copy text', async () => { try { await navigator.clipboard.writeText(message.content || ''); showToast('Message copied.'); } catch { showToast('Clipboard access is unavailable.',true); } }, '▣');
    addMenuAction('Add reaction', () => showMessageReactionPicker(row, message.id), '☺');
    addMenuAction('Copy message link', async () => { const url = new URL(location.href); url.search = ''; url.searchParams.set('channel', activeChannel); url.searchParams.set('message', message.id); try { await navigator.clipboard.writeText(url.href); showToast('Message link copied.'); } catch { showToast('Clipboard access is unavailable.',true); } }, '↗');
    if (isOwn) {
      addMenuAction('Edit message', () => beginMessageEdit(row, message), '✎');
      addMenuAction('Delete message', async () => { if (!window.confirm('Delete this message for everyone?')) return; await performMessageAction(message.id,'DELETE'); }, '⌫');
    }
  }
  menuToggle.addEventListener('click', () => { const open = menu.hidden; document.querySelectorAll('.message-menu').forEach(item => { item.hidden = true; }); document.querySelectorAll('.message-menu-toggle').forEach(item => item.setAttribute('aria-expanded','false')); menu.hidden = !open; menuToggle.setAttribute('aria-expanded',String(open)); });
  menuArea.append(menuToggle,menu); head.append(menuArea);
  body.append(head);
  if (message.replyTo) {
    const reply = document.createElement('button'); reply.type = 'button'; reply.className = 'message-reply-preview';
    const target = [...chatMessages.children].find(node => node.dataset.messageId === String(message.replyTo));
    const targetAuthor = target?.querySelector('.message-author')?.textContent || 'Earlier message';
    const targetText = target?.querySelector('.message-content')?.textContent || ('Message #' + message.replyTo);
    reply.textContent = '↩ ' + targetAuthor + ' · ' + targetText.slice(0,100);
    reply.addEventListener('click', () => { document.getElementById('message-' + message.replyTo)?.scrollIntoView({behavior:'smooth',block:'center'}); });
    body.append(reply);
  }
  if (message.deleted) {
    menuToggle.hidden = true;
    const tombstone = document.createElement('div'); tombstone.className = 'message-deleted'; tombstone.textContent = 'This message was deleted.'; body.append(tombstone);
  } else if (message.content) {
    const content = document.createElement('div');
    content.className = 'message-content';
    content.textContent = message.content;
    body.append(content);
    if (message.editedAt) { const edited = document.createElement('span'); edited.className = 'message-edited'; edited.textContent = '(edited)'; body.append(edited); }
  }
  if (message.attachment) {
    const photoButton = document.createElement('button');
    photoButton.className = 'chat-photo-button';
    photoButton.type = 'button';
    photoButton.setAttribute('aria-label', 'View attached photo');
    const photo = document.createElement('img');
    photo.className = 'chat-attachment';
    photo.alt = 'Photo shared in the Photos channel';
    photo.loading = 'lazy';
    photo.src = message.attachment;
    photo.addEventListener('click', () => openLightbox(message.attachment));
    photoButton.append(photo);
    body.append(photoButton);
  }
  if (message.reactions?.length && !message.deleted) {
    const reactions = document.createElement('div'); reactions.className = 'message-reactions';
    message.reactions.forEach(reaction => {
      const chip = document.createElement('button'); chip.type='button'; chip.className='message-reaction' + (reaction.reactedByMe?' selected':'');
      chip.textContent = reaction.emoji + ' ' + reaction.count; chip.title = reaction.reactedByMe ? 'Remove your reaction' : 'React with ' + reaction.emoji;
      chip.addEventListener('click', () => performMessageAction(message.id,'POST',{action:'react',emoji:reaction.emoji})); reactions.append(chip);
    });
    body.append(reactions);
  }
  const picker = document.createElement('div'); picker.className='message-reaction-picker'; picker.hidden=true;
  reactionChoices.forEach(emoji=>{const option=document.createElement('button');option.type='button';option.textContent=emoji;option.setAttribute('aria-label','React with '+emoji);option.addEventListener('click',async()=>{picker.hidden=true;await performMessageAction(message.id,'POST',{action:'react',emoji});});picker.append(option);});
  body.append(picker);
  row.append(avatarButton, body);
  if (existing) existing.replaceWith(row); else chatMessages.append(row);
  $('#chat-welcome').hidden = true;
  if (BigInt(message.id) > BigInt(lastMessageId)) lastMessageId = message.id;
}

function setReplyTarget(message) {
  replyingTo = message;
  const author = message.sender.displayName || message.sender.username;
  const text = message.content || (message.attachment ? 'Photo' : 'Message');
  $('#reply-preview-copy').textContent = 'Replying to ' + author + ': ' + text.slice(0,110);
  $('#reply-preview-bar').hidden = false;
  $('#chat-input').focus();
}
function clearReplyTarget() { replyingTo = null; $('#reply-preview-bar').hidden = true; $('#reply-preview-copy').textContent = ''; }
$('#cancel-reply').addEventListener('click', clearReplyTarget);
function showMessageReactionPicker(row, messageId) {
  const picker = row.querySelector('.message-reaction-picker');
  picker.hidden = !picker.hidden;
}
async function performMessageAction(id, method, data) {
  try { await request('/api/message?id=' + encodeURIComponent(id), method, data); await refreshChatMessages(); }
  catch (error) { showToast(error.message, true); }
}
async function refreshChatMessages() {
  const generation = chatGeneration, channel = activeChannel, nearBottom = isNearBottom();
  const result = await request('/api/chat?channel=' + encodeURIComponent(channel));
  if (generation !== chatGeneration) return;
  const ids = new Set(result.messages.map(message=>String(message.id)));
  result.messages.forEach(renderMessage);
  [...chatMessages.children].forEach(node=>{if(!ids.has(node.dataset.messageId)) node.remove();});
  if (nearBottom) chatMessages.scrollTop = chatMessages.scrollHeight;
}
function beginMessageEdit(row, message) {
  const content = row.querySelector('.message-content');
  if (!content) return;
  const editor = document.createElement('div'); editor.className='message-edit-form';
  const input = document.createElement('textarea'); input.value=message.content; input.rows=Math.min(7,Math.max(2,message.content.split('\n').length)); input.setAttribute('aria-label','Edit message');
  const actions=document.createElement('div'); actions.className='message-edit-actions';
  const cancel=document.createElement('button'); cancel.type='button'; cancel.textContent='Cancel';
  const save=document.createElement('button'); save.type='button'; save.textContent='Save'; save.className='edit-save';
  const stop=()=>{editor.remove();content.hidden=false;};
  cancel.addEventListener('click',stop);
  const submit=async()=>{if(!input.value.trim()){showToast('A message cannot be empty.',true);return;}save.disabled=true;try{await request('/api/message?id='+encodeURIComponent(message.id),'PATCH',{content:input.value});await refreshChatMessages();}catch(error){showToast(error.message,true);save.disabled=false;}};
  save.addEventListener('click',submit);
  input.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();stop();}else if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();submit();}});
  actions.append(cancel,save);editor.append(input,actions);content.hidden=true;content.after(editor);input.focus();input.setSelectionRange(input.value.length,input.value.length);
}
document.addEventListener('click', event=>{if(!event.target.closest('.message-action-area'))document.querySelectorAll('.message-menu').forEach(menu=>{menu.hidden=true;menu.parentElement.querySelector('.message-menu-toggle')?.setAttribute('aria-expanded','false');});if(!event.target.closest('.message-action-area'))document.querySelectorAll('.message-reaction-picker').forEach(picker=>picker.hidden=true);});

function updateConnection(message, bad = false) {
  const status = $('#chat-connection');
  status.querySelector('span').textContent = message;
  status.classList.toggle('connection-error', bad);
  $('#conversation-state').textContent = bad ? 'RETRYING' : 'LIVE';
}

async function loadChat() {
  if (chatLoaded) return;
  chatLoaded = true;
  const generation = chatGeneration;
  const channel = activeChannel;
  updateConnection('Syncing #' + channel + '…');
  try {
    const result = await request('/api/chat?channel=' + encodeURIComponent(channel));
    if (generation !== chatGeneration) return;
    chatMessages.replaceChildren();
    lastMessageId = '0';
    result.messages.forEach(renderMessage);
    if (result.messages.length && isNearBottom()) chatMessages.scrollTop = chatMessages.scrollHeight;
    updateConnection('Live sync · updates every second');
  } catch (error) {
    if (generation !== chatGeneration) return;
    chatLoaded = false;
    updateConnection(error.message, true);
  }
}

function isNearBottom() {
  return chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 140;
}

async function pollChat() {
  if (activeTab !== 'chat' || !member) return;
  const generation = chatGeneration;
  const channel = activeChannel;
  const wasNearBottom = isNearBottom();
  try {
    const result = await request('/api/chat?channel=' + encodeURIComponent(channel));
    if (generation !== chatGeneration) return;
    const ids = new Set(result.messages.map(message=>String(message.id)));
    result.messages.forEach(renderMessage);
    [...chatMessages.children].forEach(node=>{if(!ids.has(node.dataset.messageId)) node.remove();});
    if (wasNearBottom && result.messages.length) chatMessages.scrollTop = chatMessages.scrollHeight;
    updateConnection('Live sync · updates every second');
  } catch (error) {
    if (generation === chatGeneration) updateConnection('Reconnecting · ' + error.message, true);
  } finally {
    if (generation === chatGeneration) scheduleChatPoll();
  }
}

function scheduleChatPoll() {
  clearTimeout(chatTimer);
  if (activeTab === 'chat' && member) chatTimer = setTimeout(pollChat, chatLoaded ? 1100 : 350);
}

const channelInfo = {
  chat: { title: 'chat', description: 'A shared space for Lostcore members', intro: 'This is the start of the conversation. Say hello to the community.', note: 'Chat together.', side: 'A shared lounge for everyday conversation.' },
  plan: { title: 'plan', description: 'Ideas, plans, and what comes next', intro: 'Every good idea starts somewhere. Add the first thought.', note: 'Make a plan.', side: 'Share ideas and coordinate what comes next.' },
  photos: { title: 'photos', description: 'Snapshots from the Lostcore community', intro: 'A visual record starts here. Share a photo with the community.', note: 'Show the moment.', side: 'Share a photo with a note or send the image on its own.' }
};

function switchChannel(channel) {
  if (!channelInfo[channel] || channel === activeChannel) return;
  activeChannel = channel;
  chatGeneration++;
  chatLoaded = false;
  lastMessageId = '0';
  chatMessages.replaceChildren();
  $('#chat-welcome').hidden = false;
  document.querySelectorAll('[data-channel]').forEach(button => button.classList.toggle('active', button.dataset.channel === channel));
  const info = channelInfo[channel];
  $('#channel-title').textContent = info.title;
  $('#channel-description').textContent = info.description;
  $('#channel-welcome-copy').textContent = info.intro;
  const welcomeTitle = $('#channel-welcome-title');
  const channelName = document.createElement('b');
  channelName.textContent = '# ' + channel;
  welcomeTitle.replaceChildren('Welcome to ', channelName);
  $('#chat-sidebar-note b').textContent = info.note;
  $('#chat-sidebar-note p').textContent = info.side;
  $('#chat-input').placeholder = 'Message #' + channel;
  $('#photo-toggle').hidden = channel !== 'photos';
  $('#photo-file').value = '';
  clearPendingChatPhoto();
  clearTimeout(chatTimer);
  if (activeTab === 'chat') {
    loadChat();
    scheduleChatPoll();
  }
}

document.querySelectorAll('[data-channel]').forEach(button => button.addEventListener('click', () => switchChannel(button.dataset.channel)));

$('#chat-form').addEventListener('submit', async event => {
  event.preventDefault();
  const input = $('#chat-input');
  const content = input.value;
  if (!content.trim() && !pendingChatPhoto) return;
  const button = $('.send-message');
  button.disabled = true;
  try {
    const result = await request('/api/chat', 'POST', { content, channel: activeChannel, attachment: pendingChatPhoto || undefined, replyTo: replyingTo?.id || undefined });
    input.value = '';
    input.style.height = 'auto';
    clearPendingChatPhoto();
    clearReplyTarget();
    const nearBottom = isNearBottom();
    renderMessage(result.message);
    if (nearBottom) chatMessages.scrollTop = chatMessages.scrollHeight;
    input.focus();
  } catch (error) {
    updateConnection(error.message, true);
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    scheduleChatPoll();
  }
});

$('#chat-input').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    $('#chat-form').requestSubmit();
  }
});
$('#chat-input').addEventListener('input', event => {
  const field = event.currentTarget;
  field.style.height = 'auto';
  field.style.height = Math.min(field.scrollHeight, 180) + 'px';
});

const picker = $('#emoji-picker');
let activeEmojiCategory = Object.keys(emojiCategories)[0];
function renderEmojiPicker() {
  const query = $('#emoji-search').value.trim().toLowerCase();
  const nav = $('#emoji-categories');
  nav.replaceChildren();
  Object.entries(emojiCategories).forEach(([key, category]) => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = category.icon; button.title = category.label;
    button.classList.toggle('active', key === activeEmojiCategory && !query);
    button.addEventListener('click', () => { activeEmojiCategory = key; $('#emoji-search').value = ''; renderEmojiPicker(); });
    nav.append(button);
  });
  const grid = $('#emoji-grid'); grid.replaceChildren();
  const rows = query ? Object.entries(emojiCategories) : [[activeEmojiCategory, emojiCategories[activeEmojiCategory]]];
  rows.forEach(([, category]) => category.items.forEach(label => {
    const parts = label.split(' '), emoji = parts.shift();
    if (query && !label.toLowerCase().includes(query)) return;
    const button = document.createElement('button'); button.type = 'button'; button.textContent = emoji;
    button.title = parts.join(' '); button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => {
      const input = $('#chat-input'); input.setRangeText(emoji, input.selectionStart, input.selectionEnd, 'end');
      input.focus(); input.dispatchEvent(new Event('input')); picker.hidden = true;
    });
    grid.append(button);
  }));
}
renderEmojiPicker();
$('#emoji-search').addEventListener('input', renderEmojiPicker);
$('#emoji-toggle').addEventListener('click', () => { picker.hidden = !picker.hidden; if (!picker.hidden) $('#emoji-search').focus(); });
$('#emoji-close').addEventListener('click', () => { picker.hidden = true; $('#emoji-toggle').focus(); });
document.addEventListener('click', event => { if (!picker.hidden && !picker.contains(event.target) && !$('#emoji-toggle').contains(event.target)) picker.hidden = true; });
document.addEventListener('keydown', event => { if (event.key === 'Escape') { picker.hidden = true; $('#media-lightbox').hidden = true; closeCropper(); document.querySelectorAll('.message-menu').forEach(menu=>menu.hidden=true);document.querySelectorAll('.message-menu-toggle').forEach(button=>button.setAttribute('aria-expanded','false'));document.querySelectorAll('.message-reaction-picker').forEach(item=>item.hidden=true); } });

function openLightbox(src) { $('#lightbox-image').src = src; $('#media-lightbox').hidden = false; }
document.querySelectorAll('[data-close-lightbox]').forEach(button => button.addEventListener('click', () => { $('#media-lightbox').hidden = true; }));

function clearPendingChatPhoto() {
  pendingChatPhoto = null;
  const preview = $('#attachment-preview');
  if (preview) { preview.hidden = true; $('#attachment-preview-image').removeAttribute('src'); $('#attachment-preview-name').textContent = ''; }
}
$('#photo-toggle').addEventListener('click', () => $('#photo-file').click());
$('#remove-attachment').addEventListener('click', clearPendingChatPhoto);
$('#photo-file').addEventListener('change', async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    pendingChatPhoto = await prepareImage(file, 1920, 2.35 * 1024 * 1024);
    const preview = $('#attachment-preview'); preview.hidden = false;
    $('#attachment-preview-image').src = pendingChatPhoto;
    $('#attachment-preview-name').textContent = file.name;
  } catch (error) { showToast(error.message, true); }
  event.target.value = '';
});

async function prepareImage(file, maxDimension, maxBytes) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose a valid image file.');
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('Could not open that image.'); }
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close?.();
  for (const quality of [.88, .78, .68, .58, .48]) {
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
    if (blob && blob.size <= maxBytes) return await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); });
  }
  throw new Error('This image is too large after compression. Choose a smaller image.');
}

function fileAsDataUrl(file, maxBytes, label) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return reject(new Error(label + ' must be a PNG, JPG, or WEBP image.'));
    if (file.size > maxBytes) return reject(new Error(label + ' is too large.'));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });
}

function setProfileNotice(message, error = false) {
  const el = $('#profile-notice');
  el.textContent = message;
  el.classList.toggle('notice-error', error);
}

function drawCrop() {
  if (!cropBitmap) return;
  const canvas = $('#crop-canvas'), ctx = canvas.getContext('2d');
  const ratio = cropKind === 'avatar' ? 1 : 4;
  canvas.width = cropKind === 'avatar' ? 600 : 960; canvas.height = cropKind === 'avatar' ? 600 : 240;
  const cover = Math.max(canvas.width / cropBitmap.width, canvas.height / cropBitmap.height) * (Number($('#crop-zoom').value) / 100);
  const width = cropBitmap.width * cover, height = cropBitmap.height * cover;
  const x = (canvas.width - width) * Number($('#crop-x').value) / 100;
  const y = (canvas.height - height) * Number($('#crop-y').value) / 100;
  ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(cropBitmap, x, y, width, height);
  $('#crop-stage').classList.toggle('crop-avatar', ratio === 1);
  $('#crop-output-note').textContent = cropKind === 'avatar' ? '512 × 512 · WEBP' : '1600 × 400 · WEBP';
}
async function startCrop(file, kind) {
  if (!file) return;
  try {
    if (!file.type.startsWith('image/')) throw new Error('Choose a valid image file.');
    cropBitmap?.close?.(); cropBitmap = await createImageBitmap(file); cropKind = kind;
    $('#crop-title').textContent = kind === 'avatar' ? 'Frame your profile image' : 'Frame your banner';
    ['crop-zoom','crop-x','crop-y'].forEach(id => { $('#' + id).value = id === 'crop-zoom' ? 100 : 50; });
    drawCrop(); $('#image-editor').hidden = false;
  } catch (error) { setProfileNotice(error.message, true); }
}
function closeCropper() { $('#image-editor').hidden = true; cropBitmap?.close?.(); cropBitmap = null; cropKind = null; }
document.querySelectorAll('[data-close-crop]').forEach(button => button.addEventListener('click', closeCropper));
['crop-zoom','crop-x','crop-y'].forEach(id => $('#' + id).addEventListener('input', drawCrop));
$('#crop-reset').addEventListener('click', () => { $('#crop-zoom').value = 100; $('#crop-x').value = 50; $('#crop-y').value = 50; drawCrop(); });
$('#crop-apply').addEventListener('click', async () => {
  if (!cropBitmap) return;
  const kind = cropKind, canvas = $('#crop-canvas');
  const output = document.createElement('canvas'); output.width = kind === 'avatar' ? 512 : 1600; output.height = kind === 'avatar' ? 512 : 400;
  output.getContext('2d').drawImage(canvas, 0, 0, output.width, output.height);
  try {
    const blob = await new Promise(resolve => output.toBlob(resolve, 'image/webp', .87));
    if (!blob || blob.size > (kind === 'avatar' ? 700 * 1024 : 1600 * 1024)) throw new Error('That crop is too large. Try reducing the zoom.');
    const data = await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); });
    if (kind === 'avatar') { pendingAvatar = data; hasPendingAvatar = true; $('#avatar-preview').src = data; $('#avatar-preview').hidden = false; $('#avatar-placeholder').hidden = true; }
    else { pendingBanner = data; hasPendingBanner = true; $('#banner-preview').src = data; $('#banner-preview').hidden = false; $('#banner-placeholder').hidden = true; }
    closeCropper();
    syncProfilePreview();
  } catch (error) { setProfileNotice(error.message, true); }
});
$('#avatar-file').addEventListener('change', event => startCrop(event.target.files[0], 'avatar'));
$('#banner-file').addEventListener('change', event => startCrop(event.target.files[0], 'banner'));
$('#remove-avatar').addEventListener('click', () => {
  pendingAvatar = null; hasPendingAvatar = true; $('#avatar-file').value = '';
  $('#avatar-preview').removeAttribute('src'); $('#avatar-preview').hidden = true; $('#avatar-placeholder').hidden = false;
  syncProfilePreview();
});
$('#remove-banner').addEventListener('click', () => {
  pendingBanner = null; hasPendingBanner = true; $('#banner-file').value = '';
  $('#banner-preview').removeAttribute('src'); $('#banner-preview').hidden = true; $('#banner-placeholder').hidden = false;
});
$('#profile-bio').addEventListener('input', event => { $('#bio-count').textContent = event.currentTarget.value.length + ' / 350'; });
$('#profile-effect').addEventListener('change', event => {
  document.querySelectorAll('.profile-shortcut,.large-avatar,.rail-avatar-button,.avatar-preview').forEach(node => effectClass(node, event.target.value));
});
$('#profile-frame').addEventListener('change', event => document.querySelectorAll('.profile-shortcut,.large-avatar,.rail-avatar-button,.avatar-preview').forEach(node => frameClass(node, event.target.value)));
function previewProfileStyle() {
  applyProfileStyle({ decoration: $('#profile-decoration').value, nameFont: $('#profile-name-font').value, cardStyle: $('#profile-card-style').value, accent: $('#profile-accent').value, memberTitle: $('#profile-member-title').value.trim(), quote: $('#profile-quote').value.trim(), colorOne:$('#profile-color-one').value,colorTwo:$('#profile-color-two').value,profileBackground:$('#profile-background').value,gradientMotion:$('#profile-gradient-motion').value,borderStyle:$('#profile-border-style').value,ambientEffect:$('#profile-ambient-effect').value,bannerMotion:$('#profile-banner-motion').value });
  syncProfilePreview();
}
function syncProfilePreview() {
  const source = $('#avatar-preview').hidden ? '' : $('#avatar-preview').src;
  const previewImage = $('#profile-preview-image');
  previewImage.hidden = !source;
  if (source) previewImage.src = source; else previewImage.removeAttribute('src');
  $('#profile-preview-fallback').hidden = !!source;
  $('#profile-preview-fallback').textContent = ($('#profile-display-name').value.trim()[0] || 'L').toUpperCase();
  const avatar = $('#profile-preview-avatar');
  frameClass(avatar, $('#profile-frame').value);
  effectClass(avatar, $('#profile-effect').value);
  styleClass(avatar, 'avatar-decoration-', $('#profile-decoration').value, ['none','crest','laurel','diamond','halo','orbit'], 'none');
  styleClass($('#profile-preview-name'), 'profile-name-', $('#profile-name-font').value, ['clean','serif','mono','rounded'], 'clean');
  styleClass($('#profile-live-preview'), 'profile-card-', $('#profile-card-style').value, ['classic','compact','showcase'], 'classic');
  $('#profile-preview-name').textContent = $('#profile-display-name').value.trim() || 'Member';
  $('#profile-preview-title').textContent = $('#profile-member-title').value.trim();
  $('#profile-preview-title').hidden = !$('#profile-member-title').value.trim();
  $('#profile-preview-status').textContent = $('#profile-status').value.trim();
  $('#profile-preview-status').hidden = !$('#profile-status').value.trim();
  $('#profile-preview-bio').textContent = $('#profile-bio').value.trim() || 'Your bio will appear here.';
  const quote = $('#profile-quote').value.trim();
  $('#profile-preview-quote').textContent = quote ? '“' + quote + '”' : '';
  $('#profile-preview-quote').hidden = !quote;
}
['profile-decoration','profile-name-font','profile-card-style','profile-accent','profile-background','profile-gradient-motion','profile-border-style','profile-ambient-effect','profile-banner-motion','profile-color-one','profile-color-two'].forEach(id => $('#' + id).addEventListener('input', () => { if(id==='profile-color-one') $('#profile-color-one-label').textContent=$('#profile-color-one').value.toUpperCase(); if(id==='profile-color-two') $('#profile-color-two-label').textContent=$('#profile-color-two').value.toUpperCase(); previewProfileStyle(); }));
['profile-decoration','profile-name-font','profile-card-style','profile-accent','profile-background','profile-gradient-motion','profile-border-style','profile-ambient-effect','profile-banner-motion'].forEach(id => $('#' + id).addEventListener('change', previewProfileStyle));
$('#profile-member-title').addEventListener('input', event => { $('#title-count').textContent = event.target.value.length + ' / 32'; previewProfileStyle(); });
$('#profile-quote').addEventListener('input', event => { $('#quote-count').textContent = event.target.value.length + ' / 120'; previewProfileStyle(); });
['profile-display-name','profile-bio','profile-status'].forEach(id => $('#' + id).addEventListener('input', syncProfilePreview));
$('#profile-frame').addEventListener('change', syncProfilePreview);
$('#profile-effect').addEventListener('change', syncProfilePreview);
function showProfileSection(section) {
  document.querySelectorAll('[data-profile-section]').forEach(button=>button.classList.toggle('active',button.dataset.profileSection===section));
  document.querySelectorAll('#profile-form [data-profile-group]').forEach(node=>{node.hidden=node.dataset.profileGroup!==section;});
  const panel=$('#profile-form .settings-fields'); panel.classList.toggle('profile-effects-fields',section==='effects');
}
document.querySelectorAll('[data-profile-section]').forEach(button=>button.addEventListener('click',()=>showProfileSection(button.dataset.profileSection)));
showProfileSection('identity');
const profileDefaults = { 'profile-display-name':()=>member?.username||'', 'profile-bio':'', 'profile-status':'', 'profile-pronouns':'', 'profile-frame':'circle', 'profile-effect':'none', 'banner-effect':'grid', 'profile-decoration':'none', 'profile-name-font':'clean', 'profile-card-style':'classic', 'profile-accent':'silver', 'profile-member-title':'', 'profile-quote':'', 'profile-color-one':'#303033', 'profile-color-two':'#111113', 'profile-background':'gradient', 'profile-gradient-motion':'drift', 'profile-border-style':'glow', 'profile-ambient-effect':'none', 'profile-banner-motion':'static' };
document.querySelectorAll('#profile-form .settings-field').forEach(field=>{
  const label=field.querySelector('.field-label'); if(!label) return;
  const reset=document.createElement('button'); reset.type='button'; reset.className='field-reset'; reset.textContent='Reset'; reset.title='Reset this setting'; reset.setAttribute('aria-label','Reset '+label.textContent.trim());
  reset.addEventListener('click',()=>{const input=field.querySelector('input,textarea,select');if(!input)return;const value=profileDefaults[input.id];input.value=typeof value==='function'?value():value??'';input.dispatchEvent(new Event(input.tagName==='SELECT'||input.type==='color'?'change':'input',{bubbles:true}));if(input.type==='color')input.dispatchEvent(new Event('input',{bubbles:true}));if(input.id==='profile-bio')$('#bio-count').textContent=input.value.length+' / 350';if(input.id==='profile-member-title')$('#title-count').textContent=input.value.length+' / 32';if(input.id==='profile-quote')$('#quote-count').textContent=input.value.length+' / 120';});
  label.append(reset);
});
$('#discard-profile').addEventListener('click',()=>{
  if(!ownProfile)return;
  pendingAvatar=undefined;pendingBanner=undefined;hasPendingAvatar=false;hasPendingBanner=false;$('#avatar-file').value='';$('#banner-file').value='';
  applyProfile(ownProfile);showProfileSection('identity');setProfileNotice('Unsaved changes discarded.');
});
$('#profile-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#save-profile');
  button.disabled = true;
  button.textContent = 'Saving…';
  setProfileNotice('');
  const payload = { displayName: $('#profile-display-name').value.trim(), bio: $('#profile-bio').value.trim(), status: $('#profile-status').value.trim(), pronouns: $('#profile-pronouns').value.trim(), effect: $('#profile-effect').value, frame: $('#profile-frame').value, bannerEffect: $('#banner-effect').value, decoration: $('#profile-decoration').value, nameFont: $('#profile-name-font').value, cardStyle: $('#profile-card-style').value, accent: $('#profile-accent').value, memberTitle: $('#profile-member-title').value.trim(), quote: $('#profile-quote').value.trim(), colorOne:$('#profile-color-one').value,colorTwo:$('#profile-color-two').value,profileBackground:$('#profile-background').value,gradientMotion:$('#profile-gradient-motion').value,borderStyle:$('#profile-border-style').value,ambientEffect:$('#profile-ambient-effect').value,bannerMotion:$('#profile-banner-motion').value };
  if (hasPendingAvatar) payload.avatar = pendingAvatar;
  if (hasPendingBanner) payload.banner = pendingBanner;
  try {
    const result = await request('/api/profile', 'PUT', payload);
    pendingAvatar = undefined; pendingBanner = undefined; hasPendingAvatar = false; hasPendingBanner = false;
    applyProfile(result.profile);
    setProfileNotice('Your profile is saved.');
    showToast('Profile updated.');
  } catch (error) {
    setProfileNotice(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Save changes →';
  }
});

document.querySelectorAll('[data-settings-section]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-settings-section]').forEach(item => item.classList.toggle('active', item === button));
    const profile = button.dataset.settingsSection === 'profile';
    $('#settings-profile-section').hidden = !profile;
    $('#settings-account-section').hidden = profile;
  });
});
$('#profile-shortcut').addEventListener('dblclick', () => switchTab('settings'));
$('#settings-logout').addEventListener('click', () => $('#logout').click());
$('#logout').addEventListener('click', async () => {
  const button = $('#logout');
  button.disabled = true;
  try {
    clearTimeout(chatTimer);
    await request('/api/logout', 'POST', {});
    member = null; ownProfile = null; chatLoaded = false; lastMessageId = '0';
    chatMessages.replaceChildren();
    $('#welcome').hidden = true; $('#auth').hidden = false; loginForm.reset();
    app.classList.remove('member-view');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    showToast(error.message || 'Sign-out failed. Please try again.', true);
  } finally { button.disabled = false; }
});

async function boot() {
  try {
    const response = await fetch('/api/session', { cache: 'no-store' });
    const state = await response.json();
    await new Promise(resolve => setTimeout(resolve, 1550));
    app.hidden = false; loader.classList.add('done');
    if (state.authenticated && state.user?.username && (state.user.accountNumber || state.user.account_number)) {
      showMemberApp(state.user);
      const params = new URLSearchParams(location.search);
      const targetChannel = params.get('channel');
      const targetMessage = params.get('message');
      if (targetMessage && ['chat','plan','photos'].includes(targetChannel)) {
        switchChannel(targetChannel);
        await switchTab('chat');
        requestAnimationFrame(() => document.getElementById('message-' + targetMessage)?.scrollIntoView({behavior:'smooth',block:'center'}));
      }
    }
  } catch {
    await new Promise(resolve => setTimeout(resolve, 1550));
    app.hidden = false; loader.classList.add('done');
  }
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginNotice.textContent = '';
  const username = $('#username').value.trim();
  const accountNumber = Number($('#account-number').value);
  if (!validMemberNumber(accountNumber)) {
    loginNotice.textContent = 'Enter a whole member number from 1 to 999999.';
    $('#account-number').focus();
    return;
  }
  const submit = $('#submit');
  const label = submit.querySelector('span:first-child');
  submit.disabled = true; label.textContent = 'Verifying member…';
  try {
    const result = await request('/api/login', 'POST', { username, accountNumber, password: $('#password').value });
    showMemberApp(result.user);
  } catch (error) {
    loginNotice.textContent = error.message;
  } finally {
    submit.disabled = false; label.textContent = 'Sign in securely';
  }
});
boot();

