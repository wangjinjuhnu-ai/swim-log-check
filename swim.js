/* Swim Log Check — dependency-free analysis for the browser and Node.js. */
'use strict';
const SwimLog = (() => {
  const header = ['athlete_id','date','session','meters','minutes','pain'];
  const sample = [
    header.join(','),
    'A01,2026-01-05,1,1500,40,0',
    'A01,2026-01-05,2,800,25,2',
    'B02,2026-01-07,1,1800,50,',
    'A01,2026-01-11,1,1400,45,3',
    'B02,2026-01-12,1,1200,40,0',
    'A01,2026-01-13,1,1600,45,1'
  ].join('\n');
  const reviewSample = [sample,
    'C03,2026-01-07,1,1400,43,2',
    'C03,2026-01-07,1,1600,44,2',
    'A01,2026-02-30,2,1000,30,11'
  ].join('\n');

  // Fields in this numeric log are single-line. Accept spreadsheet quoting.
  function parseLine(line) {
    const cells = [];
    for (let i=0; i<=line.length;) {
      let s = '';
      if (line[i] === '"') {
        i++;
        for (;;) {
          if (i >= line.length) throw Error('引号未闭合 / unclosed quote');
          if (line[i] !== '"') { s += line[i++]; continue; }
          if (line[++i] !== '"') break;
          s += '"'; i++;
        }
        if (i < line.length && line[i] !== ',') throw Error('引号后有多余字符 / bad quote');
      } else {
        while (i < line.length && line[i] !== ',') {
          if (line[i] === '"') throw Error('引号位置错误 / unexpected quote');
          s += line[i++];
        }
      }
      cells.push(s.trim());
      i++;
    }
    return cells;
  }

  function monday(date) {
    if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(date)) return null;
    const d = new Date(date + 'T00:00:00Z');
    if (isNaN(d) || d.toISOString().slice(0,10) !== date) return null;
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay()+6)%7);
    return d.toISOString().slice(0,10);
  }

  function analyze(text) {
    const lines = text.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
    const names = parseLine(lines[0]);
    if (names.length !== header.length || !header.every(h=>names.includes(h)))
      throw Error('请仅使用以下六列 / expected columns: ' + header.join(','));
    const sessions = new Map(), issues = [], weeks = new Map(), missingLines = [];
    const flag = (line, reason, code, fields='', group='') =>
      issues.push({line, reason, code, fields, group});
    const positions = header.map(h=>names.indexOf(h));
    let total = 0, accepted = 0, meters = 0, minutes = 0, answered = 0, positive = 0;
    for (let i=1; i<lines.length; i++) {
      if (!lines[i].trim()) continue;
      total++;
      let fields;
      try { fields = parseLine(lines[i]); } catch (e) { flag(i+1,e.message,'quoting'); continue; }
      if (fields.length !== names.length) { flag(i+1,'列数不符 / wrong column count','columns'); continue; }
      const [id,date,session,m,t,p] = positions.map(n=>fields[n]);
      const start = monday(date);
      const problems = [];
      if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}$/.test(id)) problems.push('athlete_id');
      if (!start) problems.push('date');
      if (!/^[1-9]\d{0,2}$/.test(session)) problems.push('session');
      if (!/^\d{1,7}$/.test(m)) problems.push('meters');
      if (!/^\d{1,4}$/.test(t) || +t<1 || +t>1440) problems.push('minutes');
      if (p!=='' && !/^(?:[0-9]|10)$/.test(p)) problems.push('pain');
      if (problems.length) {
        flag(i+1,'字段无效 / invalid: '+problems.join(', '),'invalid',problems.join('|'));
        continue;
      }
      const key = [id,date,session].join('/');
      if (!sessions.has(key)) sessions.set(key,[]);
      sessions.get(key).push({id,start,m:+m,t:+t,p:p===''?null:+p,line:i+1});
    }
    if (!total) throw Error('没有训练记录 / no data rows');
    for (const rows of sessions.values()) {
      if (rows.length>1) {
        for (const row of rows) flag(row.line,'重复场次，整组排除 / duplicate session',
          'duplicate','athlete_id|date|session',rows[0].line);
        continue;
      }
      const {id,start,m,t,p} = rows[0], key = start+'/'+id;
      if (!weeks.has(key)) weeks.set(key,{week:start,id,sessions:0,meters:0,minutes:0,answered:0,positive:0,missing:0});
      const w = weeks.get(key);
      accepted++; meters+=m; minutes+=t;
      w.sessions++; w.meters+=m; w.minutes+=t;
      if (p===null) { w.missing++; missingLines.push(rows[0].line); continue; }
      answered++; w.answered++;
      if (p>0) {positive++;w.positive++;}
    }
    // Stable byte order for reproducible exports across locales and runtimes.
    const compare = (a,b)=>a<b?-1:a>b?1:0;
    const weekly = [...weeks.values()].sort((a,b)=>compare(a.week,b.week)||compare(a.id,b.id));
    return {total,accepted,meters,minutes,answered,positive,missing:accepted-answered,
      weekly,missingLines,issues:issues.sort((a,b)=>a.line-b.line)};
  }

  function csv(result) {
    const fields = ['week','id','sessions','meters','minutes','answered','positive','missing'];
    return [fields.join(','),...result.weekly.map(row=>fields.map(f=>row[f]).join(','))].join('\r\n')+'\r\n';
  }
  // Review files deliberately exclude all user-supplied cell values.
  function review(result) {
    const excluded = result.issues.map(({line,code,fields,group})=>
      ({line,action:'excluded',code,fields,group}));
    const kept = result.missingLines.map(line=>
      ({line,action:'kept',code:'missing_rating',fields:'pain',group:''}));
    return [...excluded,...kept].sort((a,b)=>a.line-b.line);
  }
  function reviewCsv(result) {
    const records = review(result).map(({line,action,code,fields,group})=>
      [line,action,code,fields,group].join(','));
    return ['line,action,code,fields,group_first_line',...records].join('\r\n')+'\r\n';
  }
  return {analyze,csv,sample,reviewSample,review,reviewCsv};
})();
if (typeof module !== 'undefined') module.exports = SwimLog;
