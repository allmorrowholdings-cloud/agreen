export type WorkspacePersona='supplier'|'buyer'|'logistics'|'enterprise'|'mixed';
export function workspacePersona(orgType?:string|null,memberRole?:string|null):WorkspacePersona{
  if(memberRole==='supplier'||orgType==='supplier'||orgType==='processor')return 'supplier';
  if(memberRole==='buyer'||orgType==='buyer')return 'buyer';
  if(memberRole==='logistics'||orgType==='logistics')return 'logistics';
  if(memberRole==='enterprise_member'||orgType==='enterprise')return 'enterprise';
  return 'mixed';
}
export function personaCopy(persona:WorkspacePersona){
  if(persona==='supplier')return{eyebrow:'Supply workspace',title:'Move supply into value.',body:'Prioritize listings, buyer matches, orders and fulfillment from one operating view.',primary:['/listings','Manage supply'],secondary:['/exchange/new','List material']};
  if(persona==='buyer')return{eyebrow:'Buyer workspace',title:'Find and secure the right supply.',body:'Start with demand, matching supply and active orders while keeping supplier discovery close.',primary:['/demand','Manage demand'],secondary:['/marketplace','Browse supply']};
  if(persona==='logistics')return{eyebrow:'Logistics workspace',title:'Keep movement coordinated.',body:'Prioritize assigned movement, live orders and delivery activity across your aGreen network.',primary:['/move','Open movement'],secondary:['/orders','View orders']};
  if(persona==='enterprise')return{eyebrow:'Enterprise workspace',title:'See the network clearly.',body:'Coordinate transactions, movement, impact and organization activity across the team.',primary:['/impact','View impact'],secondary:['/orders','View orders']};
  return{eyebrow:'Workspace',title:'Keep value moving.',body:'Your aGreen activity across supply, demand, movement, transactions and impact.',primary:['/listings','Manage supply'],secondary:['/demand','Manage demand']};
}
