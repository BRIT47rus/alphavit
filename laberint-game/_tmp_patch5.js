const fs=require('fs');
const p='C:/Users/vovir/Desktop/alhp2/cd2/alphavit/laberint-game/src/app/maze.tsx';
let t=fs.readFileSync(p,'utf8');
const old=`if (!dogHintRef.current) {
          dogHintRef.current = true;
          dogHintOpacity.setValue(1);
          Animated.timing(dogHintOpacity, { toValue: 0, duration: 900, delay: 700, useNativeDriver: true }).start();
        }`;
if(t.includes(old)){
  t=t.replace(old,`if (hintsEnabled && !dogHintRef.current) {
          dogHintRef.current = true;
          dogHintOpacity.setValue(1);
          Animated.timing(dogHintOpacity, { toValue: 0, duration: 900, delay: 700, useNativeDriver: true }).start();
        }`);
  fs.writeFileSync(p,t); console.log('ok');
} else console.log('no');
