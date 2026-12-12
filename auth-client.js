const loginScreen=document.querySelector('#login-screen');
const appShell=document.querySelector('#app-shell');
const loginForm=document.querySelector('#login-form');
const loginError=document.querySelector('#login-error');
const localDemo=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname);

async function enterHostedApp(account){
  const response=await fetch('/api/state',{cache:'no-store'});
  if(!response.ok)throw new Error('La base de données n’est pas configurée.');
  const data=await response.json();
  state=data.state;state.user=account.id;state.invoices.forEach(invoice=>Object.freeze(invoice));
  cloudRevision=data.revision;cloudReady=true;loginScreen.hidden=true;appShell.hidden=false;loginError.textContent='';
  document.querySelector('#profile').title='Se déconnecter';render();
}

async function showHostedLogin(){
  cloudReady=false;appShell.hidden=true;loginScreen.hidden=false;
  try{
    const response=await fetch('/api/auth/me',{cache:'no-store'});
    if(response.ok){await enterHostedApp(await response.json());return}
  }catch{}
}

if(localDemo){
  loginScreen.hidden=true;appShell.hidden=false;render();
}else{
  showHostedLogin();
  loginForm.addEventListener('submit',async event=>{
    event.preventDefault();loginError.textContent='Connexion…';
    const form=new FormData(loginForm);
    try{
      const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:form.get('username'),password:form.get('password')})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Connexion refusée.');
      await enterHostedApp(result);loginForm.reset();
    }catch(error){loginError.textContent=error.message||'Serveur indisponible.'}
  });
  document.querySelector('#profile').addEventListener('click',event=>{
    if(!cloudReady)return;event.preventDefault();event.stopImmediatePropagation();
    fetch('/api/auth/logout',{method:'POST'}).finally(()=>location.reload());
  },true);
  window.addEventListener('albaraka:session-expired',()=>{loginError.textContent='Session expirée. Reconnectez-vous.';loginScreen.hidden=false;appShell.hidden=true;cloudReady=false});
}
