
const STORAGE_KEY="elevate_workspace_tasks_v3";
let tasks=[];
let editingId=null;
let statusChart=null;
let priorityChart=null;

const pageInfo={
 overview:["Workspace Overview","Your productivity universe, all in one place."],
 tasks:["My Tasks","Search, organize and manage every task."],
 priority:["Priority Center","Focus on what matters most."],
 analytics:["Analytics","Understand your productivity at a glance."]
};

function loadTasks(){
 try{
  const saved=localStorage.getItem(STORAGE_KEY);
  tasks=saved?JSON.parse(saved):[];
  if(!Array.isArray(tasks))tasks=[];
 }catch(error){
  tasks=[];
 }
}

function saveTasks(){
 try{
  localStorage.setItem(STORAGE_KEY,JSON.stringify(tasks));
 }catch(error){
  showToast("Unable to save tasks in this browser.");
 }
}

function showToast(message){
 const toast=document.getElementById("toast");
 toast.textContent=message;
 toast.classList.add("show");
 clearTimeout(showToast.timer);
 showToast.timer=setTimeout(()=>toast.classList.remove("show"),2600);
}

function applyTheme(view){
 const themes={
  overview:["#8bdc9b","#c4f3c9","rgba(139,220,155,.22)","rgba(20,42,29,.95)","rgba(29,59,39,.95)","rgba(139,220,155,.38)"],
  tasks:["#ff5252","#ff9292","rgba(255,82,82,.22)","rgba(48,18,23,.95)","rgba(72,25,32,.95)","rgba(255,82,82,.38)"],
  priority:["#ffad66","#ffd0a3","rgba(255,173,102,.22)","rgba(48,29,17,.95)","rgba(72,43,24,.95)","rgba(255,173,102,.38)"],
  analytics:["#38c9e8","#91edff","rgba(56,201,232,.22)","rgba(13,35,48,.95)","rgba(18,51,67,.95)","rgba(56,201,232,.3)"]
 };

 const t=themes[view]||themes.overview;

 document.documentElement.style.setProperty("--accent",t[0]);
 document.documentElement.style.setProperty("--accent2",t[1]);
 document.documentElement.style.setProperty("--glow",t[2]);
 document.documentElement.style.setProperty("--panel",t[3]);
 document.documentElement.style.setProperty("--panel2",t[4]);
 document.documentElement.style.setProperty("--border",t[5]);

 document.body.style.background=`radial-gradient(circle at 75% 20%,${t[2]},#08030d 60%)`;
}

function switchView(view){
 document.querySelectorAll(".view").forEach(section=>section.classList.remove("active"));
 document.querySelectorAll(".nav-btn").forEach(button=>button.classList.remove("active"));

 const target=document.getElementById(view);
 if(target)target.classList.add("active");

 const nav=document.querySelector(`.nav-btn[data-view="${view}"]`);
 if(nav)nav.classList.add("active");

 document.getElementById("pageTitle").textContent=pageInfo[view][0];
 document.getElementById("pageSubtitle").textContent=pageInfo[view][1];

 applyTheme(view);

 if(view==="analytics")renderCharts();
}

document.querySelectorAll(".nav-btn").forEach(button=>{
 button.addEventListener("click",()=>switchView(button.dataset.view));
});

document.querySelectorAll("[data-goto]").forEach(button=>{
 button.addEventListener("click",()=>switchView(button.dataset.goto));
});

function priorityClass(priority){
 return priority==="high"?"high":priority==="medium"?"medium":"low";
}

function statusLabel(status){
 return status==="todo"?"To Do":status==="progress"?"In Progress":"Completed";
}

function statusClass(status){
 return status==="todo"?"todo":status==="progress"?"progress":"done";
}

function createTaskCard(task){
 const card=document.createElement("div");
 card.className="kanban-card";

 const title=document.createElement("h4");
 title.textContent=task.title;

 const description=document.createElement("p");
 description.textContent=task.description||"No description added.";

 const bottom=document.createElement("div");
 bottom.className="card-bottom";

 const priority=document.createElement("span");
 priority.className=`pill ${priorityClass(task.priority)}`;
 priority.textContent=task.priority.toUpperCase();

 const status=document.createElement("span");
 status.className=`pill ${statusClass(task.status)}`;
 status.textContent=statusLabel(task.status);

 bottom.append(priority,status);

 const actions=document.createElement("div");
 actions.className="card-actions";

 const edit=document.createElement("button");
 edit.className="mini-btn";
 edit.textContent="Edit";
 edit.addEventListener("click",()=>openModal(task.id));

 const remove=document.createElement("button");
 remove.className="mini-btn";
 remove.textContent="Delete";
 remove.addEventListener("click",()=>deleteTask(task.id));

 const move=document.createElement("button");
 move.className="mini-btn";
 move.textContent=task.status==="todo"?"Start":task.status==="progress"?"Complete":"Reopen";
 move.addEventListener("click",()=>moveTask(task.id));

 actions.append(edit,move,remove);
 card.append(title,description,bottom,actions);

 return card;
}

