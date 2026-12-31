import { ascentSheet } from './ascentSheet'
import { puzzleSheet } from './puzzleSheet'
import { signsSheet } from './signsSheet'
import { bannerSheet } from './bannerSheet'
import { cameraSheet } from './cameraSheet'
import { clips } from './clips'
import { dogCheck } from './dogCheck'
import { dogSheet, visit } from './dogSheet'
import { dropSheet } from './dropSheet'
import { groundSheet } from './groundSheet'
import { faceSheet } from './faceSheet'
import { houseSheet } from './houseSheet'
import { introSheet } from './introSheet'
import { tourSheet } from './tourSheet'
import { wallCheck } from './wallCheck'
import { kitSheet } from './kitSheet'
import { limbSheet } from './limbSheet'
import { live } from './live'
import { brandFrames, lookSheet } from './lookSheet'
import { joinedSheet } from './joinedSheet'
import { mascotSheet } from './mascotSheet'
import { measure } from './measure'
import { mountainSheet } from './mountainSheet'
import { nationSheet } from './nationSheet'
import { outfitSheet } from './outfitSheet'
import { parkSheet } from './parkSheet'
import { placeSheet } from './placeSheet'
import { posePage } from './posePage'
import { poseSheet } from './poses'
import { pressSheet } from './pressSheet'
import { railSheet } from './railSheet'
import { steadyCheck } from './steadyCheck'
import { rideCheck } from './rideCheck'
import { lineCheck } from './lineCheck'
import { sideCheck } from './sideCheck'
import { sitSheet } from './sitSheet'
import { thumbSheet } from './thumbSheet'
import { trickSheet } from './trickSheet'
import { wallSheet } from './wallSheet'
import { waySheet } from './waySheet'
import { waysideSheet } from './waysideSheet'
import { yardSheet } from './yardSheet'

const app = document.getElementById('app')!
const params = new URLSearchParams(location.search)
const sheet = params.get('sheet')

if (sheet === 'look') lookSheet(app, params)
else if (sheet === 'brand') void brandFrames(app)
else if (sheet === 'clips') void clips(app, params)
else if (sheet === 'measure') measure(app, params)
else if (sheet === 'places') placeSheet(app, params)
else if (sheet === 'ride') rideCheck(app)
else if (sheet === 'lines') lineCheck(app)
else if (sheet === 'steady') steadyCheck(app, params)
else if (sheet === 'park') parkSheet(app, params)
else if (sheet === 'poses' || sheet === 'fall' || sheet === 'motion') poseSheet(app, params)
else if (sheet === 'outfits') outfitSheet(app, params)
else if (sheet === 'rails') railSheet(app)
else if (sheet === 'press') pressSheet(app, params)
else if (sheet === 'thumb') void thumbSheet(app)
else if (sheet === 'banner') void bannerSheet(app)
else if (sheet === 'camera') cameraSheet(app)
else if (sheet === 'face') faceSheet(app, params)
else if (sheet === 'limbs') limbSheet(app)
else if (sheet === 'play') posePage(app, params)
else if (sheet === 'sit') sitSheet(app, params)
else if (sheet === 'tricks') trickSheet(app)
else if (sheet === 'ascent') ascentSheet(app, params)
else if (sheet === 'puzzle') puzzleSheet(app)
else if (sheet === 'signs') signsSheet(app, params)
else if (sheet === 'drops') dropSheet(app)
else if (sheet === 'houses') houseSheet(app, params)
else if (sheet === 'intro') introSheet(app, params)
else if (sheet === 'tour') tourSheet(app, params)
else if (sheet === 'way') waySheet(app, params)
else if (sheet === 'wall') void wallSheet(app, params)
else if (sheet === 'kit') void kitSheet(app, params)
else if (sheet === 'walls') wallCheck(app)
else if (sheet === 'side') sideCheck(app, params)
else if (sheet === 'wayside') waysideSheet(app, params)
else if (sheet === 'yard') yardSheet(app, params)
else if (sheet === 'nations') nationSheet(app, params)
else if (sheet === 'joined') void joinedSheet(app, params)
else if (sheet === 'mascots') mascotSheet(app, params)
else if (sheet === 'chicco') dogSheet(app, params)
else if (sheet === 'ground') groundSheet(app, params)
else if (sheet === 'follow') dogCheck(app, params)
else if (sheet === 'visit') visit(app, params)
else if (sheet === 'mountain') mountainSheet(app, params)
else live(app, params)
