import test from 'node:test'
import assert from 'node:assert/strict'
import {classify,poseFilter} from '../src/gesture.js'

function hand(extended,mirror=1){
  const points=Array.from({length:21},()=>({x:.5,y:.8}))
  for(let i=0;i<4;i++){
    const x=.5+mirror*(i-1.5)*.065
    const base=i*4+5
    const y=i<extended?[.56,.43,.35,.28]:[.56,.48,.55,.64]
    for(let j=0;j<4;j++) points[base+j]={x,y:y[j]}
  }
  return points
}

test('open hand and fist, mirrored and unmirrored',()=>{
  for(const sign of [-1,1]){
    assert.equal(classify(hand(4,sign)),'open')
    assert.equal(classify(hand(0,sign)),'fist')
    assert.equal(classify(hand(2,sign)),null)
  }
  assert.equal(classify(undefined),null)
})
test('ignore jitter and held poses, allow steady transitions',()=>{
  const filter=poseFilter()
  const results=['open','open',null,'fist','fist','fist','fist','open','open','open'].map(filter)
  assert.deepEqual(results.filter(Boolean),['fist','open'])
})
