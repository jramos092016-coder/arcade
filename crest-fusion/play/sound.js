// Crest Fusion sound: 100% code-generated (WebAudio). No samples, no AI. SFX + 2 looping music tracks.
(function(root){
var S={ctx:null,master:null,music:null,sfxG:null,on:true,musicOn:true,track:null,timer:null,step:0,next:0};
function ac(){if(S.ctx)return S.ctx;var C=root.AudioContext||root.webkitAudioContext;if(!C)return null;var a=S.ctx=new C();
 S.master=a.createGain();S.master.gain.value=0.8;var comp=a.createDynamicsCompressor();S.master.connect(comp);comp.connect(a.destination);
 S.sfxG=a.createGain();S.sfxG.gain.value=0.55;S.sfxG.connect(S.master);S.music=a.createGain();S.music.gain.value=0.22;S.music.connect(S.master);
 var len=a.sampleRate*0.5,b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0),x=12345;for(var i=0;i<len;i++){x=(x*1103515245+12345)&0x7fffffff;d[i]=x/0x3fffffff-1;}S.noise=b;return a;}
function env(g,t,a,d,peak){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
function tone(f,type,t,a,d,peak,dest,slide){var a0=S.ctx,o=a0.createOscillator(),g=a0.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+a+d);env(g,t,a,d,peak);o.connect(g);g.connect(dest||S.sfxG);o.start(t);o.stop(t+a+d+0.05);}
function noise(t,d,peak,fq,type,dest){var a0=S.ctx,n=a0.createBufferSource(),f=a0.createBiquadFilter(),g=a0.createGain();n.buffer=S.noise;f.type=type||'bandpass';f.frequency.value=fq||1200;env(g,t,0.004,d,peak);n.connect(f);f.connect(g);g.connect(dest||S.sfxG);n.start(t);n.stop(t+d+0.05);}
var SFX={
 shimmer:function(t){noise(t,0.22,0.05,5200,'highpass');[1568,2093,2637].forEach(function(f,i){tone(f,'triangle',t+0.05+i*0.07,0.01,0.22,0.035);});}, // soft rustle + faint glint: hidden bonus pickup nearby
 hit:function(t){noise(t,0.09,0.5,1800);tone(220,'triangle',t,0.003,0.08,0.35,null,90);},
 crit:function(t){noise(t,0.18,0.7,2600);tone(330,'sawtooth',t,0.003,0.15,0.3,null,80);tone(880,'square',t+0.02,0.003,0.12,0.12,null,1320);},
 magic:function(t){for(var i=0;i<4;i++)tone(660*Math.pow(1.26,i),'sine',t+i*0.03,0.005,0.18,0.18);noise(t,0.2,0.15,4000,'highpass');},
 heal:function(t){[523,659,784,1047].forEach(function(f,i){tone(f,'sine',t+i*0.06,0.01,0.25,0.15);});},
 coin:function(t){tone(988,'square',t,0.002,0.06,0.12);tone(1319,'square',t+0.06,0.002,0.18,0.12);},
 gem:function(t){tone(1568,'sine',t,0.002,0.25,0.18);tone(2093,'sine',t+0.05,0.002,0.3,0.12);},
 level:function(t){[392,523,659,784,1047].forEach(function(f,i){tone(f,'square',t+i*0.07,0.005,0.2,0.12);tone(f/2,'triangle',t+i*0.07,0.005,0.25,0.15);});},
 boss:function(t){tone(110,'sawtooth',t,0.05,0.9,0.4,null,55);tone(82,'square',t,0.05,1.0,0.25,null,41);noise(t,0.8,0.3,300,'lowpass');},
 bossdown:function(t){noise(t,1.0,0.6,500,'lowpass');[262,330,392,523,659,784].forEach(function(f,i){tone(f,'square',t+0.2+i*0.08,0.005,0.3,0.12);});},
 tap:function(t){tone(700,'triangle',t,0.002,0.05,0.15,null,900);},
 buy:function(t){[784,988,1175,1568].forEach(function(f,i){tone(f,'triangle',t+i*0.05,0.003,0.2,0.18);});},
 dodge:function(t){noise(t,0.15,0.25,3000,'highpass');tone(1200,'sine',t,0.003,0.12,0.08,null,2400);},
 lose:function(t){[392,349,330,262].forEach(function(f,i){tone(f,'triangle',t+i*0.12,0.01,0.25,0.15);});}};
S.play=function(name){if(!S.on)return;var a=ac();if(!a||!SFX[name])return;if(a.state==='suspended')a.resume();SFX[name](a.currentTime+0.005);};
// Music: tiny step sequencer. Each track = tempo, chord roots (semitones from A3), lead pattern.
var TR={adventure:{bpm:112,chords:[0,5,7,3],scale:[0,2,4,7,9,12],lead:[0,2,4,2,5,4,2,0,3,4,5,4,2,1,0,-1]},
 boss:{bpm:138,chords:[0,0,-2,-4],scale:[0,3,5,7,10,12],lead:[0,3,4,3,5,4,3,1,0,1,3,5,4,3,1,0]}};
function hz(semi){return 220*Math.pow(2,semi/12);}
function sched(){var a=S.ctx,tr=TR[S.track];if(!a||!tr)return;var spb=60/tr.bpm/2;
 while(S.next<a.currentTime+0.25){var st=S.step,t=S.next,bar=Math.floor(st/16)%tr.chords.length,root=tr.chords[bar];
  if(st%4===0)tone(hz(root-12),'triangle',t,0.01,spb*3,0.5,S.music);
  if(st%8===4)noise(t,0.08,0.25,2500,'highpass',S.music);
  if(st%8===0)tone(110,'sine',t,0.002,0.15,0.6,S.music,45);
  if(st%2===0){[0,4,7].forEach(function(iv){tone(hz(root+iv),'sine',t,0.01,spb*1.6,0.06,S.music);});}
  var li=tr.lead[st%16];if(st%2===0||S.track==='boss'){var sc=tr.scale,deg=((li%sc.length)+sc.length)%sc.length,oc=Math.floor(li/sc.length);tone(hz(root+sc[deg]+12*(oc+1)),'square',t,0.005,spb*0.9,0.07,S.music);}
  S.step++;S.next+=spb;}}
S.startMusic=function(name){if(!S.musicOn)return;var a=ac();if(!a)return;if(a.state==='suspended')a.resume();if(S.track===name&&S.timer)return;S.track=name;S.step=0;S.next=a.currentTime+0.05;if(!S.timer)S.timer=setInterval(sched,60);};
S.stopMusic=function(){if(S.timer)clearInterval(S.timer);S.timer=null;S.track=null;};
S.setSfx=function(v){S.on=!!v;};S.setMusic=function(v){S.musicOn=!!v;if(!v)S.stopMusic();};
S.names=function(){return Object.keys(SFX);};S.tracks=function(){return Object.keys(TR);};
if(typeof module!=='undefined')module.exports=S;else root.Sound=S;
})(typeof window!=='undefined'?window:globalThis);
