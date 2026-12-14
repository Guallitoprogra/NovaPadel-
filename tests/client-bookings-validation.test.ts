import assert from "node:assert/strict";
import test from "node:test";
import { addBookingDays, clientBookingDate, clientSlotStatus, parseClientBooking, parseClientJoin, slotStartsAt } from "../src/lib/client-bookings";
import { COURTS } from "../src/lib/reservations";

const now=new Date("2026-12-14T15:30:00Z"); // 09:30 Guatemala
const requestId="77777777-7777-4777-8777-777777777777";
function form(fields:Record<string,string>={}) {
  const data=new FormData();
  for(const [name,value] of Object.entries({court_id:COURTS[0].id,date:"2026-12-14",hour:"10",mode:"open",request_id:requestId,...fields}))data.set(name,value);
  return data;
}
test("las reservas de cliente respetan la ventana de Guatemala sin normalizar fechas imposibles",()=>{
  assert.equal(clientBookingDate("2026-12-14",now),"2026-12-14");
  assert.equal(clientBookingDate(addBookingDays("2026-12-14",60),now),"2027-02-12");
  for(const value of ["2026-12-13","2027-02-13","2026-02-31","infinity"]){
    assert.equal(clientBookingDate(value,now),"2026-12-15");
    assert.equal(parseClientBooking(form({date:value}),now).ok,false);
  }
});
test("el servidor acepta solo canchas y modalidad conocidas y solicitudes identificables",()=>{
  assert.equal(parseClientBooking(form(),now).ok,true);
  const invalidFields:Record<string,string>[]=[{court_id:"unknown"},{mode:"administrador"},{request_id:""},{hour:"10.5"},{hour:"23"}];
  for(const fields of invalidFields)assert.equal(parseClientBooking(form(fields),now).ok,false);
  assert.equal(parseClientJoin(form({reservation_id:COURTS[0].id})).ok,true);
  assert.equal(parseClientJoin(form({reservation_id:"invalid"})).ok,false);
});
test("un bloque que ya inició no puede confirmarse desde el formulario",()=>{
  const starts=new Date("2026-12-14T16:00:00Z");
  assert.equal(parseClientBooking(form(),starts).ok,false);
  assert.equal(parseClientBooking(form({hour:"11"}),starts).ok,true);
});
test("las reservas administrativas y privadas bloquean el mismo intervalo del cliente",()=>{
  const start=slotStartsAt("2026-12-14",10);
  const slots=[{court_id:COURTS[0].id,starts_at:new Date(start).toISOString(),ends_at:new Date(start+3_600_000).toISOString(),booking_mode:"private" as const,reservation_id:null,player_count:0}];
  assert.deepEqual(clientSlotStatus(COURTS[0],slots,"2026-12-14",10,now.getTime()),{available:false,label:"Reservada"});
  assert.equal(clientSlotStatus(COURTS[0],slots,"2026-12-14",11,now.getTime()).available,true);
  assert.equal(clientSlotStatus(COURTS[1],slots,"2026-12-14",10,now.getTime()).available,true);
});
test("un partido abierto ocupa el bloque aunque queden cupos y una cancha inactiva no se vende",()=>{
  const start=slotStartsAt("2026-12-14",10);
  const slots=[{court_id:COURTS[0].id,starts_at:new Date(start).toISOString(),ends_at:new Date(start+3_600_000).toISOString(),booking_mode:"open" as const,reservation_id:requestId,player_count:2}];
  assert.deepEqual(clientSlotStatus(COURTS[0],slots,"2026-12-14",10,now.getTime()),{available:false,label:"Partido abierto"});
  assert.equal(clientSlotStatus({...COURTS[0],is_active:false},[],"2026-12-14",10,now.getTime()).available,false);
});
