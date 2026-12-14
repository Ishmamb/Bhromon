import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';

// The test creates a separate SQLite file, never modifies the demo database.
test('React REST API, registration, trip and bookmark persistence across restart', {timeout: 60000}, async () => {
  const dir = mkdtempSync(path.join(process.cwd(), '.bv-test-'));
  writeFileSync(path.join(dir, 'test.sqlite'), '');
  const travelerPassword = randomBytes(24).toString('hex');
  const adminPassword = randomBytes(24).toString('hex');
  const registrationPassword = randomBytes(24).toString('hex');
  const env = {...process.env, DATABASE_URL: 'file:' + path.join(dir, 'test.sqlite'), PORT:'3197',
    JWT_SECRET: randomBytes(32).toString('hex'), BHROMON_UPLOAD_DIR: path.join(dir, 'uploads'),
    BHROMON_DEMO_TRAVELER_PASSWORD: travelerPassword,
    BHROMON_DEMO_ADMIN_PASSWORD: adminPassword};
  const base = 'http://127.0.0.1:' + env.PORT;
  let child;
  let log = '';
  const start = async () => {
    child = spawn(process.execPath, ['server.js', '--production'], {env, stdio:['ignore','pipe','pipe']});
    child.stdout.on('data', d => {log += d;});
    child.stderr.on('data', d => {log += d;});
    for (let i=0;i<100;i++) {
      if (child.exitCode !== null) throw Error(log);
      try { if ((await fetch(base+'/api/divisions')).ok) return; } catch {}
      await wait(100);
    }
    throw Error('Server unavailable: '+log);
  };
  const stop = async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child,'exit');
      child.kill();
      await exited;
    }
  };
  const request = async (url, method='GET', body, token) => {
    const r = await fetch(base+url,{method, headers:{'Content-Type':'application/json', ...(token?{Authorization:'Bearer '+token}:{})}, ...(body?{body:JSON.stringify(body)}:{})});
    const result = await r.json();
    assert.ok(r.ok, JSON.stringify(result));
    return result;
  };
  try {
    execFileSync(process.execPath,['node_modules/prisma/build/index.js','db','push','--skip-generate'],{env});
    await start();
    assert.equal((await request('/api/districts')).length,64);
    assert.equal((await request('/api/divisions')).length,8);
    const dests = await request('/api/destinations');
    assert.ok(dests.length >= 200);
    const dhaka = (await request('/api/districts')).find(d=>d.id==='dist-dhaka');
    assert.ok(dhaka.imageUrl.startsWith('/public/images/places/'));
    assert.ok(dests.every(d=>d.imageUrl.startsWith('/public/images/places/')));
    const correctedPlaces = ['174','100','153','84','25','223','202','232'];
    for (const suffix of correctedPlaces) {
      const id = 'dest-csv-' + suffix;
      const expected = '/public/images/places/' + id + '-verified.webp' +
        (['84','25'].includes(suffix) ? '?photoContext=related' : '');
      assert.equal(dests.find(d=>d.id===id).imageUrl,expected);
      const response = await fetch(base + expected);
      assert.equal(response.status,200,expected);
      assert.match(response.headers.get('Content-Type'), /^image\/webp/, expected);
      await response.arrayBuffer();
    }
    const firstPhoto = await fetch(base + dests[0].imageUrl);
    assert.equal(firstPhoto.status, 200);
    assert.ok(firstPhoto.headers.get('Content-Type').startsWith('image/'));
    const credits = await fetch(base + '/public/photo-credits.html');
    assert.ok((await credits.text()).includes('Bhromon · Place photo credits'));
    assert.ok((await request('/api/trains')).length > 0);
    const foods = await request('/api/foods');
    assert.equal(foods.length, 80);
    assert.equal(foods.find(f=>f.id==='food-7').imageUrl,'/public/images/food-catalog/dataset-kachagolla.webp?photoContext=item');
    assert.ok(!foods.some(f=>f.id==='local-dhaka-04' || f.id==='food-25'));
    assert.equal(new Set(foods.map(f=>f.districtId)).size, 50);
    assert.equal(new Set(foods.map(f=>f.id)).size, 80);
    assert.ok(foods.every(f=>f.type!=='Fruits' && f.recognition==='Specialty'));
    assert.deepEqual(await request('/api/foods?districtId=dist-gazipur'), []);
    assert.equal((await fetch(base+'/api/foods?id=local-dhaka-04')).status,404);
    const filtered = await request('/api/foods?districtId=dist-dhaka&type=Famous%20Food');
    assert.ok(filtered.length && filtered.every(f=>f.districtId==='dist-dhaka' && f.type==='Famous Food'));
    assert.deepEqual(await request('/api/foods?type=Fruits'), []);
    assert.ok((await request('/api/foods?q=ঢাকা')).some(f=>f.districtId==='dist-dhaka'));
    for (const url of new Set(foods.map(f=>f.imageUrl))) {
      const photo = await fetch(base + url);
      assert.equal(photo.status, 200, url);
      assert.match(photo.headers.get('Content-Type'), /^image\//, url);
      await photo.arrayBuffer();
    }
    assert.ok((await (await fetch(base+'/public/food-photo-credits.html')).text()).includes('Bhromon · Food photo credits'));
    const search = await request('/api/search?q=Sylhet');
    assert.ok(search.districts.length);
    assert.equal(search.articles,undefined);
    assert.equal(search.trains,undefined);
    assert.equal((await request('/api/search')).trains,undefined);
    assert.equal((await request('/api/search')).articles,undefined);
    for (const url of ['/api/articles','/api/quiz/questions','/api/leaderboard']) {
      assert.equal((await fetch(base+url)).status,404,url);
    }
    assert.equal((await fetch(base+'/api/quiz/attempt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({score:1})})).status,404);
    const page = await fetch(base);
    assert.ok((await page.text()).includes('id="root"'));
    const image = await fetch(base+'/public/images/real/hero_bangladesh.jpg');
    assert.equal(image.status, 200);
    assert.equal((await fetch(base+'/api/user/trips')).status,401);
    const demo = await request('/api/auth/login','POST',{email:'traveler@banglavoyage.com',password:travelerPassword});
    assert.equal(demo.user.role,'USER');
    const registration = await request('/api/auth/register','POST',{email:'test@example.com',name:'Test User',password:registrationPassword});
    const token = registration.token;
    assert.equal(registration.user.passwordHash,undefined);
    assert.equal(registration.user.visitedCountryCodes,undefined);
    assert.deepEqual(registration.user.visitedDistrictIds,[]);
    assert.deepEqual(registration.user.passportStamps,[]);
    assert.equal((await fetch(base+'/api/countries')).status,404);
    assert.equal((await fetch(base+'/api/user/visited-countries/BD',{method:'POST',headers:{Authorization:'Bearer '+token}})).status,404);
    assert.equal((await fetch(base+'/api/user/visited-districts/not-a-district',{method:'POST',headers:{Authorization:'Bearer '+token}})).status,404);
    const visit = await request('/api/user/visited-districts/dist-sylhet','POST',{},token);
    assert.deepEqual(visit.visitedDistrictIds,['dist-sylhet']);
    assert.equal(visit.passportStamps.length,1);
    assert.deepEqual((await request('/api/user/visited-districts/dist-sylhet','POST',{},token)).visitedDistrictIds,[]);
    const recheck = await request('/api/user/visited-districts/dist-sylhet','POST',{},token);
    assert.equal(recheck.passportStamps.length,1);
    const bookmark = await request('/api/user/saved-destinations/'+dests[0].id,'POST',{},token);
    assert.ok(bookmark.savedDestinationIds.includes(dests[0].id));
    const foodBookmark = await request('/api/user/saved-foods/food-1','POST',{},token);
    assert.ok(foodBookmark.savedFoodIds.includes('food-1'));
    const trip = await request('/api/user/trips','POST',{title:'Test Trip',startLocation:'Dhaka',destinationIds:[dests[0].id]},token);
    // Direct ORM check, independent of the HTTP API/read cache.
    const client = new PrismaClient({datasourceUrl:env.DATABASE_URL});
    assert.equal((await client.trip.findUnique({where:{id:trip.id}})).title,'Test Trip');
    assert.ok((await client.user.findUnique({where:{id:registration.user.id}})).savedDestinationIds.includes(dests[0].id));
    await client.user.update({where:{id:registration.user.id},data:{visitedCountryCodes:['BD','IN']}});
    // Simulate upgrading an existing SQLite file from the previous release.
    await client.destination.update({where:{id:dests[0].id},data:{imageUrl:'/public/images/real/dest_coxs_bazar.jpg'}});
    await client.district.update({where:{id:'dist-dhaka'},data:{imageUrl:'/public/images/real/dest_fort_mughal.jpg'}});
    // A custom image chosen by the admin must not be overwritten.
    const custom = dests[1];
    await client.destination.update({where:{id:custom.id},data:{imageUrl:'/public/images/custom/my-photo.jpg'}});
    // A bundled district fallback should upgrade, but a custom photo for a corrected attraction should remain.
    await client.destination.update({where:{id:'dest-csv-174'},data:{imageUrl:'/public/images/places/dist-barguna.webp?photoContext=district'}});
    await client.destination.update({where:{id:'dest-csv-100'},data:{imageUrl:'/public/images/custom/haripur.jpg'}});
    // Simulate the older 30-row food catalogue and absence of its migration marker.
    await client.foodProduct.deleteMany({where:{id:{startsWith:'local-'}}});
    await client.foodProduct.update({where:{id:'food-1'},data:{imageUrl:'/public/images/real/food_sweets.jpg',recognition:null,catalogId:null}});
    await client.foodProduct.update({where:{id:'food-2'},data:{imageUrl:'/public/images/custom/doi.jpg'}});
    await client.foodProduct.update({where:{id:'food-7'},data:{imageUrl:'/public/images/food-catalog/sandesh.webp?photoContext=related'}});
    const customFood = {...foods[0], id:'custom-food', name:'Custom item'};
    delete customFood.districtName; delete customFood.districtNameBn;
    await client.foodProduct.create({data:{...customFood,sortOrder:300,catalogId:null}});
    await client.catalogMigration.deleteMany();
    // An old seed may predate the recognition field; its retired ID is still known.
    await client.foodProduct.create({data:{...customFood,id:'food-25',name:'Taler Bora',recognition:null,sortOrder:302,catalogId:null}});
    await client.foodProduct.create({data:{...customFood,id:'custom-regional',recognition:' Regional Example ',sortOrder:303,catalogId:null}});
    await client.foodProduct.create({data:{...customFood,id:'old-fruit',name:'Old fruit',type:'Fruits',sortOrder:301,catalogId:null}});
    await client.user.update({where:{id:registration.user.id},data:{savedFoodIds:['food-1','old-fruit','food-25','custom-regional','local-dhaka-04']}});
    await client.$disconnect();
    await stop();
    await start();
    const login = await request('/api/auth/login','POST',{email:'test@example.com',password:registrationPassword});
    assert.ok(login.user.savedDestinationIds.includes(dests[0].id));
    assert.deepEqual(login.user.savedFoodIds,['food-1']);
    assert.deepEqual(login.user.visitedDistrictIds,['dist-sylhet']);
    assert.equal(login.user.passportStamps.length,1);
    assert.equal(login.user.visitedCountryCodes,undefined);
    assert.equal((await request('/api/destinations/dest-csv-174')).imageUrl,dests.find(d=>d.id==='dest-csv-174').imageUrl);
    assert.equal((await request('/api/destinations/dest-csv-100')).imageUrl,'/public/images/custom/haripur.jpg');
    const upgradedFoods = await request('/api/foods');
    assert.equal(upgradedFoods.length,81);
    assert.equal(upgradedFoods.find(f=>f.id==='food-1').imageUrl,foods.find(f=>f.id==='food-1').imageUrl);
    assert.equal(upgradedFoods.find(f=>f.id==='food-2').imageUrl,'/public/images/custom/doi.jpg');
    assert.equal(upgradedFoods.find(f=>f.id==='food-7').imageUrl,foods.find(f=>f.id==='food-7').imageUrl);
    assert.ok(!upgradedFoods.some(f=>['food-25','local-dhaka-04','custom-regional'].includes(f.id)));
    assert.ok(upgradedFoods.some(f=>f.id==='custom-food'));
    await stop();
    // Existing migrated catalogue: the retired category must still be removed.
    const migratedClient = new PrismaClient({datasourceUrl:env.DATABASE_URL});
    await migratedClient.foodProduct.update({where:{id:'food-7'},data:{imageUrl:'/public/images/food-catalog/sandesh.webp?photoContext=related'}});
    await migratedClient.foodProduct.create({data:{...customFood,id:'local-dhaka-04',recognition:'Regional example',imageUrl:'/public/images/custom/jilapi.jpg',sortOrder:302,catalogId:null}});
    // A former example explicitly reclassified as a specialty is not a regional example anymore.
    await migratedClient.foodProduct.create({data:{...customFood,id:'local-bagerhat-01',recognition:'Specialty',imageUrl:'/public/images/custom/specialty.jpg',sortOrder:303,catalogId:null}});
    await migratedClient.foodProduct.create({data:{...customFood,id:'old-fruit',name:'Old fruit',type:'Fruits',sortOrder:301,catalogId:null}});
    await migratedClient.user.update({where:{id:registration.user.id},data:{savedFoodIds:['food-1','old-fruit','local-dhaka-04','local-bagerhat-01']}});
    await migratedClient.$disconnect();
    await start();
    const migratedFoods = await request('/api/foods');
    assert.equal(migratedFoods.length,82);
    assert.equal(migratedFoods.find(f=>f.id==='food-7').imageUrl,foods.find(f=>f.id==='food-7').imageUrl);
    assert.ok(!migratedFoods.some(f=>f.id==='local-dhaka-04'));
    assert.equal(migratedFoods.find(f=>f.id==='local-bagerhat-01').imageUrl,'/public/images/custom/specialty.jpg');
    const afterRestart = await request('/api/auth/login','POST',{email:'test@example.com',password:registrationPassword});
    assert.deepEqual(afterRestart.user.savedFoodIds,['food-1','local-bagerhat-01']);
    assert.equal((await fetch(base+'/api/user/saved-foods/old-fruit',{method:'POST',headers:{Authorization:'Bearer '+afterRestart.token}})).status,404);
    assert.equal((await request('/api/destinations/'+dests[0].id)).imageUrl,dests[0].imageUrl);
    assert.equal((await request('/api/districts/dist-dhaka')).imageUrl,dhaka.imageUrl);
    assert.equal((await request('/api/destinations/'+custom.id)).imageUrl,'/public/images/custom/my-photo.jpg');
    assert.ok((await request('/api/user/trips','GET',undefined,login.token)).some(t=>t.id===trip.id));
    await request('/api/user/trips/'+trip.id,'DELETE',undefined,login.token);
    assert.equal((await request('/api/user/trips','GET',undefined,login.token)).length,0);
    const admin = await request('/api/auth/login','POST',{email:'admin@banglavoyage.com',password:adminPassword});
    const overview = await request('/api/admin/overview','GET',undefined,admin.token);
    assert.equal(overview.articles,undefined);
    assert.equal(overview.quizQuestions,undefined);
    assert.equal((await fetch(base+'/api/admin/articles',{method:'POST',headers:{Authorization:'Bearer '+admin.token,'Content-Type':'application/json'},body:JSON.stringify({title:'Retired'})})).status,404);
    assert.equal((await fetch(base+'/api/admin/foods',{method:'POST',headers:{Authorization:'Bearer '+admin.token,'Content-Type':'application/json'},body:JSON.stringify({name:'Old fruit',districtId:'dist-dhaka',type:'Fruits'})})).status,400);
    assert.equal((await fetch(base+'/api/admin/foods',{method:'POST',headers:{Authorization:'Bearer '+admin.token,'Content-Type':'application/json'},body:JSON.stringify({name:'Regional item',districtId:'dist-dhaka',type:'Sweets',recognition:'Regional example'})})).status,400);
    assert.equal(typeof overview.trips, 'number');
    assert.equal(overview.publishedDestinations + overview.drafts, overview.destinations);
    const adminHeaders = { Authorization: 'Bearer ' + admin.token, 'Content-Type': 'application/json' };
    const normalHeaders = { Authorization: 'Bearer ' + afterRestart.token, 'Content-Type': 'application/json' };
    assert.equal((await fetch(base+'/api/admin/destinations',{headers:normalHeaders})).status,403);
    assert.equal((await fetch(base+'/api/admin/users',{headers:normalHeaders})).status,403);
    assert.equal((await fetch(base+'/api/admin/destinations',{method:'POST',headers:adminHeaders,body:JSON.stringify({name:'Invalid',districtId:'does-not-exist',category:'Nature'})})).status,400);
    const created = await request('/api/admin/destinations','POST',{name:'Test Place',districtId:'dist-dhaka',category:'Historical'},admin.token);
    assert.ok(created.imageUrl.includes('photoContext='));
    const photoBytes = readFileSync('public/images/places/dest-12.webp');
    const uploadOptions = token => ({method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'image/webp'},body:photoBytes});
    assert.equal((await fetch(base+'/api/admin/images',uploadOptions(afterRestart.token))).status,403);
    assert.equal((await fetch(base+'/api/admin/images',{method:'POST',headers:{Authorization:'Bearer '+admin.token,'Content-Type':'image/webp'},body:'not an image'})).status,400);
    const uploaded = await fetch(base+'/api/admin/images',uploadOptions(admin.token));
    assert.equal(uploaded.status,201);
    const { imageUrl } = await uploaded.json();
    const imageResponse = await fetch(base+imageUrl);
    assert.equal(imageResponse.status,200);
    assert.equal(imageResponse.headers.get('content-type'),'image/webp');
    assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()),photoBytes);
    await request('/api/admin/destinations/'+created.id,'PATCH',{name:'Updated Place',description:'Updated info',entryFeeBdt:0,isPopular:true,isHiddenGem:true,imageUrl},admin.token);
    const published = await request('/api/destinations/'+created.id);
    assert.equal(published.name,'Updated Place');
    assert.equal(published.entryFeeBdt,0);
    assert.equal(published.isPopular,true);
    assert.equal(published.imageUrl,imageUrl);
    await request('/api/admin/destinations/'+created.id,'PATCH',{published:false},admin.token);
    assert.equal((await fetch(base+'/api/destinations/'+created.id)).status,404);
    assert.equal((await fetch(base+'/api/destinations?id='+created.id)).status,404);
    assert.ok(!(await request('/api/destinations')).some(d=>d.id===created.id));
    assert.ok((await request('/api/admin/destinations','GET',undefined,admin.token)).some(d=>d.id===created.id && d.published===false));
    const food = await request('/api/admin/foods','POST',{name:'Test Food',districtId:'dist-dhaka',type:'Sweets'},admin.token);
    await request('/api/admin/foods/'+food.id,'PATCH',{name:'Edited Food',description:'New description',type:'Traditional Products',imageUrl},admin.token);
    assert.equal((await request('/api/foods?id='+food.id)).name,'Edited Food');
    assert.equal((await fetch(base+'/api/admin/foods/'+food.id,{method:'PATCH',headers:adminHeaders,body:JSON.stringify({type:'Fruits'})})).status,400);
    assert.equal((await fetch(base+'/api/admin/foods/'+food.id,{method:'PATCH',headers:adminHeaders,body:JSON.stringify({recognition:'Regional example'})})).status,400);
    const adminUsers = await request('/api/admin/users','GET',undefined,admin.token);
    assert.ok(adminUsers.every(u=>u.passwordHash===undefined && u.sessionVersion===undefined));
    assert.equal((await fetch(base+'/api/admin/users/'+admin.user.id,{method:'PATCH',headers:adminHeaders,body:JSON.stringify({isSuspended:true})})).status,400);
    assert.equal((await fetch(base+'/api/admin/users/'+registration.user.id,{method:'PATCH',headers:normalHeaders,body:JSON.stringify({role:'ADMIN'})})).status,403);
    await request('/api/admin/users/'+registration.user.id,'PATCH',{isSuspended:true},admin.token);
    assert.equal((await fetch(base+'/api/user/trips',{headers:normalHeaders})).status,401);
    assert.equal((await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'test@example.com',password:registrationPassword})})).status,403);
    // Restart to verify persistence of edits, draft status, images, and suspended accounts.
    await stop();
    await start();
    assert.ok((await request('/api/admin/destinations','GET',undefined,admin.token)).some(d=>d.id===created.id && !d.published && d.imageUrl===imageUrl));
    assert.equal((await request('/api/foods?id='+food.id)).description,'New description');
    assert.equal((await fetch(base+imageUrl)).status,200);
    assert.ok((await request('/api/admin/users','GET',undefined,admin.token)).find(u=>u.id===registration.user.id).isSuspended);
    await request('/api/admin/users/'+registration.user.id,'PATCH',{isSuspended:false,role:'ADMIN'},admin.token);
    assert.equal((await fetch(base+'/api/admin/overview',{headers:normalHeaders})).status,403);
    const promoted = await request('/api/auth/login','POST',{email:'test@example.com',password:registrationPassword});
    assert.equal(promoted.user.role,'ADMIN');
    assert.ok((await request('/api/admin/overview','GET',undefined,promoted.token)).admins >= 2);
    await request('/api/admin/users/'+registration.user.id,'PATCH',{role:'USER'},admin.token);
    assert.equal((await fetch(base+'/api/admin/overview',{headers:{Authorization:'Bearer '+promoted.token}})).status,403);
    const reactivated = await request('/api/auth/login','POST',{email:'test@example.com',password:registrationPassword});
    assert.equal(reactivated.user.role,'USER');
    await request('/api/admin/destinations/'+created.id,'PATCH',{published:true},admin.token);
    assert.equal((await request('/api/destinations/'+created.id)).name,'Updated Place');
    await request('/api/admin/destinations/'+created.id,'DELETE',undefined,admin.token);
    await request('/api/admin/foods/'+food.id,'DELETE',undefined,admin.token);
    assert.equal((await fetch(base+'/api/foods?id='+food.id)).status,404);
    // Emulate a wrongly registered demo-admin address. Explicit local recovery
    // is required; setup without --reset must not elevate it.
    await stop();
    const recoveryClient = new PrismaClient({datasourceUrl:env.DATABASE_URL});
    const before = await recoveryClient.user.findUnique({where:{email:'admin@banglavoyage.com'}});
    await recoveryClient.user.update({where:{id:before.id},data:{role:'USER',isSuspended:true}});
    execFileSync(process.execPath,['scripts/setup-admin.mjs'],{env,stdio:'pipe'});
    const unchanged = await recoveryClient.user.findUnique({where:{id:before.id}});
    assert.equal(unchanged.role,'USER');
    assert.equal(unchanged.isSuspended,true);
    execFileSync(process.execPath,['scripts/setup-admin.mjs','--reset'],{env,stdio:'pipe'});
    const recovered = await recoveryClient.user.findUnique({where:{id:before.id}});
    assert.equal(recovered.role,'ADMIN');
    assert.equal(recovered.isSuspended,false);
    assert.equal(recovered.sessionVersion,before.sessionVersion+1);
    assert.deepEqual(recovered.savedDestinationIds,before.savedDestinationIds);
    await recoveryClient.$disconnect();
    await start();
    assert.equal((await fetch(base+'/api/admin/overview',{headers:adminHeaders})).status,403);
    const recoveredLogin = await request('/api/auth/login','POST',{email:'admin@banglavoyage.com',password:adminPassword});
    assert.equal(recoveredLogin.user.role,'ADMIN');
    assert.ok((await request('/api/admin/overview','GET',undefined,recoveredLogin.token)).admins >= 1);
  } finally {
    await stop();
    rmSync(dir,{recursive:true,force:true});
  }
});
