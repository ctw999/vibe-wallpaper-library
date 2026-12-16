import test from 'node:test'
import assert from 'node:assert/strict'
import {unzipSync,strFromU8} from 'fflate'
import {packScenes} from '../src/export.js'

const library={green:{name:'流光圣诞树'},night:{name:'极光焰夜'}}
const source='<body><main id="home"></main><script id="vision-model"></script></body>'
test('single scene opens directly, ZIP entries match individual downloads',async()=>{
  const keys=Object.keys(library)
  const zip=packScenes(keys,library,source)
  assert.equal(zip.name,'vibe-wallpapers.zip')
  const files=unzipSync(new Uint8Array(await zip.blob.arrayBuffer()))
  assert.equal(Object.keys(files).length,keys.length)
  for(const key of keys){
    const {name,blob}=packScenes([key],library,source)
    assert.equal(name,library[key].name+'.html')
    const html=await blob.text()
    assert.ok(html.includes('data-scene="'+key+'"'))
    assert.equal(strFromU8(files[name]),html)
  }
})
test('reject a missing offline payload',()=>{
  assert.throws(()=>packScenes(['green'],library,'<body></body>'))
})
