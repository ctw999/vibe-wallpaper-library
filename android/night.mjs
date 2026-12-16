import {writeFileSync,mkdirSync} from 'node:fs'
import {nightData} from '../src/night-data.js'
mkdirSync('build/assets',{recursive:true})
for(const [name,vertices] of Object.entries(nightData())){
  writeFileSync('build/assets/'+name+'.bin',vertices)
}