function createPreview(task){
 const item=document.createElement("div");
 item.className="task-item";

 const info=document.createElement("div");
 const title=document.createElement("strong");
 title.textContent=task.title;

 const description=document.createElement("small");
 description.textContent=task.description||"No description";

 info.append(title,description);

 const meta=document.createElement("div");
 meta.className="task-meta";

 const priority=document.createElement("span");
 priority.className=`pill ${priorityClass(task.priority)}`;
 priority.textContent=task.priority;

 const status=document.createElement("span");
 status.className=`pill ${statusClass(task.status)}`;
 status.textContent=statusLabel(task.status);

 meta.append(priority,status);
 item.append(info,meta);

 return item;
}

function getFilteredTasks(){
 const search=document.getElementById("searchInput").value.trim().toLowerCase();
 const priority=document.getElementById("priorityFilter").value;
 const status=document.getElementById("statusFilter").value;

 return tasks.filter(task=>{
  const matchesSearch=task.title.toLowerCase().includes(search)||
   (task.description||"").toLowerCase().includes(search);

  const matchesPriority=priority==="all"||task.priority===priority;
  const matchesStatus=status==="all"||task.status===status;

  return matchesSearch&&matchesPriority&&matchesStatus;
 });
}

function renderTasks(){
 const lists={
  todo:document.getElementById("todoList"),
  progress:document.getElementById("progressList"),
  done:document.getElementById("doneList")
 };

 Object.values(lists).forEach(list=>list.innerHTML="");

 const filtered=getFilteredTasks();
 const counts={todo:0,progress:0,done:0};

 filtered.forEach(task=>{
  counts[task.status]++;
  lists[task.status].appendChild(createTaskCard(task));
 });

 Object.keys(lists).forEach(status=>{
  if(!lists[status].children.length){
   const empty=document.createElement("div");
   empty.className="empty-state";
   empty.textContent="No tasks here yet";
   lists[status].appendChild(empty);
  }
 });

 document.getElementById("todoCount").textContent=counts.todo;
 document.getElementById("progressCount").textContent=counts.progress;
 document.getElementById("doneCount").textContent=counts.done;
}

function renderOverview(){
 const total=tasks.length;
 const progress=tasks.filter(task=>task.status==="progress").length;
 const completed=tasks.filter(task=>task.status==="done").length;
 const rate=total?Math.round(completed/total*100):0;

 document.getElementById("totalTasks").textContent=total;
 document.getElementById("progressTasks").textContent=progress;
 document.getElementById("completedTasks").textContent=completed;
 document.getElementById("completionRate").textContent=rate+"%";

 const recent=document.getElementById("recentTasks");
 recent.innerHTML="";

 tasks.slice(-4).reverse().forEach(task=>{
  recent.appendChild(createPreview(task));
 });

 if(!tasks.length){
  recent.innerHTML='<div class="empty-state">No missions yet. Create your first task to get started.</div>';
 }

 const summary=document.getElementById("overviewSummary");
 summary.innerHTML="";

 const items=[
  ["High Priority",tasks.filter(t=>t.priority==="high").length],
  ["Medium Priority",tasks.filter(t=>t.priority==="medium").length],
  ["Low Priority",tasks.filter(t=>t.priority==="low").length],
  ["Completed",completed]
 ];

 items.forEach(([label,value])=>{
  const item=document.createElement("div");
  item.className="task-item";

  const name=document.createElement("strong");
  name.textContent=label;

  const number=document.createElement("strong");
  number.textContent=value;

  item.append(name,number);
  summary.appendChild(item);
 });
}

