'use strict';const assert=require('node:assert/strict');const M=require('../modo-aula.js');
const a=M.create({metadata:{app:'Test'}});
assert.equal(M.version,'1.3.1');a.setStudents(['A01','A02','A01','A03']);assert.equal(a.state.students.length,3,'Duplicados omitidos');
a.enable();a.setQuestion({id:'p1',text:'¿Prueba?',topic:'Átomos'});let picked=new Set();for(let i=0;i<3;i++){let p=a.draw();assert(!picked.has(p.id),'Sin repetición');picked.add(p.id);}assert.equal(picked.size,3);assert.equal(a.state.roundRemaining.length,0);assert(a.draw(),'Ronda nueva');
a.setQuestion({id:'p2',topic:'Enlaces'});a.draw();let event=a.record('incorrect');assert.equal(a.summary().global.incorrect,1);a.updateEvent(event.id,{outcome:'correct'});assert.equal(a.summary().global.correct,1);a.updateEvent(event.id,{nonEvaluable:true});assert.equal(a.summary().global.evaluable,0);a.updateEvent(event.id,{nonEvaluable:false,void:true});assert.equal(a.summary().global.correct,0);a.updateEvent(event.id,{void:false});
const t=a.tables();assert(t.individual[0].includes('Nota orientativa (0-10)'));assert.equal(a.summary().students.filter(x=>x.participations===0).length,2);assert(a.exportXLSX().size>1000,'Excel sin dependencias');assert(a.exportCSV().includes('Átomos')===false);assert(a.exportCSV().includes('Enlaces'));
const saved=a.serialize();let b=M.create().restore(saved);assert.deepEqual(a.summary(),b.summary());b.end();assert.throws(()=>b.record('correct'),/finalizada/);b.newSession();assert.equal(b.state.events.length,0);
assert.deepEqual(M.utils.namesFromRows(M.utils.csvRows('Nombre;Grupo\r\n"A; B";A\r\nA02;B')),['A; B','A02']);
assert.equal(a.summary().students.find(x=>x.participations===0).grade,null);
console.log('OK: 14 comprobaciones / batería de aserciones completada');
;(async()=>{const a=M.create({autoDraw:true});a.setStudents(['A01','A02']);assert.equal(await a.nuevaPregunta({id:'p1'}),null);assert.equal(a.registrarResultado({correcto:true}),null);a.enable();const p=await a.nuevaPregunta({id:'p2'});assert(p.turnId);a.registrarResultado({turnId:p.turnId,correcto:true,respuesta:'Sí'});assert.equal(a.state.events[0].response,'Sí');assert.throws(()=>a.registrarResultado({turnId:p.turnId,correcto:true}),/registrado/);const q=await a.nuevaPregunta({id:'p3'});assert.notEqual(p.id,q.id);assert.throws(()=>a.registrarResultado({turnId:p.turnId,correcto:true}),/desactualizado/);a.registrarResultado({turnId:q.turnId,resultado:'unanswered'});assert.equal(a.summary().global.unanswered,1);console.log('OK: API anfitriona, turnos y modo desactivado');})().catch(e=>{console.error(e);process.exitCode=1});

// Retirar al participante actual invalida su turno incluso si vuelve a estar presente.
const attendance = M.create();
attendance.enable().setStudents(['T01', 'T02']);
attendance.setQuestion({id:'turno'});
const original = attendance.draw();
attendance.setPresent(original.id, false);
assert.equal(attendance.currentTurn(), null);
attendance.setPresent(original.id, true);
assert.throws(() => attendance.registrarResultado({turnId:original.turnId, correcto:true}), /desactualizado/);
assert.equal(attendance.state.events.length, 0);
const host = M.create({hostEvaluation:true, metadata:{app:'A'}});
assert.throws(() => host.restore(saved), /otra aplicación/);
console.log('OK: invalidación de turnos y separación de sesiones');

const day = M.create({autoDraw:false});
const columns = ['Nombre','Apellidos','Alias','Curso','Participa'];
const row = ['N1','X1','T1','G1','Sí'];
assert.throws(()=>day.loadRoster([columns,row,row]), /alias único/);
assert.throws(()=>day.loadRoster([columns,[...row.slice(0,4),'']]), /Participa/);
day.enable();
day.loadRoster([columns,row,['N2','X2','T2','G1','No'],['N3','X3','T1','G2','Sí']]);
const [one,two] = day.state.students;
assert.equal(one.name,'T1');
assert.throws(()=>day.draw(two.id), /no disponible/);
day.setOverride(two.id,true);
day.setQuestion({id:'turn1'});
day.draw(two.id);
assert.equal(day.record('correct').manual,true);
assert.equal(day.draw().id,one.id);
assert.ok(!day.serialize().includes('X3'));
day.selectGroup('G2');
assert.equal(day.summary().global.participations,0);
day.selectGroup('G1');
assert.equal(day.summary().global.correct,1);
day.newSession();
assert.equal(day.state.students[1].present,false);
day.leaveDay();
assert.equal(day.state.students.length+day.groups.size,0);
console.log('OK: cursos, exclusiones, alias, elección directa y cierre');

for (const flag of ['Sí','Si\u0301','SÍ\u200b','\ufeffSí\u00a0','Sí_x000D_','NO','No\u2060']) {
  const group = M.create();
  group.loadRoster([columns,['T1','X1','T1','3º ESO-A',flag]]);
  assert.equal(group.state.students[0].present, !flag.startsWith('N'));
}
for (const [pos,cell] of [[0,'A'],[3,'D'],[4,'E']]) {
  const incomplete = [...row];
  incomplete[pos]='';
  incomplete.sheetRow=7;
  assert.throws(()=>M.create().loadRoster([columns,incomplete]),new RegExp(cell+'7:'));
}
assert.throws(()=>M.create().loadRoster([columns,[...row.slice(0,4),'?']]),/E2:.*Participa/);
console.log('OK: equivalencia de tildes, espacios invisibles y diagnóstico por celda');
