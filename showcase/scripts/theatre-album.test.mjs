import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {accessFor,cloudAlbum,openAlbum,readLocal,validAlbum} from '../src/scripts/theatre-album.js';
import {premiere} from '../src/scripts/theatre-film.js';
import {firstBook} from '../src/scripts/theatre-book-model.js';

const options={actors:['cat','bunny','owl','bear','panda'],scenes:['forest','night','winter'],weekly:'night',gift:'bow'};
const movie={
  title:'PrivateTitle',credits:'PrivateCredits',voice:'PrivateVoice',
  scenes:[{...premiere(),voice:'PrivateSound',title:'PrivateScene'},
    {...premiere(2),scene:'winter',actors:['panda','bear'],costumes:['crown','hat']}],
  transition:'fade',sfx:true,music:false,
};
const book={...firstBook(),title:'PrivateBook'};
book.pages[0].caption='PrivateCaption';
const wait=()=>new Promise(resolve=>setImmediate(resolve));
const empty=()=>({movies:[],books:[]});
const source=()=>({movies:[structuredClone(movie)],books:[structuredClone(book)]});

test('cloud projection strips private fields at every level and accepts a legacy local theatre shelf',()=>{
  const data=source();
  assert.ok(validAlbum(data));
  const result=cloudAlbum(data);
  assert.doesNotMatch(JSON.stringify(result),/Private|title|voice|caption|credits/);
  assert.match(JSON.stringify(data),/PrivateTitle/);
  assert.deepEqual(result.movies[0].scenes[1].costumes,['crown','hat']);
  assert.ok(validAlbum(result));
  assert.equal(validAlbum({...data,movies:Array(5).fill(movie)}),false);
  assert.equal(validAlbum({...data,books:[{pages:[{...book.pages[0],phrase:12}]}]}),false);
  const old=readLocal({getItem:key=>key==='bukwosha_theatre_v1_2'?JSON.stringify([premiere()]):null},'_2');
  assert.deepEqual(old,{movies:[{scenes:[premiere()],transition:'fade',sfx:false,music:false}],books:[]});
});

test('admin catalogue limits, guest access, costume rewards and weekly unlocks compose',()=>{
  assert.deepEqual(accessFor(options,0,false),{
    actors:['cat','bunny','owl'],scenes:['forest','night'],costumes:['none','bow'],weekly:'night',
  });
  assert.deepEqual(accessFor(options,1,true).actors,options.actors);
  assert.deepEqual(accessFor(options,1,false).costumes,['none','hat','bow']);
  assert.deepEqual(accessFor(options,2,false).scenes,options.scenes);
  assert.deepEqual(accessFor({...options,weekly:'winter'},0,false).scenes,options.scenes);
  assert.deepEqual(accessFor({...options,gift:'none'},3,false).costumes,['none','hat','bow']);
  assert.deepEqual(accessFor(options,5,false).costumes,['none','hat','bow','crown']);
  assert.deepEqual(accessFor(options,0,false,true).actors,options.actors);
});

// DOM tests exercise the real card and cloud handlers. Rendering is covered in Chrome.
function browser(t,route,{signed=true,enabled=true}={}){
  const {window}=new JSDOM('<main></main>',{url:'https://bukwosha.ru/teatr/'});
  const requests=[];
  const storage=window.localStorage;
  storage.setItem('bukwosha_family','2');
  storage.setItem('bukwosha_album_v1_2',JSON.stringify(source()));
  storage.setItem('bukwosha_treker',JSON.stringify({'А':'2020-02-01','Б':'2020-02-02'}));
  storage.setItem('bukwosha_treker_2',JSON.stringify({'В':'2020-03-01'}));
  const gradient=()=>({addColorStop(){}});
  window.HTMLCanvasElement.prototype.getContext=function(){
    return new Proxy({canvas:this,createLinearGradient:gradient,createRadialGradient:gradient},
      {get:(target,key)=>target[key]??(()=>{})});
  };
  const globals={
    window,document:window.document,localStorage:storage,location:window.location,navigator:window.navigator,
    Path2D:class{},
    fetch:async (url,init)=>{
      if(url==='/auth/status.php')return Response.json({authenticated:signed,csrf:signed?'test':null,presence:true});
      if(url!=='/auth/theatre.php') throw Error('Unexpected request');
      if(!init.body)return Response.json({enabled,config:options});
      const data=JSON.parse(init.body);
      requests.push({init,data});
      return route(data);
    },
  };
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{
      if(old)Object.defineProperty(globalThis,key,old);
      else delete globalThis[key];
    });
  }
  t.after(()=>window.close());
  async function mount(kind) {
    const root=window.document.createElement('section');
    window.document.querySelector('main').append(root);
    const find=s=>root.querySelector(s);
    let access;
    const shelf=openAlbum(root,kind,{onOpen(){},onAccess:data=>{access=data;}});
    await wait();
    return {shelf,find,access:()=>access,click:async selector=>{find(selector).click();await wait();}};
  }
  return {mount,requests,storage};
}