function renderPriority(){
 const high=tasks.filter(t=>t.priority==="high").length;
 const medium=tasks.filter(t=>t.priority==="medium").length;
 const low=tasks.filter(t=>t.priority==="low").length;
 const completed=tasks.filter(t=>t.status==="done").length;
 const openHigh=tasks.filter(t=>t.priority==="high"&&t.status!=="done").length;
 const rate=tasks.length?Math.round(completed/tasks.length*100):0;

 document.getElementById("highPriority").textContent=high;
 document.getElementById("mediumPriority").textContent=medium;
 document.getElementById("lowPriority").textContent=low;
 document.getElementById("openHigh").textContent=openHigh;
 document.getElementById("priorityTotal").textContent=tasks.length;
 document.getElementById("priorityDone").textContent=completed;
 document.getElementById("priorityRate").textContent=rate+"%";

 const list=document.getElementById("priorityTasks");
 list.innerHTML="";

 const sorted=[...tasks].sort((a,b)=>{
  const rank={high:0,medium:1,low:2};
  return rank[a.priority]-rank[b.priority];
 });

 sorted.forEach(task=>list.appendChild(createPreview(task)));

 if(!tasks.length){
  list.innerHTML='<div class="empty-state">Your priority list is waiting for tasks.</div>';
 }
}

function renderCharts(){
 if(typeof Chart==="undefined")return;

 const statusData=[
  tasks.filter(t=>t.status==="todo").length,
  tasks.filter(t=>t.status==="progress").length,
  tasks.filter(t=>t.status==="done").length
 ];

 const priorityData=[
  tasks.filter(t=>t.priority==="high").length,
  tasks.filter(t=>t.priority==="medium").length,
  tasks.filter(t=>t.priority==="low").length
 ];

 if(statusChart)statusChart.destroy();
 if(priorityChart)priorityChart.destroy();

 const statusCanvas=document.getElementById("statusChart");
 const priorityCanvas=document.getElementById("priorityChart");

 statusChart=new Chart(statusCanvas,{
  type:"doughnut",
  data:{
   labels:["To Do","In Progress","Completed"],
   datasets:[{
    data:statusData,
    backgroundColor:["#5795ff","#c15cff","#3cc878"],
    borderColor:"#1b0b20",
    borderWidth:4,
    hoverOffset:8
   }]
  },
  options:{
   responsive:true,
   maintainAspectRatio:false,
   plugins:{
    legend:{
     position:"bottom",
     labels:{
      color:"#ffffff",
      padding:15,
      font:{size:12,family:"Inter"}
     }
    }
   }
  }
 });

 priorityChart=new Chart(priorityCanvas,{
  type:"bar",
  data:{
   labels:["High","Medium","Low"],
   datasets:[{
    label:"Tasks",
    data:priorityData,
    backgroundColor:["#ff416c","#ff9b42","#3cc878"],
    borderRadius:8,
    borderSkipped:false
   }]
  },
  options:{
   responsive:true,
   maintainAspectRatio:false,
   scales:{
    x:{
     ticks:{color:"#ffffff",font:{size:12,family:"Inter"}},
     grid:{display:false}
    },
    y:{
     beginAtZero:true,
     ticks:{color:"#ffffff",precision:0,font:{size:11,family:"Inter"}},
     grid:{color:"#ffffff18"}
    }
   },
   plugins:{
    legend:{display:false}
   }
  }
 });
}

function renderAll(){
 renderTasks();
 renderOverview();
 renderPriority();

 if(document.getElementById("analytics").classList.contains("active")){
  renderCharts();
 }
}

function openModal(id=null){
 editingId=id;

 const form=document.getElementById("taskForm");
 form.reset();

 if(id!==null){
  const task=tasks.find(t=>t.id===id);
  if(!task)return;

  document.getElementById("modalTitle").textContent="Edit Mission";
  document.getElementById("taskTitle").value=task.title;
  document.getElementById("taskDescription").value=task.description||"";
  document.getElementById("taskPriority").value=task.priority;
  document.getElementById("taskStatus").value=task.status;
  document.getElementById("saveBtn").textContent="Update Task";
 }else{
  document.getElementById("modalTitle").textContent="Create New Mission";
  document.getElementById("saveBtn").textContent="Create Task";
 }

 document.getElementById("taskModal").classList.add("show");
 document.getElementById("taskTitle").focus();
}

function closeModal(){
 document.getElementById("taskModal").classList.remove("show");
 editingId=null;
}

document.getElementById("newTaskBtn").addEventListener("click",()=>openModal());
document.getElementById("cancelBtn").addEventListener("click",closeModal);

document.getElementById("taskModal").addEventListener("click",event=>{
 if(event.target.id==="taskModal")closeModal();
});

document.addEventListener("keydown",event=>{
 if(event.key==="Escape")closeModal();
});

