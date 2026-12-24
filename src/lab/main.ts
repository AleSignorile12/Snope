import { bannerSheet } from './bannerSheet'
import { cameraSheet } from './cameraSheet'
import { clips } from './clips'
import { faceSheet } from './faceSheet'
import { introSheet } from './introSheet'
import { limbSheet } from './limbSheet'
import { live } from './live'
import { brandFrames, lookSheet } from './lookSheet'
import { measure } from './measure'
import { mountainSheet } from './mountainSheet'
import { outfitSheet } from './outfitSheet'
import { placeSheet } from './placeSheet'
import { posePage } from './posePage'
import { poseSheet } from './poses'
import { pressSheet } from './pressSheet'
import { railSheet } from './railSheet'
import { rideCheck } from './rideCheck'
import { sideCheck } from './sideCheck'
import { sitSheet } from './sitSheet'
import { thumbSheet } from './thumbSheet'
import { trickSheet } from './trickSheet'

const app = document.getElementById('app')!
const params = new URLSearchParams(location.search)
const sheet = params.get('sheet')

if (sheet === 'look') lookSheet(app, params)
else if (sheet === 'brand') void brandFrames(app)
else if (sheet === 'clips') void clips(app, params)
else if (sheet === 'measure') measure(app)
else if (sheet === 'places') placeSheet(app, params)
else if (sheet === 'ride') rideCheck(app)
else if (sheet === 'poses' || sheet === 'fall' || sheet === 'motion') poseSheet(app, params)
else if (sheet === 'outfits') outfitSheet(app, params)
else if (sheet === 'rails') railSheet(app)
else if (sheet === 'press') pressSheet(app, params)
else if (sheet === 'thumb') void thumbSheet(app)
else if (sheet === 'banner') void bannerSheet(app)
else if (sheet === 'camera') cameraSheet(app)
else if (sheet === 'face') faceSheet(app)
else if (sheet === 'limbs') limbSheet(app)
else if (sheet === 'play') posePage(app, params)
else if (sheet === 'sit') sitSheet(app, params)
else if (sheet === 'tricks') trickSheet(app)
else if (sheet === 'intro') introSheet(app, params)
else if (sheet === 'side') sideCheck(app, params)
else if (sheet === 'mountain') mountainSheet(app, params)
else live(app, params)
