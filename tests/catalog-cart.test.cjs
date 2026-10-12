const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const products=require('../assets/data/products.json');
test('all 99 products can be added, quantity-updated, and removed using the production cart',()=>{
  const data=new Map();
  const context=vm.createContext({localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},document:{addEventListener(){},querySelector(){return null;}},Toast:{show(){}},Animations:{flyToCart(){}},Date,JSON,console});
  vm.runInContext(fs.readFileSync(require.resolve('../assets/js/api.js'),'utf8')+'\n'+fs.readFileSync(require.resolve('../assets/js/cart.js'),'utf8'),context);
  for(const p of products){
    context.product=p;
    vm.runInContext('API.saveCart([]); Cart.add(product.id, product.name, product.price, product.images[0], 1, null);',context);
    const cart=JSON.parse(data.get('web18_cart'));assert.equal(cart.length,1,p.id);assert.equal(cart[0].productId,p.id);assert.equal(cart[0].price,p.price);
    context.itemId=cart[0].id;vm.runInContext('API.updateCartItem(itemId, {qty:2});',context);
    assert.equal(JSON.parse(data.get('web18_cart'))[0].qty,2);
    vm.runInContext('API.removeCartItem(itemId);',context);assert.equal(JSON.parse(data.get('web18_cart')).length,0);
  }
  context.products=products;context.Date={now:()=>123};
  vm.runInContext('API.saveCart([]); for(const p of products) Cart.add(p.id,p.name,p.price,p.images[0],1,null);',context);
  const batch=JSON.parse(data.get('web18_cart'));
  assert.equal(new Set(batch.map(i=>i.id)).size,99,'rapid additions must have unique item IDs');
  const before=batch.length;
  context.removeId=batch[0].id;vm.runInContext('API.removeCartItem(removeId);',context);
  assert.equal(JSON.parse(data.get('web18_cart')).length,before-1);
  const legacy=[{...batch[0],id:'duplicate'},{...batch[1],id:'duplicate'}];data.set('web18_cart',JSON.stringify(legacy));
  const migrated=JSON.parse(vm.runInContext('JSON.stringify(API.getCart())',context));
  assert.equal(new Set(migrated.map(i=>i.id)).size,2);
  assert.deepEqual(migrated.map(i=>i.productId),legacy.map(i=>i.productId));
});