document.getElementById("taskForm").addEventListener("submit",event=>{
 event.preventDefault();

 const title=document.getElementById("taskTitle").value.trim();
 const description=document.getElementById("taskDescription").value.trim();
 const priority=document.getElementById("taskPriority").value;
 const status=document.getElementById("taskStatus").value;

 if(!title){
  showToast("Please enter a task title.");
  return;
 }

 if(editingId!==null){
  const task=tasks.find(t=>t.id===editingId);

  if(task){
   task.title=title;
   task.description=description;
   task.priority=priority;
   task.status=status;
  }

  showToast("Task updated successfully.");
 }else{
  tasks.push({
   id:Date.now(),
   title,
   description,
   priority,
   status
  });

  showToast("New task created successfully.");
 }

 saveTasks();
 renderAll();
 closeModal();
});

function deleteTask(id){
 if(!confirm("Are you sure you want to delete this task?"))return;

 tasks=tasks.filter(task=>task.id!==id);
 saveTasks();
 renderAll();
 showToast("Task deleted successfully.");
}

function moveTask(id){
 const task=tasks.find(t=>t.id===id);
 if(!task)return;

 task.status=task.status==="todo"?"progress":task.status==="progress"?"done":"todo";

 saveTasks();
 renderAll();
 showToast("Task status updated.");
}

document.getElementById("searchInput").addEventListener("input",renderTasks);
document.getElementById("priorityFilter").addEventListener("change",renderTasks);
document.getElementById("statusFilter").addEventListener("change",renderTasks);

async function importAPITasks(){
 const button=document.getElementById("apiBtn");
 const original=button.textContent;

 button.disabled=true;
 button.textContent="⏳ Importing...";

 try{
  const response=await fetch("https://jsonplaceholder.typicode.com/todos?_limit=5");

  if(!response.ok)throw new Error("API request failed");

  const data=await response.json();
  let added=0;

  data.forEach(item=>{
   if(tasks.some(t=>t.sourceId===item.id))return;

   tasks.push({
    id:Date.now()+item.id+Math.random(),
    sourceId:item.id,
    title:item.title,
    description:"Imported from JSONPlaceholder API.",
    priority:item.id%3===0?"high":item.id%2===0?"medium":"low",
    status:item.completed?"done":"todo"
   });

   added++;
  });

  saveTasks();
  renderAll();

  showToast(added?`${added} API tasks imported successfully.`:"These API tasks are already imported.");
 }catch(error){
  console.error(error);
  showToast("API import failed. Check your internet connection.");
 }finally{
  button.disabled=false;
  button.textContent=original;
 }
}

document.getElementById("apiBtn").addEventListener("click",importAPITasks);

loadTasks();
renderAll();
applyTheme("overview");

