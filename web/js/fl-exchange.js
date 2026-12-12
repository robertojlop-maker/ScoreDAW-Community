// Pattern notes and Playlist positions only. Never execute FL plug-ins or read referenced paths.
((D) => {
  'use strict';
  const check = (ok, msg = 'Incomplete or unsupported FL Studio project.') => { if (!ok) throw Error(msg); };
  const view = b => new DataView(b.buffer, b.byteOffset, b.length);
  function inspect(buffer) {
    const a = new Uint8Array(buffer), v = view(a), txt = new TextDecoder();
    check(a.length >= 22 && a.length <= 64000000 && txt.decode(a.subarray(0,4)) === 'FLhd' &&
      v.getUint32(4,true) === 6 && txt.decode(a.subarray(14,18)) === 'FLdt' && v.getUint32(18,true) === a.length-22);
    const ppq = v.getUint16(12,true), count = v.getUint16(10,true);
    check(ppq && count && count <= 4096);
    let pos=22, version, tempo=120, top=4, bottom=4, pat=0, ch=-1, total=0;
    const events=[], names=new Map(), patterns=new Map(), playlists=[];
    while(pos<a.length) {
      const start=pos, id=a[pos++];
      let n=id===172||id<64?1:id<128?2:4;
      if(id>=192) {
        n=0;
        for(let mult=1;;mult*=128) {
          check(pos<a.length && mult<=2097152);
          const b=a[pos++]; n+=(b&127)*mult;
          if(b<128) break;
        }
      }
      check(pos+n<=a.length && events.length<400000);
      const data=a.subarray(pos,pos+n), d=view(data);
      pos+=n; events.push({id,raw:a.subarray(start,pos)});
      if(id===199) version=txt.decode(data.subarray(0,32)).split('.').map(x=>parseInt(x,10));
      if(id===156) tempo=d.getUint32(0,true)/1000;
      if(id===17) top=data[0];
      if(id===18) bottom=data[0];
      if(id===64) { ch=d.getUint16(0,true); names.set(ch,'Channel '+(ch+1)); }
      if(id===203 && ch>=0) names.set(ch,new TextDecoder('utf-16le').decode(data.subarray(0,160)).replace(/\0/g,'') || names.get(ch));
      if(id===65) pat=d.getUint16(0,true);
      if(id===224 && n) {
        check(n%24===0 && pat && (total+=n/24)<=250000);
        const notes=[];
        for(let j=0;j<n;j+=24) {
          const pitch=d.getUint16(j+12,true), duration=d.getUint32(j+8,true);
          if(pitch<=127) notes.push({start:d.getUint32(j,true),duration:duration===0xffffffff||!duration?ppq/4:duration,
            pitch,velocity:Math.min(127,data[j+21]||96),source:d.getUint16(j+6,true)});
        }
        patterns.set(pat,notes);
      }
      if(id===233) playlists.push(data);
    }
    check(version && version[0]>=12 && version[0]<=26,'Supported FL project versions are 12 through 26.');
    const [major,minor]=version, size=major>=26?88:major>=25||major===24&&minor>=2?80:major>=21||major===20&&minor>=99?60:32;
    return {a,events,ppq,count,tempo,top,bottom,names,patterns,playlists,size,major};
  }
  function read(buffer) {
    const {ppq,tempo,top,bottom,names,patterns,playlists,size}=inspect(buffer);
    const lanes=new Map(), clips=playlists[0]||new Uint8Array(), data=view(clips);
    let skipped=0, visits=0;
    function place(id,start,offset,length) {
      const notes=patterns.get(id);
      if(!notes) {skipped++;return;}
      check((visits+=notes.length)<=1000000,'Too many FL events to expand.');
      for(const n of notes) {
        const t=n.start-offset, end=Math.min(length,t+n.duration);
        if(t>=length||end<=Math.max(t,0)) continue;
        if(!lanes.has(n.source)) lanes.set(n.source,{name:names.get(n.source)||'FL '+(n.source+1),notes:[]});
        lanes.get(n.source).notes.push({pitch:n.pitch,start:start+Math.max(t,0),duration:end-Math.max(t,0),
          velocity:n.velocity,channel:0,program:0});
      }
    }
    check(clips.length%size===0);
    for(let j=0;j<clips.length;j+=size) {
      const base=data.getUint16(j+4,true), item=data.getUint16(j+6,true);
      if(item<=base || clips[j+19]&32) {skipped++; continue;}
      place(item-base,data.getUint32(j,true),Math.max(0,data.getInt32(j+24,true)),data.getUint32(j+8,true));
    }
    if(!clips.length) {
      let start=0;
      for(const [id,notes] of patterns) {
        place(id,start,0,Infinity);
        start+=Math.ceil(notes.reduce((x,n)=>Math.max(x,n.start+n.duration),0)/(ppq*4))*ppq*4;
      }
    }
    check(lanes.size,'No playable pattern notes in the first FL arrangement.');
    return {tracks:[...lanes.values()],tempo,meter:[top,bottom],ticksPerBeat:ppq,
      info:(clips.length?'First playlist':'Patterns placed in sequence')+' · '+skipped+' audio, muted or other clips skipped.'};
  }
  function write(buffer,song) {
    const {a,events,ppq,count,names,patterns,playlists,size,major}=inspect(buffer);
    const tracks=song.tracks.filter(t=>t.notes.length), scale=ppq/song.ticksPerBeat;
    check(size===32 && patterns.size===0 && playlists.length===1 && !playlists[0].length &&
      !events.some(e=>e.id===65) && names.size===count,'Choose an empty FL 12–20 template with no clips or patterns.');
    check(tracks.length && tracks.length<=count && tracks.length<=190,'Template has '+count+' channels. Need '+tracks.length+'.');
    check(song.tempo>=10 && song.tempo<=522 && song.meter?.[1]===4,'Use MIDI for this tempo or time signature.');
    const playlist=new Uint8Array(32*tracks.length), pv=view(playlist), body=[];
    function block(id,b) {
      const head=[id]; let n=b.length;
      while(n>=128){head.push(n%128+128);n=Math.floor(n/128);}
      body.push(Uint8Array.from([...head,n]),b);
    }
    let inserted=false;
    for(const {id,raw} of events) {
      if(!inserted && id===64) {
        inserted=true;
        tracks.forEach((t,i)=>{
          const row=i*32, notes=new Uint8Array(24*t.notes.length), nv=view(notes);
          let end=0;
          t.notes.forEach((n,k)=>{
            const at=Math.round(n.start*scale), len=Math.max(1,Math.round((n.keyDuration||n.duration)*scale)), j=k*24;
            check(at>=0 && at+len<2147483647);
            nv.setUint32(j,at,true);nv.setUint16(j+4,0x4000,true);nv.setUint16(j+6,i,true);
            nv.setUint32(j+8,len,true);nv.setUint16(j+12,n.pitch,true);
            notes.set([120,0,64,0,64,n.velocity,128,128],j+16);end=Math.max(end,at+len);
          });
          body.push(Uint8Array.of(65,i+1,0));block(224,notes);
          pv.setUint16(row+4,0x5000,true);pv.setUint16(row+6,0x5001+i,true);
          pv.setUint32(row+8,Math.ceil(end/ppq)*ppq,true);pv.setUint16(row+12,(major>=20?499:198)-i,true);
          playlist.set([120,0,64,0,64,100,128,128,255,255,255,255,255,255,255,255],row+16);
        });
      }
      if(id===233) block(id,playlist);
      else if(id===156) {const e=raw.slice();view(e).setUint32(1,Math.round(song.tempo*1000),true);body.push(e);}
      else if(id===9||id===17||id===18) body.push(Uint8Array.of(id,id===9?1:id===17?song.meter[0]:4));
      else body.push(raw);
    }
    const header=a.slice(0,22); view(header).setUint32(18,body.reduce((n,b)=>n+b.length,0),true);
    return new Blob([header,...body]);
  }
  D.flExchange={read,write};
})(window.SDAW);
