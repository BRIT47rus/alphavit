const fs=require('fs');
let s=fs.readFileSync('src/app/maze.tsx','utf8');
const i=s.indexOf("phase === 'caught'");
console.log(s.slice(i-60,i+900));