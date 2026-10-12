'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
  let order=null,config=null,locked=false,pollTimer=null,tokenAttempt=0;
  const stateNames='AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' ');
  function notice(message,error=false){$('checkout-status').textContent=message;$('checkout-status').dataset.error=String(error);}
  function buildAddress(prefix){
    const container=$(prefix+'-fields');
    for(const [key,label,autocomplete]of [['firstName','First name','given-name'],['lastName','Last name','family-name'],['address','Street address','street-address'],['city','City','address-level2'],['state','State / province','address-level1'],['zip','ZIP / postal code','postal-code'],['country','Country code','country']]){
      const wrap=document.createElement('label');wrap.textContent=label;if(key==='address')wrap.className='wide';
      const el=document.createElement(key==='state'&&prefix==='shipping'?'select':'input');el.id=prefix+'-'+key;el.required=true;el.autocomplete=prefix+' '+autocomplete;el.maxLength=({firstName:50,lastName:50,address:60,city:40,state:40,zip:20,country:2})[key];
      if(el.tagName==='SELECT')for(const state of ['',...stateNames]){const option=document.createElement('option');option.value=state;option.textContent=state||'Select state';el.append(option);}
      if(key==='country'){el.value='US';if(prefix==='shipping')el.readOnly=true;}
      wrap.append(el);container.append(wrap);
    }
  }
  function getAddress(prefix){return Object.fromEntries(['firstName','lastName','address','city','state','zip','country'].map(k=>[k,$(prefix+'-'+k).value.trim()]));}
  function clearCard(){for(const key of ['number','month','year','code'])$('payment-'+key).value='';}
  function paymentDialog(title,message,open=false){
    $('payment-dialog-title').textContent=title;
    $('payment-dialog-message').textContent=message;
    $('payment-dialog-reference').textContent=order?'Order reference: '+order.id:'';
    if(open&&!$('payment-dialog').open)$('payment-dialog').showModal();
  }
  function restartReview(message){
    clearCard();locked=false;
    if(pollTimer){clearInterval(pollTimer);pollTimer=null;}
    $('secure-payment').hidden=true;$('address-fields').disabled=false;$('card-fields').disabled=false;$('review-order').disabled=false;$('pay-button').disabled=true;$('edit-order').disabled=false;
    notice(message,true);paymentDialog('Payment not completed',message);
  }
  $('payment-dialog-close').addEventListener('click',()=>$('payment-dialog').close());
  function renderOrder(o){
    order=o;$('order-items').replaceChildren();
    for(const item of o.quote.lines){const li=document.createElement('li');const options=Object.entries(item.variant||{}).map(([k,v])=>k+': '+v).join(', ');li.textContent=`${item.name}${options?' ('+options+')':''} × ${item.qty} — ${money(item.unit*item.qty)}`;$('order-items').append(li);}
    for(const k of ['subtotal','shipping','tax','total'])$('order-'+k).textContent=money(o.quote[k]);
    $('order-reference').textContent='Order reference: '+o.id;$('pay-button').textContent='Pay '+money(o.quote.total);
  }
  const messages={verifying:'We are verifying your payment. Please do not submit another payment.',held:'Your payment is being reviewed. Please do not submit another payment.',authorizedPendingCapture:'Payment authorized. Capture is being confirmed.',capturedPendingSettlement:'Payment approved. Your order is confirmed; settlement is pending.',settled:'Payment settled. Your order is confirmed.',declined:'Your bank did not approve the payment. Try another card or contact your bank.',voided:'This payment was voided. Contact support if you need assistance.',failed:'We could not process the payment. Contact support before trying again.',review:'Your payment needs review. Please contact support.',expired:'This payment attempt has expired. Please review your order again.'};
  function showState(o){
    messages.refund_pending='Your refund is being processed. Settlement is pending.';
    messages.partially_refunded='A partial refund has settled. Contact support for details.';
    messages.refunded='Your refund has settled. Your bank determines when it appears in your account.';
    renderOrder(o);
    if(o.state==='ready'){if(locked)restartReview('No payment has been confirmed for this attempt. Review the order before trying again.');return;}
    locked=!['declined','expired','failed'].includes(o.state);$('card-fields').disabled=locked;$('pay-button').disabled=true;$('edit-order').disabled=locked;$('review-order').disabled=locked;
    notice(messages[o.state]||messages.verifying,['declined','failed','review'].includes(o.state));
    paymentDialog(['capturedPendingSettlement','settled'].includes(o.state)?'Payment confirmed':o.state==='declined'?'Payment declined':o.state==='held'?'Payment under review':'Payment status',messages[o.state]||messages.verifying);
    if(['declined','expired','failed'].includes(o.state)){
      $('address-fields').disabled=false;$('review-order').disabled=false;$('secure-payment').hidden=true;
    }
    if(['capturedPendingSettlement','settled'].includes(o.state)){
      if(localStorage.getItem('chrisora_last_confirmed_order')!==o.id){API.saveCart([]);localStorage.setItem('chrisora_last_confirmed_order',o.id);}
      $('secure-payment').hidden=true;
    }
    if(['verifying','held','authorizedPendingCapture'].includes(o.state)&&!pollTimer)pollTimer=setInterval(async()=>{try{const current=await API.paymentRequest('/orders/'+order.id);showState(current);if(!['verifying','held','authorizedPendingCapture'].includes(current.state)){clearInterval(pollTimer);pollTimer=null;}}catch{/* A network error is not a declined payment. */}},10000);
  }
  function fieldError(err){
    const field=err.field||'',label=field.startsWith('billing')?'billing':'shipping';
    const message=field.endsWith('.state')?`Enter a two-letter US state abbreviation for the ${label} address.`:field.endsWith('.zip')?`Enter a valid ZIP code for the ${label} address.`:field==='shipping.country'?'A US delivery address is required. Enter it separately from any international billing address.':field==='cart'||field==='quantity'||field==='variant'?'Check the products, quantities and options in your cart.':err.message;
    notice(message,true);$(field.replace('.','-'))?.focus();
  }
  buildAddress('shipping');buildAddress('billing');
  function toggleBilling(){const same=$('same-address').checked;$('billing-section').hidden=same;for(const el of $('billing-fields').querySelectorAll('input,select'))el.disabled=same;}
  toggleBilling();$('same-address').addEventListener('change',toggleBilling);
  $('edit-order').addEventListener('click',()=>{if(locked)return;clearCard();$('secure-payment').hidden=true;$('address-fields').disabled=false;$('review-order').disabled=false;});
  $('order-form').addEventListener('submit',async e=>{
    e.preventDefault();if(locked||!config?.enabled)return;$('review-order').disabled=true;
    try{
      const shipping=getAddress('shipping'),billing=$('same-address').checked?shipping:getAddress('billing');
      const items=API.getCart().map(i=>({productId:i.productId,qty:i.qty,variant:i.variant}));
      const result=await API.paymentRequest('/orders',{items,email:$('customer-email').value.trim(),shipping,billing});
      renderOrder(result);$('address-fields').disabled=true;$('secure-payment').hidden=false;$('pay-button').disabled=false;notice('Review your total, then enter your payment details.');$('payment-number').focus();
    }catch(err){if(err.order)showState(err.order);else fieldError(err);$('review-order').disabled=locked;}
  });
  $('card-form').addEventListener('submit',e=>{
    e.preventDefault();if(locked||!order||!config?.enabled)return;
    if(Date.now()>=order.expires){restartReview('Your payment session expired. Review your order again.');return;}
    if(!window.Accept?.dispatchData){notice('Secure payment could not load. Please refresh this page.',true);return;}
    locked=true;$('pay-button').disabled=true;$('edit-order').disabled=true;notice('Processing your payment…');paymentDialog('Submitting payment','Securely submitting your payment details. Please keep this page open.',true);
    const secureData={authData:{apiLoginID:config.login,clientKey:config.clientKey},cardData:{cardNumber:$('payment-number').value.replace(/\s/g,''),month:$('payment-month').value,year:$('payment-year').value,cardCode:$('payment-code').value}};
    const attempt=++tokenAttempt;
    const watchdog=setTimeout(()=>{if(attempt===tokenAttempt){tokenAttempt++;restartReview('Secure payment details could not be submitted in time. Check your connection and review the order again.');}},30000);
    try{window.Accept.dispatchData(secureData,async result=>{
      if(attempt!==tokenAttempt)return;
      clearTimeout(watchdog);
      clearCard();
      if(result.messages?.resultCode!=='Ok'||!result.opaqueData){
        const unavailable=result.messages?.message?.some(m=>['E_WC_02','E_WC_03','E_WC_14','E_WC_19','E_WC_21'].includes(m.code));
        locked=false;$('pay-button').disabled=false;$('edit-order').disabled=false;
        const message=unavailable?'Secure payment is unavailable. Check your connection or refresh the page. No payment was submitted.':'Your payment details could not be validated. Check the card number, expiry and security code before trying again.';
        notice(message,true);paymentDialog(unavailable?'Payment unavailable':'Check payment details',message);return;
      }
      paymentDialog('Payment submitted','Waiting for transaction verification. Please do not submit another payment.');
      try{showState(await API.paymentRequest('/orders/'+order.id+'/pay',{opaqueData:result.opaqueData}));}
      catch(err){if(err.order)showState(err.order);else if([403,413,415,422,429,503].includes(err.status))restartReview('The payment request was not accepted. Please wait briefly and review the order again.');else showState({...order,state:'verifying'});}
    });}catch{clearTimeout(watchdog);tokenAttempt++;restartReview('Secure payment could not start. Please refresh this page.');}
  });
  window.addEventListener('pagehide',clearCard);
  (async()=>{
    try{
      config=await API.paymentRequest('/config');
      if(!config.enabled){notice('Online payment is temporarily unavailable. Contact support@chrisora.com.');return;}
      const script=document.createElement('script');script.src=config.sandbox?'https://jstest.authorize.net/v1/Accept.js':'https://js.authorize.net/v1/Accept.js';script.charset='utf-8';
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{cleanup();reject(new Error('Payment library timeout'));},15000);
        const cleanup=()=>{clearTimeout(timer);document.body.removeEventListener('handshake',ready);};
        const ready=()=>{cleanup();resolve();};
        document.body.addEventListener('handshake',ready,{once:true});
        script.onerror=()=>{cleanup();reject(new Error('Payment library unavailable'));};
        script.onload=()=>{if(window.isReady)ready();};document.head.append(script);
      });
      const current=await API.paymentRequest('/current');
      if(current.order&&current.order.state!=='ready'&&!['declined','expired','failed'].includes(current.order.state)&&localStorage.getItem('chrisora_last_confirmed_order')!==current.order.id){showState(current.order);return;}
      if(!API.getCart().length){notice('Your cart is empty. Return to the shop to select your products.');return;}
      notice('Enter your contact and delivery details to review the total.');$('review-order').disabled=false;
    }catch{notice('Online payment is temporarily unavailable. Contact support@chrisora.com.',true);}
  })();
})();