(function initSpace(){
 const container=document.getElementById("space");

 if(typeof THREE==="undefined"){
  container.style.background="radial-gradient(circle at 50% 40%,#43102f,#08030d 70%)";
  return;
 }

 const scene=new THREE.Scene();
 scene.fog=new THREE.FogExp2(0x08030d,.0015);

 const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,2000);
 camera.position.set(0,0,85);

 const renderer=new THREE.WebGLRenderer({
  alpha:true,
  antialias:true,
  powerPreference:"high-performance"
 });

 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.setSize(innerWidth,innerHeight);
 container.appendChild(renderer.domElement);

 const starGeometry=new THREE.BufferGeometry();
 const starCount=2600;
 const positions=new Float32Array(starCount*3);
 const colors=new Float32Array(starCount*3);

 for(let i=0;i<starCount;i++){
  const k=i*3;

  positions[k]=(Math.random()-.5)*450;
  positions[k+1]=(Math.random()-.5)*350;
  positions[k+2]=(Math.random()-.5)*400;

  const shade=Math.random();

  colors[k]=1;
  colors[k+1]=.25+shade*.45;
  colors[k+2]=.45+shade*.5;
 }

 starGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 starGeometry.setAttribute("color",new THREE.BufferAttribute(colors,3));

 const stars=new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
   size:.65,
   vertexColors:true,
   transparent:true,
   opacity:.9,
   sizeAttenuation:true
  })
 );

 scene.add(stars);

 scene.add(new THREE.AmbientLight(0x9b4c86,1.2));

 const pinkLight=new THREE.PointLight(0xff315c,3,180);
 pinkLight.position.set(25,20,30);
 scene.add(pinkLight);

 const purpleLight=new THREE.PointLight(0x9b45ff,3,180);
 purpleLight.position.set(-30,-20,25);
 scene.add(purpleLight);

 const planetGroup=new THREE.Group();
 planetGroup.position.set(34,12,-20);
 scene.add(planetGroup);

 const planet=new THREE.Mesh(
  new THREE.SphereGeometry(9,64,64),
  new THREE.MeshStandardMaterial({
   color:0xc83d78,
   roughness:.68,
   metalness:.18
  })
 );

 planetGroup.add(planet);

 const ring=new THREE.Mesh(
  new THREE.TorusGeometry(13,.45,12,100),
  new THREE.MeshStandardMaterial({
   color:0xff83ad,
   metalness:.7,
   roughness:.3,
   emissive:0x5a1232
  })
 );

 ring.rotation.x=1.25;
 ring.rotation.y=.3;
 planetGroup.add(ring);

 const smallPlanet=new THREE.Mesh(
  new THREE.SphereGeometry(3.2,32,32),
  new THREE.MeshStandardMaterial({
   color:0x8c49d9,
   roughness:.4,
   metalness:.3,
   emissive:0x220b4c
  })
 );

 smallPlanet.position.set(-39,-18,-25);
 scene.add(smallPlanet);

 const moon=new THREE.Mesh(
  new THREE.SphereGeometry(1.6,24,24),
  new THREE.MeshStandardMaterial({
   color:0xffa7a0,
   roughness:.8
  })
 );

 moon.position.set(13,1,0);
 planetGroup.add(moon);

 const orbit=new THREE.Mesh(
  new THREE.TorusGeometry(39,.055,8,160),
  new THREE.MeshBasicMaterial({
   color:0xff528e,
   transparent:true,
   opacity:.4
  })
 );

 orbit.rotation.x=1.1;
 orbit.rotation.y=.4;
 planetGroup.add(orbit);

 const station=new THREE.Group();
 station.position.set(-35,22,-40);
 station.rotation.set(.4,.5,.2);
 scene.add(station);

 const stationMaterial=new THREE.MeshStandardMaterial({
  color:0x9a4c86,
  metalness:.8,
  roughness:.3,
  emissive:0x240c2a
 });

 const core=new THREE.Mesh(
  new THREE.OctahedronGeometry(5,1),
  new THREE.MeshStandardMaterial({
   color:0xff578c,
   metalness:.7,
   roughness:.25,
   emissive:0x65132d
  })
 );

 station.add(core);

 for(let i=0;i<4;i++){
  const bar=new THREE.Mesh(
   new THREE.BoxGeometry(12,.35,.5),
   stationMaterial
  );

  bar.rotation.z=i*Math.PI/2;
  station.add(bar);
 }

 const stationRing=new THREE.Mesh(
  new THREE.TorusGeometry(11,.25,8,80),
  new THREE.MeshBasicMaterial({color:0xb66aff})
 );

 stationRing.rotation.x=1.1;
 station.add(stationRing);

 const dustGeometry=new THREE.BufferGeometry();
 const dustPositions=new Float32Array(350*3);

 for(let i=0;i<350;i++){
  dustPositions[i*3]=(Math.random()-.5)*200;
  dustPositions[i*3+1]=(Math.random()-.5)*150;
  dustPositions[i*3+2]=(Math.random()-.5)*180;
 }

 dustGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(dustPositions,3)
 );

 const dust=new THREE.Points(
  dustGeometry,
  new THREE.PointsMaterial({
   color:0xff8db0,
   size:1.1,
   transparent:true,
   opacity:.55
  })
 );

 scene.add(dust);

 let mouseX=0;
 let mouseY=0;
 let targetX=0;
 let targetY=0;

 window.addEventListener("pointermove",event=>{
  mouseX=(event.clientX/innerWidth-.5)*2;
  mouseY=(event.clientY/innerHeight-.5)*2;
 });

 const clock=new THREE.Clock();

 function animate(){
  requestAnimationFrame(animate);

  const time=clock.getElapsedTime();

  stars.rotation.y=time*.009;
  stars.rotation.x=Math.sin(time*.05)*.04;
  dust.rotation.y=-time*.018;

  planet.rotation.y=time*.18;
  ring.rotation.z=time*.12;
  planetGroup.position.y=12+Math.sin(time*.5)*2;

  smallPlanet.rotation.y=-time*.12;
  smallPlanet.position.y=-18+Math.sin(time*.4)*2;

  station.rotation.x=.4+time*.13;
  station.rotation.y=.5+time*.18;
  stationRing.rotation.z=time*.35;

  targetX=mouseX*4;
  targetY=-mouseY*3;

  camera.position.x+=(targetX-camera.position.x)*.025;
  camera.position.y+=(targetY-camera.position.y)*.025;
  camera.lookAt(0,0,0);

  pinkLight.position.x=25+Math.sin(time)*12;
  purpleLight.position.y=-20+Math.cos(time*.7)*10;

  renderer.render(scene,camera);
 }

 animate();

 window.addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
 });
})();
