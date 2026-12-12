// The 24 events of SPOREHOLLOW, met in '?' rooms. Each offers a choice: the fork of GRAFT
// (take something now, pay later) or COMPOST (give something up, gain something back), or a
// plain gain. Effects are applied by run.js with the small verb list below.
export const EVENTS = [
  { name: 'The Leaning Cap', text: 'A huge cap leans over a pool of black water. Something glints beneath.', choices: [
    { label: 'GRAFT: Reach in', verb: 'addRelic', value: 'random', cost: { hp: 8 } },
    { label: 'COMPOST: Leave a card', verb: 'removeCard', cost: { card: true } },
    { label: 'Walk on', verb: 'none' } ] },
  { name: 'Hollow Merchant', text: 'A masked figure trades in things that should not be sold.', choices: [
    { label: 'GRAFT: Buy a relic (12 hp)', verb: 'addRelic', value: 'random', cost: { hp: 12 } },
    { label: 'COMPOST: Heal 10 for a card', verb: 'heal', value: 10, cost: { card: true } },
    { label: 'Decline', verb: 'none' } ] },
  { name: 'Spore Fountain', text: 'A fountain bubbles with pale spores. It smells of sweet rot.', choices: [
    { label: 'GRAFT: Drink deep (+2 SAP each turn, -6 max hp)', verb: 'permanentEnergy', value: 1, cost: { maxHp: 6 } },
    { label: 'COMPOST: Wash a card away', verb: 'removeCard', cost: {} },
    { label: 'Fill a flask (heal 5)', verb: 'heal', value: 5 } ] },
  { name: 'The Rot Garden', text: 'Rotmother\'s garden, untended. The flowers turn to follow you.', choices: [
    { label: 'GRAFT: Take the black bloom', verb: 'addCard', value: 'Rotmother\'s Kiss', cost: { hp: 10 } },
    { label: 'COMPOST: Prune it (remove a card)', verb: 'removeCard', cost: {} },
    { label: 'Step back', verb: 'none' } ] },
  { name: 'Chitin Smith', text: 'A beetle in an apron hammers something on an anvil of shell.', choices: [
    { label: 'GRAFT: Upgrade a card', verb: 'upgradeCard', cost: { hp: 5 } },
    { label: 'COMPOST: Trade a card for 10 SHELL next fight', verb: 'removeCard', value: 'shell', cost: {} },
    { label: 'Leave', verb: 'none' } ] },
  { name: 'Whispering Husk', text: 'A hollow husk whispers your name in a voice you almost know.', choices: [
    { label: 'GRAFT: Listen (+1 max hp per card?)', verb: 'maxHp', value: 8, cost: { hp: 4 } },
    { label: 'COMPOST: Burn a card', verb: 'removeCard', cost: {} },
    { label: 'Cover your ears', verb: 'none' } ] },
  { name: 'Bog Mirror', text: 'Your reflection blinks a half-second late.', choices: [
    { label: 'GRAFT: Touch the glass', verb: 'addCard', value: 'Hollow Heart', cost: { hp: 14 } },
    { label: 'COMPOST: Break it (heal 15)', verb: 'heal', value: 15, cost: { card: true } },
    { label: 'Look away', verb: 'none' } ] },
  { name: 'Glowworm Market', text: 'Worms trade in light. They hold out little lanterns.', choices: [
    { label: 'GRAFT: Buy a lantern relic', verb: 'addRelic', value: 'random', cost: { hp: 6 } },
    { label: 'COMPOST: Sell a card', verb: 'removeCard', value: 'gold', cost: {} },
    { label: 'Browse', verb: 'none' } ] },
  { name: 'The Hollow Well', text: 'You hear something at the bottom. It sounds like yourself.', choices: [
    { label: 'GRAFT: Climb down (gain a mythic card)', verb: 'addCard', value: 'randomMythic', cost: { hp: 16 } },
    { label: 'COMPOST: Toss in a card', verb: 'removeCard', cost: {} },
    { label: 'Toss in a stone', verb: 'none' } ] },
  { name: 'Sporeling Nursery', text: 'Tiny caps in rows, humming to each other.', choices: [
    { label: 'GRAFT: Take one home', verb: 'addCard', value: 'Sporeling Bite', cost: { hp: 3 } },
    { label: 'COMPOST: Quiet them (heal 6)', verb: 'heal', value: 6, cost: {} },
    { label: 'Hum along (gain 4 SHELL next fight)', verb: 'nextShell', value: 4 } ] },
  { name: 'Rot Priest\'s Offer', text: 'A priest holds out a cup of something moving.', choices: [
    { label: 'GRAFT: Drink (gain ROT, +3 BLOOM)', verb: 'addRelic', value: 'Rot Bottle', cost: { hp: 9 } },
    { label: 'COMPOST: Refuse and pray (heal 8)', verb: 'heal', value: 8, cost: {} },
    { label: 'Fight the priest', verb: 'none' } ] },
  { name: 'Fungal Forge', text: 'A ring of hot stones. You could temper something here.', choices: [
    { label: 'GRAFT: Upgrade a card', verb: 'upgradeCard', cost: { hp: 6 } },
    { label: 'COMPOST: Melt a card', verb: 'removeCard', cost: {} },
    { label: 'Warm yourself (heal 4)', verb: 'heal', value: 4 } ] },
  { name: 'The Long Hall', text: 'A corridor of shells. Each one holds something small and moving.', choices: [
    { label: 'GRAFT: Crack one open', verb: 'addRelic', value: 'random', cost: { hp: 10 } },
    { label: 'COMPOST: Seal them all (remove a card)', verb: 'removeCard', cost: {} },
    { label: 'Hurry through', verb: 'none' } ] },
  { name: 'Bloom Altar', text: 'An altar draped in yellow flowers, still alive down here.', choices: [
    { label: 'GRAFT: Take the bloom', verb: 'addCard', value: 'Full Bloom', cost: { hp: 8 } },
    { label: 'COMPOST: Give a card to the altar', verb: 'removeCard', cost: {} },
    { label: 'Pray (heal 6)', verb: 'heal', value: 6 } ] },
  { name: 'Lost Spelunker', text: 'Someone in a dusty coat, very lost, very glad to see you.', choices: [
    { label: 'GRAFT: Trade a card for their relic', verb: 'addRelic', value: 'random', cost: { card: true } },
    { label: 'COMPOST: Give them a card', verb: 'removeCard', cost: {} },
    { label: 'Point the way', verb: 'none' } ] },
  { name: 'Mold Library', text: 'Shelves of tablets eaten soft at the edges.', choices: [
    { label: 'GRAFT: Read the forbidden tablet', verb: 'addCard', value: 'Spore Apocalypse', cost: { hp: 12 } },
    { label: 'COMPOST: Return a card to the shelf', verb: 'removeCard', cost: {} },
    { label: 'Skim (draw nothing, heal 3)', verb: 'heal', value: 3 } ] },
  { name: 'The Weeping Cap', text: 'A cap weeps sap onto a bed of white roots.', choices: [
    { label: 'GRAFT: Drink the sap (+1 max SAP)', verb: 'permanentEnergy', value: 1, cost: { maxHp: 5 } },
    { label: 'COMPOST: Sleep under it (heal 12)', verb: 'heal', value: 12, cost: {} },
    { label: 'Take a cutting', verb: 'addCard', value: 'Moss Patch' } ] },
  { name: 'Chitin Gambler', text: 'A beetle rattles shells in a cup. "Double or nothing."', choices: [
    { label: 'GRAFT: Gamble a relic', verb: 'gambleRelic' },
    { label: 'COMPOST: Walk away richer (heal 5)', verb: 'heal', value: 5 },
    { label: 'Gamble a card', verb: 'gambleCard' } ] },
  { name: 'The Hollow Egg', text: 'An egg the size of your head, warm and pulsing.', choices: [
    { label: 'GRAFT: Keep it', verb: 'addCard', value: 'Eternal Mycelium', cost: { hp: 10 } },
    { label: 'COMPOST: Break it (heal 10)', verb: 'heal', value: 10, cost: {} },
    { label: 'Leave it be', verb: 'none' } ] },
  { name: 'Spore Storm Shelter', text: 'A dry hollow under a shelf. Something is already here.', choices: [
    { label: 'GRAFT: Share the shelter', verb: 'addRelic', value: 'random', cost: { hp: 7 } },
    { label: 'COMPOST: Leave it for them (remove a card)', verb: 'removeCard', cost: {} },
    { label: 'Rest (heal 9)', verb: 'heal', value: 9 } ] },
  { name: 'The First Root', text: 'A root thicker than a house, thrumming with old sap.', choices: [
    { label: 'GRAFT: Cut into it (+2 max hp)', verb: 'maxHp', value: 2, cost: { hp: 3 } },
    { label: 'COMPOST: Feed it a card', verb: 'removeCard', cost: {} },
    { label: 'Listen to it', verb: 'addRelic', value: 'random' } ] },
  { name: 'Rotmother\'s Cradle', text: 'A cradle of woven rot. Something hums inside it.', choices: [
    { label: 'GRAFT: Touch it', verb: 'addCard', value: 'Rotmother\'s Kiss', cost: { hp: 11 } },
    { label: 'COMPOST: Fill it with a card', verb: 'removeCard', cost: {} },
    { label: 'Pull the blanket up (heal 7)', verb: 'heal', value: 7 } ] },
  { name: 'Hollow Outpost', text: 'A little camp of husks, long abandoned. A fire still smolders.', choices: [
    { label: 'GRAFT: Take their supplies', verb: 'addRelic', value: 'random', cost: { hp: 5 } },
    { label: 'COMPOST: Tend the fire (heal 14)', verb: 'heal', value: 14, cost: { card: true } },
    { label: 'Rest here', verb: 'heal', value: 6 } ] },
  { name: 'Spore Orchestra', text: 'The hollow hums in chords. It is almost beautiful.', choices: [
    { label: 'GRAFT: Join in (gain BLOOM relic)', verb: 'addRelic', value: 'Bloom Jar', cost: { hp: 8 } },
    { label: 'COMPOST: Silence a card', verb: 'removeCard', cost: {} },
    { label: 'Just listen (heal 5)', verb: 'heal', value: 5 } ] },
];
