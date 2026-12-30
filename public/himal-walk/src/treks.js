// The treks this app knows. To add one: make its pack with tools/build_trek.py and describe its days here.
export const TREKS = [{
  id: 'manaslu', name: 'Manaslu Circuit', the: 'the Manaslu Circuit', brief: '122 km over Larkya La', file: 'treks/manaslu.pack?v=70463717', bytes: 6.07e6, winter: { file: 'treks/manaslu-winter.pack?v=31e6e746', bytes: 4.4e6, go: 'Samdo, Dharmasala or Larkya La' },
  find: 'Larkya La', done: 'over Larkya La', highStyle: true,
  cover: { s: 71000, face: -127, hour: 6.6, up: 3, tilt: .27, tall: .13 },   // the opening picture: Manaslu at sunrise, from the meadows north of Samagaon
  // each day ends at a place in the pack; leave = the hour you set out
  days: [
    { to: 'Jagat', leave: 7.5, note: 'Up the Budhi Gandaki on the old trade route, past hot springs and long steel bridges.' },
    { to: 'Deng', leave: 7.5, note: 'Through Philim, then into the narrowest part of the gorge.' },
    { to: 'Namrung', leave: 7.5, note: 'Out of the gorge and up through forest.' },
    { to: 'Samagaon', leave: 7.5, note: 'Lho and Shyala, with Manaslu ahead of you on a clear day.' },
    { to: 'Samdo', leave: 8, note: 'A short, high day along the young river.' },
    { to: 'Dharmasala', leave: 8, note: 'Short again: the last beds before the pass.' },
    { to: 'Bimthang', leave: 4.5, note: 'The big one. Out in the dark, over Larkya La, down past the glaciers.' },
    { to: 'Dharapani', leave: 7.5, note: 'Back down through the trees to the Marsyangdi.' },
  ],
  stories: {
    'Machha Khola': 'You follow the Budhi Gandaki north on an old salt-trading route. Nepal first let trekkers walk this circuit in 1991.',
    Tatopani: 'Tatopani means hot water. The map marks hot springs beside the path here.',
    Samagaon: 'Manaslu, 8,163 m, stands over the village. Toshio Imanishi and Gyalzen Norbu were first to its top, on 9 May 1956.',
    'Larkya La': 'The top of the trek. Maps give the pass 5,106 m, and a sign mapped here says 5,160 m. The satellite heights in this app come out between the two.',
  },
  about: {
    path: 'Trekking companies often quote longer distances. A mapped line is straighter than a walked one, and some count side trips.', snow: 'about 37 km of the way',
    gaps: ['In two slot gorges, near kilometre 14 and kilometre 30, the satellite heights close right over the river. The gorge walls and the path\'s height there are my estimate.', 'Sharp summits come out up to about 240 m too low. Labels show the mapped heights.'],
  },
}, {
  id: 'annapurna', name: 'Annapurna Base Camp', the: 'the trek to Annapurna Base Camp', brief: '59 km by Poon Hill', file: 'treks/annapurna.pack?v=d56938f6', bytes: 3.58e6, winter: { file: 'treks/annapurna-winter.pack?v=116fb6bc', bytes: 2.17e6, go: 'Machhapuchhre Base Camp or Annapurna Base Camp' },
  find: 'Poon Hill', done: 'up to base camp', highStyle: false,
  cover: { s: 57600, face: -95, hour: 6.9, up: 3, tilt: .2, tall: .1 },
  days: [
    { to: 'Ulleri', leave: 8, note: 'Up the Bhurungdi valley, then a long stone staircase to a Magar village.' },
    { to: 'Ghorepani', leave: 8, note: 'Up through rhododendron forest to a village on the ridge.' },
    { to: 'Tadapani', leave: 5.1, note: 'Out in the dark for sunrise on Poon Hill, back down, then along the ridge through the woods.' },
    { to: 'Chhomrong', leave: 8, note: 'Down to the Kimrong river and up again, with Annapurna South above.' },
    { to: 'Bamboo', leave: 8, note: 'Down and up more stone steps, then into the gorge of the Modi river.' },
    { to: 'Deurali', leave: 8, note: 'The gorge closes in. The trees thin out below Hinku Cave.' },
    { to: 'Annapurna Base Camp', leave: 7.5, note: 'Past Machhapuchhre Base Camp and into the ring of peaks.' },
  ],
  stories: {
    Nayapul: 'The way starts on the road from Pokhara and follows the Modi river up to Birethanti.',
    'Poon Hill': 'People climb here in the dark to see the sun reach Dhaulagiri and the Annapurnas.',
    Chhomrong: 'For the people of Chhomrong, Machhapuchhre is the home of the god Shiva. No permit to climb it has been given since 1957.',
    'Hinku Cave': 'An overhanging rock where trekkers shelter. After heavy snow and in spring, avalanches can cross the path between here and Machhapuchhre Base Camp.',
    'Annapurna Base Camp': 'Annapurna I, 8,091 m, stands above you. Maurice Herzog and Louis Lachenal reached its top from the other side on 3 June 1950. It was the first 8,000 m mountain ever climbed.',
  },
  about: {
    path: 'It goes the older way, by Ghorepani and Poon Hill, and ends at base camp. Real trekkers still have the walk down, mostly by Jhinu Danda. Roads have reached the lower valleys since, and the path uses one for part of the first day.', snow: 'about 8 km of the way',
    gaps: ['Trees and gorge walls blur the satellite heights in the woods and in the Modi gorge, so the path\'s height can be off by 20 to 40 m in places.', 'The satellite measured the treetops on Poon Hill. I took the woods off its top so that the view opens there as it does in life.', 'Sharp summits come out up to about 300 m too low. Labels show the mapped heights.', 'The photo caught a few small clouds east of the Modi river. They lie on the ground there as white patches.'],
  },
}];