test('without login the album stays local; anonymous counts respect the activity preference',async t=>{
  const {mount,requests,storage}=browser(t,()=>Response.json({ok:true}),{signed:false});
  const {find,shelf,access}=await mount('movies');
  assert.equal(find('[data-ta-account] a').getAttribute('href'),'/roditelyam/#login');
  assert.equal(find('[data-upload]'),null);
  assert.equal(access().days,1);
  assert.deepEqual(access().actors,['cat','bunny','owl']);
  assert.equal(requests.length,0);
  shelf.event('play');
  assert.equal(requests.length,1);
  assert.deepEqual(requests[0].data,{action:'count',event:'play'});
  assert.equal(requests[0].init.credentials,'omit');
  assert.equal(requests[0].init.referrerPolicy,'no-referrer');
  assert.ok(!requests[0].init.headers['X-Bukwosha-CSRF']);
  storage.setItem('bukwosha_presence_off','1');
  shelf.event('gif');
  storage.removeItem('bukwosha_presence_off');
  Object.defineProperty(navigator,'doNotTrack',{value:'1',configurable:true});
  shelf.event('video');
  Object.defineProperty(navigator,'doNotTrack',{value:'0'});
  Object.defineProperty(navigator,'globalPrivacyControl',{value:true});
  shelf.event('book');
  assert.equal(requests.length,1);
});

test('no theatre tables leaves an authenticated member with their local shelf and no sync requests',async t=>{
  const {mount,requests}=browser(t,()=>Response.error(),{enabled:false});
  const {find,shelf,access}=await mount('books');
  assert.equal(access().signed,true);
  assert.equal(find('[data-upload]'),null);
  assert.equal(shelf.read().books[0].title,'PrivateBook');
  shelf.event('book');
  assert.equal(requests.length,0);
});

test('conflict reloads the remote revision without overwriting newer books, retry is explicit',async t=>{
  const newer=cloudAlbum({movies:[],books:[book]});
  let reads=0;
  const {mount,requests,storage}=browser(t,data=>{
    if(data.action==='load')return Response.json(++reads===1?{revision:0,album:empty()}:{revision:1,album:newer});
    if(data.revision===0)return Response.json({error:'conflict'},{status:409});
    return Response.json({revision:2,album:data.album});
  });
  const {click,find}=await mount('movies');
  await click('[data-upload]');
  assert.deepEqual(requests.map(r=>r.data.action),['load','save','load']);
  assert.match(find('[data-ta-note]').textContent,/изменения/);
  assert.equal(find('[data-ta-cloud]').children.length,0);
  await click('[data-upload]');
  assert.deepEqual(requests.at(-1).data,{action:'save',profile:2,revision:1,album:cloudAlbum(source())});
  assert.equal(find('[data-ta-cloud]').children.length,1);
  assert.match(storage.getItem('bukwosha_album_v1_2'),/PrivateTitle/);
});

// Replay requests in a fresh, in-memory SQLite fixture. Production auth, network
// and the website's real MySQL credentials are never used by this test.
const php=String.raw`
require 'theatre-lib.php';
$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec('CREATE TABLE bukwosha_auth_users (id INTEGER PRIMARY KEY, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
$db->exec('INSERT INTO bukwosha_auth_users (id) VALUES (1),(2)');
$admin=['site_admin_ids'=>[1],'presence_enabled'=>true];
studio_dispatch($db,1,['action'=>'theatre.setup','confirmed'=>true],$admin);
foreach(json_decode(stream_get_contents(STDIN),true,4,JSON_THROW_ON_ERROR) as $raw) {
  $data=theatre_decode($raw);
  try { $result=['status'=>200,'data'=>theatre_dispatch($db,2,$data)]; }
  catch(StudioError $error) { $result=['status'=>$error->getCode(),'data'=>['error'=>$error->getMessage()]]; }
}
echo json_encode($result,JSON_THROW_ON_ERROR);
`;
const sqlite=spawnSync('php',['-r',"exit(extension_loaded('pdo_sqlite')?0:1);"]).status===0;
test('PHP SQLite receives the real form POSTs for both collections, then deletes only the selected cloud work',
  {skip:sqlite?false:'Requires PHP CLI with pdo_sqlite'},async t=>{
    const history=[],responses=[];
    const {mount,requests}=browser(t,data=>{
      history.push(JSON.stringify(data));
      const child=spawnSync('php',['-r',php],{
        input:JSON.stringify(history),encoding:'utf8',cwd:fileURLToPath(new URL('../backend/auth/',import.meta.url)),
      });
      assert.equal(child.status,0,child.stderr);
      const {status,data:result}=JSON.parse(child.stdout);
      responses.push(result);
      return Response.json(result,{status});
    });
    const first=await mount('movies');
    assert.ok(first.access().actors.includes('panda'));
    const second=await mount('books');
    await first.click('[data-upload]');
    assert.equal(first.find('[data-ta-cloud]').children.length,1);
    // Both panels loaded revision zero. The book upload now meets a real conflict.
    await second.click('[data-upload]');
    assert.deepEqual(responses.at(-2),{error:'conflict'});
    assert.equal(responses.at(-1).revision,1);
    assert.match(second.find('[data-ta-note]').textContent,/изменения/);
    await second.click('[data-upload]');
    assert.deepEqual(responses.at(-1),{revision:2,album:cloudAlbum(source())});
    for(const {init,data} of requests) {
      assert.equal(init.method,'POST');
      assert.equal(init.credentials,'same-origin');
      assert.equal(init.headers['X-Bukwosha-CSRF'],'test');
      assert.equal(data.profile,2);
      assert.doesNotMatch(init.body,/Private|title|voice|caption|credits/);
    }
    await second.click('[data-ta-cloud] .ta-remove');
    assert.equal(requests.length,6);
    await second.click('[data-ta-cloud] .ta-remove');
    assert.deepEqual(responses.at(-1),{revision:3,album:cloudAlbum({movies:[movie],books:[]})});
    assert.equal(second.shelf.read().books.length,1);
  });
