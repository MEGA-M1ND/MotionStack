// Offline only. Run from the MotionStack root. No provider calls or fabricated completions.
import {readFileSync,writeFileSync} from "node:fs"
import {createHash} from "node:crypto"
import {DatabaseSync} from "node:sqlite"
import assert from "node:assert/strict"
import {requestStory,controls} from "../story-provider.mjs"
import {ledger} from "../validation.mjs"
import {localStory} from "../stories.ts"
const dir="LIVE_AI_OUTPUTS/"
const digest=file=>createHash("sha256").update(readFileSync(file)).digest("hex")
assert.equal(digest(dir+"selection.json"),"00c768f8a0faa08b3e002447a0d4843c741fa6fbe594b30653e586422d82c562")
const {hash,prompts}=JSON.parse(readFileSync(dir+"selection.json"))
assert.equal(hash,digest("BENCHMARK_DATASET.json"))
const benchmark=JSON.parse(readFileSync("BENCHMARK_DATASET.json"))
assert.deepEqual(prompts.map(x=>x.id),[1,12,22,32,41])
const model=controls.parse({}).AI_MODEL
const evidence=[]
for(const item of prompts){
 assert.deepEqual(item,benchmark.find(x=>x.id===item.id))
 let error=null
 const start=performance.now()
 try{localStory(item.prompt)}catch(e){error=e.message}
 const localMs=+(performance.now()-start).toFixed(3)
 assert.ok(error)
 const stop=Error("Offline boundary")
 let bytes,objectSchemas=0
 function walk(o){
 if(!o||typeof o!=="object")return
 if(o.type==="object"){
 objectSchemas++
 assert.equal(o.additionalProperties,false)
 assert.deepEqual(Object.keys(o.properties).sort(),[...o.required].sort())
 }
 for(const v of Object.values(o))walk(v)
 }
 await assert.rejects(requestStory({prompt:item.prompt,depth:"Beginner",retries:1,attempt:async params=>{
 assert.equal(params.messages[1].content,item.prompt)
 assert.equal(params.response_format.type,"json_schema")
 assert.equal(params.response_format.json_schema.strict,true)
 assert.equal(params.max_tokens,8000)
 walk(params.response_format.json_schema.schema)
 bytes=Buffer.byteLength(JSON.stringify({...params,model}))
 throw stop
 }}),e=>e===stop)
 const state={attempts:0,inputTokens:0,outputTokens:0,estimatedINR:0,repairs:0,latencyMs:null,validationFailures:null,componentCount:null,graph:null,branches:null,explanation:null,assumptions:null,missingConcepts:null,incorrectAdditionalConcepts:null,technicalInaccuracies:null,structuralValidity:null,semanticCorrectness:null,sceneCompilation:"not reached",rendering:"not reached",editing:"not reached",export:"not reached"}
 const result={...item,offline:{...state,method:"Local Story",model:null,latencyMs:localMs,status:"rejected before compilation",error},preflight:{candidateModel:model,serializedInputBytes:bytes,closedObjectSchemas:objectSchemas},live:{...state,method:"OpenAI first pass",model:null,status:"blocked before submission"},afterRepair:{...state,method:"Same chain with validation and bounded repair",model:null,status:"no first response"}}
 writeFileSync(dir+item.id+".json",JSON.stringify(result,null,2)+"\n")
 evidence.push([item.id,item.category,localMs,bytes,objectSchemas])
}
// Arbitrary unit-test prices force the real ledger to the exact boundary.
// 2 bytes + 2,048 overhead + 7,950 output = 10,000 units per attempt.
const book=ledger(new DatabaseSync(":memory:"),{price:{model:"fixture",source:"https://example.invalid",date:"2025-01-01",inputINR:5000,outputINR:5000},requests:10,budget:100})
book.reserve(1,"{}",7950)
book.reserve(1,"{}",7950)
assert.equal(book.totals().reservedINR,100)
assert.throws(()=>book.reserve(12,"{}",1),/Limit reached/)
assert.equal(book.totals().requests,2)
console.log("Synthetic budget boundary passed. Two reservations for one case exhausted the test ledger. Third reservation blocked.")
console.log("ID,category,local_ms,serialized_request_bytes,closed_object_schemas")
for(const row of evidence)console.log(row.join(","))
